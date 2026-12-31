import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';
import { verifyAdmin, verifyToken } from '../middleware/auth.js';
import { recalculateProductRating } from '../utils/helpers.js';

const router = Router();
router.use('/api/admin', verifyToken, verifyAdmin);

// Admin Overview: real stats + monthly revenue + category distribution + registrations
router.get('/api/admin/overview', async (req, res) => {
  try {
    const db = await getDb();
    const [users, products, orders, sellerApps] = await Promise.all([
      db.collection('user').find({}).toArray(),
      db.collection('products').find({}).toArray(),
      db.collection('orders').find({}).sort({ createdAt: -1 }).toArray(),
      db.collection('sellerApplications').find({ status: 'pending' }).toArray(),
    ]);

    const totalSellers = users.filter((u) => u.role === 'seller').length;
    const totalBuyers = users.filter((u) => u.role === 'buyer').length;
    const pendingProducts = products.filter((p) => p.status === 'pending').length;
    const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
    const verifiedGrossRevenue = paidOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount || 0),
      0
    );

    // Monthly sales & revenue from paid orders
    const monthlyMap = new Map();
    for (const o of paidOrders) {
      const d = new Date(o.createdAt);
      if (Number.isNaN(d.getTime())) continue;
      const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const prev = monthlyMap.get(key) || { label: key, revenue: 0, orders: 0 };
      prev.revenue = Number((prev.revenue + Number(o.totalAmount || 0)).toFixed(2));
      prev.orders += 1;
      monthlyMap.set(key, prev);
    }

    // Category distribution
    const categoryMap = new Map();
    for (const p of products) {
      const cat = p.category || 'Other';
      categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);
    }
    const categoryDistribution = Array.from(categoryMap.entries())
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count);

    // User registration stats by role
    const registrationStats = {
      buyers: totalBuyers,
      sellers: totalSellers,
      admins: users.filter((u) => u.role === 'admin').length,
      blocked: users.filter((u) => u.accountStatus === 'blocked').length,
    };

    res.json({
      stats: {
        totalUsers: users.length,
        totalSellers,
        totalBuyers,
        totalProducts: products.length,
        pendingApprovals: pendingProducts + sellerApps.length,
        pendingProducts,
        pendingSellerApps: sellerApps.length,
        totalOrders: orders.length,
        verifiedGrossRevenue: Number(verifiedGrossRevenue.toFixed(2)),
      },
      monthlyRevenue: Array.from(monthlyMap.values()).reverse().slice(-6),
      categoryDistribution,
      registrationStats,
    });
  } catch (err) {
    console.error('Error loading admin overview:', err);
    res.status(500).json({ error: 'Failed to load admin overview' });
  }
});

// Admin: Users management
router.get('/api/admin/users', async (req, res) => {
  try {
    const db = await getDb();
    const users = await db
      .collection('user')
      .find({})
      .project({ password: 0 })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ users });
  } catch (err) {
    console.error('Error loading admin users:', err);
    res.status(500).json({ error: 'Failed to load users' });
  }
});

router.patch('/api/admin/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { role, accountStatus } = req.body || {};
    const db = await getDb();

    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }] }
      : { _id: id };

    const target = await db.collection('user').findOne(filter);
    if (!target) return res.status(404).json({ error: 'User not found' });

    // Prevent demoting or blocking the only active Admin
    const isDemotingAdmin =
      target.role === 'admin' && role && role !== 'admin';
    const isBlockingAdmin =
      target.role === 'admin' && accountStatus === 'blocked';

    if (isDemotingAdmin || isBlockingAdmin) {
      const activeAdmins = await db
        .collection('user')
        .countDocuments({ role: 'admin', accountStatus: { $ne: 'blocked' } });
      if (activeAdmins <= 1) {
        return res.status(400).json({
          error: 'Cannot demote or block the only active Admin account.',
        });
      }
    }

    const updates = { updatedAt: new Date().toISOString() };
    if (role && ['admin', 'seller', 'buyer'].includes(role)) {
      updates.role = role;
    }
    if (accountStatus && ['active', 'blocked'].includes(accountStatus)) {
      updates.accountStatus = accountStatus;
    }

    await db.collection('user').updateOne(filter, { $set: updates });
    res.json({ user: { ...target, ...updates } });
  } catch (err) {
    console.error('Error updating user:', err);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Admin: Seller Applications
router.get('/api/admin/seller-applications', async (req, res) => {
  try {
    const db = await getDb();
    const applications = await db
      .collection('sellerApplications')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ applications });
  } catch (err) {
    console.error('Error loading seller applications:', err);
    res.status(500).json({ error: 'Failed to load seller applications' });
  }
});

router.patch('/api/admin/seller-applications/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { action, rejectionReason } = req.body || {};
    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Action must be approve or reject.' });
    }
    if (action === 'reject' && !rejectionReason?.trim()) {
      return res.status(400).json({ error: 'Rejection reason is required.' });
    }

    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }] }
      : { _id: id };

    const appDoc = await db.collection('sellerApplications').findOne(filter);
    if (!appDoc) return res.status(404).json({ error: 'Application not found' });

    const now = new Date().toISOString();
    const status = action === 'approve' ? 'approved' : 'rejected';
    await db.collection('sellerApplications').updateOne(filter, {
      $set: {
        status,
        rejectionReason: action === 'reject' ? rejectionReason.trim() : null,
        reviewedAt: now,
        updatedAt: now,
      },
    });

    // Automatically upgrade Buyer role -> Seller on approval
    if (action === 'approve' && appDoc.userEmail) {
      await db
        .collection('user')
        .updateOne(
          { email: appDoc.userEmail.toLowerCase() },
          { $set: { role: 'seller', updatedAt: now } }
        );
    }

    res.json({ updated: true, status });
  } catch (err) {
    console.error('Error reviewing seller application:', err);
    res.status(500).json({ error: 'Failed to update seller application' });
  }
});

// Admin: Product Management (all statuses)
router.get('/api/admin/products', async (req, res) => {
  try {
    const db = await getDb();
    const products = await db
      .collection('products')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ products });
  } catch (err) {
    console.error('Error loading admin products:', err);
    res.status(500).json({ error: 'Failed to load products' });
  }
});

router.patch('/api/admin/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason } = req.body || {};
    if (!['approved', 'rejected', 'archived', 'pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }
    if (status === 'rejected' && !rejectionReason?.trim()) {
      return res.status(400).json({ error: 'A rejection reason is required when rejecting a product.' });
    }

    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }] }
      : { _id: id };

    const updates = {
      status,
      rejectionReason: status === 'rejected' ? rejectionReason.trim() : null,
      updatedAt: new Date().toISOString(),
    };
    const result = await db.collection('products').updateOne(filter, { $set: updates });
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ updated: true, status });
  } catch (err) {
    console.error('Error updating product status:', err);
    res.status(500).json({ error: 'Failed to update product status' });
  }
});

router.delete('/api/admin/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }] }
      : { _id: id };

    const result = await db.collection('products').deleteOne(filter);
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Admin: Orders & Payments Management
router.get('/api/admin/orders', async (req, res) => {
  try {
    const db = await getDb();
    const orders = await db
      .collection('orders')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ orders });
  } catch (err) {
    console.error('Error loading admin orders:', err);
    res.status(500).json({ error: 'Failed to load orders' });
  }
});

router.get('/api/admin/payments', async (req, res) => {
  try {
    const db = await getDb();
    const orders = await db
      .collection('orders')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();

    const payments = orders.map((o) => ({
      _id: o._id,
      transactionId: o.transactionId || 'N/A',
      orderNumber: o.orderNumber || o._id.toString().slice(-6),
      buyerName: o.buyerName || '',
      buyerEmail: o.buyerEmail || '',
      paymentGateway: o.paymentGateway || 'N/A',
      amount: Number(o.totalAmount || 0),
      paymentStatus: o.paymentStatus || 'pending',
      validationDate: o.updatedAt || o.createdAt,
    }));
    res.json({ payments });
  } catch (err) {
    console.error('Error loading admin payments:', err);
    res.status(500).json({ error: 'Failed to load payments' });
  }
});

// Admin: Review Moderation
router.get('/api/admin/reviews', async (req, res) => {
  try {
    const db = await getDb();
    const reviews = await db
      .collection('reviews')
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ reviews });
  } catch (err) {
    console.error('Error loading admin reviews:', err);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

router.delete('/api/admin/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }] }
      : { _id: id };

    const existing = await db.collection('reviews').findOne(filter);
    if (!existing) return res.status(404).json({ error: 'Review not found' });

    await db.collection('reviews').deleteOne(filter);
    await db.collection('moderationLogs').insertOne({
      type: 'review_removed',
      reviewId: id,
      productId: existing.productId,
      buyerEmail: existing.buyerEmail,
      reason: reason || 'Removed by administrator',
      createdAt: new Date().toISOString(),
    });
    await recalculateProductRating(db, existing.productId);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error removing review:', err);
    res.status(500).json({ error: 'Failed to remove review' });
  }
});

export default router;
