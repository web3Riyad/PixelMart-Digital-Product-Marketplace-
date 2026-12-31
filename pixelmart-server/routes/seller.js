import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';
import { verifySeller, verifyToken } from '../middleware/auth.js';
import { getSellerPaidOrderItems } from '../utils/helpers.js';

const router = Router();
router.use('/api/seller', verifyToken, verifySeller);

// Seller Dashboard: Overview (real MongoDB stats + monthly chart data)
router.get('/api/seller/overview', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const [products, salesItems] = await Promise.all([
      db.collection('products').find({ sellerEmail: email }).sort({ totalSales: -1 }).toArray(),
      getSellerPaidOrderItems(db, email),
    ]);

    const approvedProducts = products.filter((p) => p.status === 'approved');
    const pendingProducts = products.filter((p) => p.status === 'pending');
    const rejectedProducts = products.filter((p) => p.status === 'rejected');

    const ratedProducts = approvedProducts.filter((p) => Number(p.rating) > 0);
    const averageRating = ratedProducts.length
      ? Number(
          (
            ratedProducts.reduce((sum, p) => sum + Number(p.rating || 0), 0) /
            ratedProducts.length
          ).toFixed(1)
        )
      : 0;

    const grossSales = salesItems.reduce((sum, s) => sum + s.grossSale, 0);
    const estimatedEarnings = salesItems.reduce((sum, s) => sum + s.netEarnings, 0);
    const productSalesSum = products.reduce((sum, p) => sum + Number(p.totalSales || 0), 0);

    // Group real sales by month (YYYY-MM)
    const monthlyMap = new Map();
    for (const s of salesItems) {
      const d = new Date(s.purchaseDate);
      if (Number.isNaN(d.getTime())) continue;
      const key = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
      const prev = monthlyMap.get(key) || { label: key, sales: 0, earnings: 0, orders: 0 };
      prev.sales = Number((prev.sales + s.grossSale).toFixed(2));
      prev.earnings = Number((prev.earnings + s.netEarnings).toFixed(2));
      prev.orders += s.quantity;
      monthlyMap.set(key, prev);
    }

    res.json({
      stats: {
        totalProducts: products.length,
        approvedProducts: approvedProducts.length,
        pendingProducts: pendingProducts.length,
        rejectedProducts: rejectedProducts.length,
        totalSales: Math.max(salesItems.length, productSalesSum),
        paidOrdersCount: salesItems.length,
        grossSales: Number(grossSales.toFixed(2)),
        estimatedEarnings: Number(estimatedEarnings.toFixed(2)),
        averageRating,
      },
      monthlyStats: Array.from(monthlyMap.values()).reverse().slice(-6),
      bestSellingProducts: approvedProducts.slice(0, 5),
    });
  } catch (err) {
    console.error('Error loading seller overview:', err);
    res.status(500).json({ error: 'Failed to load seller overview' });
  }
});

// Seller Dashboard: List own products
router.get('/api/seller/products', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const products = await db
      .collection('products')
      .find({ sellerEmail: email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ products });
  } catch (err) {
    console.error('Error loading seller products:', err);
    res.status(500).json({ error: 'Failed to load seller products' });
  }
});

// Seller Dashboard: Submit new product (ALWAYS starts as status: "pending")
router.post('/api/seller/products', async (req, res) => {
  try {
    const {
      sellerId,
      sellerName,
      sellerEmail,
      name,
      category,
      shortDescription,
      fullDescription,
      thumbnail,
      previewImages,
      fileKey,
      price,
      discountPrice,
      tags,
      fileType,
      fileSize,
    } = req.body || {};

    const normalizedEmail = typeof sellerEmail === 'string' ? sellerEmail.trim().toLowerCase() : '';
    const regPrice = Number(price);
    const discPrice =
      discountPrice !== undefined && discountPrice !== null && discountPrice !== ''
        ? Number(discountPrice)
        : null;

    if (
      !normalizedEmail ||
      !name?.trim() ||
      !category?.trim() ||
      !shortDescription?.trim() ||
      !fullDescription?.trim() ||
      !thumbnail?.trim() ||
      !fileKey?.trim() ||
      !fileType?.trim() ||
      !fileSize?.trim() ||
      Number.isNaN(regPrice) ||
      regPrice <= 0
    ) {
      return res.status(400).json({ error: 'Please fill in all required product fields.' });
    }

    if (discPrice !== null && (Number.isNaN(discPrice) || discPrice < 0 || discPrice >= regPrice)) {
      return res
        .status(400)
        .json({ error: 'Discount price must be lower than the regular price.' });
    }

    const db = await getDb();
    const user = await db.collection('user').findOne({ email: normalizedEmail });
    if (user?.role !== 'seller' && user?.role !== 'admin') {
      return res.status(403).json({ error: 'Only approved Sellers can submit products.' });
    }

    const appDoc = await db
      .collection('sellerApplications')
      .findOne({ userEmail: normalizedEmail, status: 'approved' });

    const slug = `${name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-5)}`;

    const now = new Date().toISOString();
    const product = {
      _id: new ObjectId().toString(),
      name: name.trim(),
      slug,
      category: category.trim(),
      shortDescription: shortDescription.trim(),
      fullDescription: fullDescription.trim(),
      thumbnail: thumbnail.trim(),
      previewImages: Array.isArray(previewImages)
        ? previewImages.map((u) => String(u).trim()).filter(Boolean)
        : [],
      fileKey: fileKey.trim(),
      price: regPrice,
      discountPrice: discPrice,
      tags: Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean)
        : typeof tags === 'string'
          ? tags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
      fileType: fileType.trim().toUpperCase(),
      fileSize: fileSize.trim(),
      sellerId: sellerId || user?._id?.toString() || '',
      sellerName: sellerName || user?.name || normalizedEmail.split('@')[0],
      sellerEmail: normalizedEmail,
      storeName: appDoc?.storeName || sellerName || user?.name || '',
      status: 'pending',
      rejectionReason: null,
      totalSales: 0,
      rating: 0,
      reviewCount: 0,
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('products').insertOne(product);
    res.status(201).json({ product });
  } catch (err) {
    console.error('Error creating product:', err);
    res.status(500).json({ error: 'Failed to create product' });
  }
});

// Seller Dashboard: Update or archive own product
router.patch('/api/seller/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { sellerEmail, action, name, category, shortDescription, fullDescription, price, discountPrice, fileType, fileSize, tags } =
      req.body || {};

    const normalizedEmail = typeof sellerEmail === 'string' ? sellerEmail.trim().toLowerCase() : '';
    if (!normalizedEmail) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }], sellerEmail: normalizedEmail }
      : { _id: id, sellerEmail: normalizedEmail };

    const existing = await db.collection('products').findOne(filter);
    if (!existing) {
      return res.status(404).json({ error: 'Product not found or access denied' });
    }

    const updates = { updatedAt: new Date().toISOString() };

    if (action === 'archive') {
      updates.status = 'archived';
    } else {
      if (typeof name === 'string' && name.trim()) updates.name = name.trim();
      if (typeof category === 'string' && category.trim()) updates.category = category.trim();
      if (typeof shortDescription === 'string' && shortDescription.trim()) {
        updates.shortDescription = shortDescription.trim();
      }
      if (typeof fullDescription === 'string' && fullDescription.trim()) {
        updates.fullDescription = fullDescription.trim();
      }
      if (price !== undefined && price !== '') {
        const p = Number(price);
        if (!Number.isNaN(p) && p > 0) updates.price = p;
      }
      if (discountPrice !== undefined) {
        updates.discountPrice =
          discountPrice === '' || discountPrice === null ? null : Number(discountPrice);
      }
      if (typeof fileType === 'string' && fileType.trim()) {
        updates.fileType = fileType.trim().toUpperCase();
      }
      if (typeof fileSize === 'string' && fileSize.trim()) {
        updates.fileSize = fileSize.trim();
      }
      if (tags !== undefined) {
        updates.tags = Array.isArray(tags)
          ? tags
          : String(tags)
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean);
      }
      // Updating important product info returns status to pending for re-approval
      updates.status = 'pending';
      updates.rejectionReason = null;
    }

    await db.collection('products').updateOne(filter, { $set: updates });
    res.json({ product: { ...existing, ...updates } });
  } catch (err) {
    console.error('Error updating product:', err);
    res.status(500).json({ error: 'Failed to update product' });
  }
});

// Seller Dashboard: Delete own product
router.delete('/api/seller/products/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }], sellerEmail: email }
      : { _id: id, sellerEmail: email };

    const result = await db.collection('products').deleteOne(filter);
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Product not found or access denied' });
    }
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error deleting product:', err);
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Seller Dashboard: Sales (own paid order items)
router.get('/api/seller/sales', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const sales = await getSellerPaidOrderItems(db, email);
    res.json({ sales });
  } catch (err) {
    console.error('Error loading seller sales:', err);
    res.status(500).json({ error: 'Failed to load sales' });
  }
});

// Seller Dashboard: Earnings (10% commission, 90% net)
router.get('/api/seller/earnings', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const history = await getSellerPaidOrderItems(db, email);
    const totalGrossSales = history.reduce((sum, s) => sum + s.grossSale, 0);
    const platformCommission = history.reduce((sum, s) => sum + s.commission, 0);
    const netEarnings = history.reduce((sum, s) => sum + s.netEarnings, 0);

    res.json({
      summary: {
        totalGrossSales: Number(totalGrossSales.toFixed(2)),
        platformCommission: Number(platformCommission.toFixed(2)),
        netEarnings: Number(netEarnings.toFixed(2)),
        commissionRate: 10,
      },
      history,
    });
  } catch (err) {
    console.error('Error loading seller earnings:', err);
    res.status(500).json({ error: 'Failed to load earnings' });
  }
});

// Seller Dashboard: Reviews for own products (read-only)
router.get('/api/seller/reviews', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Seller email is required' });

    const db = await getDb();
    const products = await db
      .collection('products')
      .find({ sellerEmail: email })
      .project({ _id: 1, name: 1 })
      .toArray();

    const productIds = products.map((p) => p._id.toString());
    const reviews = productIds.length
      ? await db
          .collection('reviews')
          .find({ productId: { $in: productIds } })
          .sort({ createdAt: -1 })
          .toArray()
      : [];

    res.json({
      reviews,
      products: products.map((p) => ({ _id: p._id.toString(), name: p.name })),
    });
  } catch (err) {
    console.error('Error loading seller reviews:', err);
    res.status(500).json({ error: 'Failed to load seller reviews' });
  }
});

// Seller Dashboard: Profile + approved listings
router.get('/api/seller/profile', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const db = await getDb();
    const [user, appDoc, approvedProducts] = await Promise.all([
      db.collection('user').findOne({ email }),
      db.collection('sellerApplications').findOne({ userEmail: email, status: 'approved' }),
      db
        .collection('products')
        .find({ sellerEmail: email, status: 'approved' })
        .sort({ createdAt: -1 })
        .toArray(),
    ]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      profile: {
        name: user.name || '',
        email: user.email,
        image: user.image || '',
        phone: user.phone || appDoc?.phone || '',
        bio: user.bio || '',
        role: user.role || 'seller',
        accountStatus: user.accountStatus || 'active',
        storeName: appDoc?.storeName || '',
        storeDescription: appDoc?.storeDescription || '',
      },
      approvedProducts,
    });
  } catch (err) {
    console.error('Error loading seller profile:', err);
    res.status(500).json({ error: 'Failed to load seller profile' });
  }
});

router.patch('/api/seller/profile', async (req, res) => {
  try {
    const { email, name, image, phone, bio, storeName, storeDescription } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail) return res.status(400).json({ error: 'Email is required' });

    const db = await getDb();
    const userUpdates = { updatedAt: new Date().toISOString() };
    if (typeof name === 'string' && name.trim()) userUpdates.name = name.trim();
    if (typeof image === 'string') userUpdates.image = image.trim();
    if (typeof phone === 'string') userUpdates.phone = phone.trim();
    if (typeof bio === 'string') userUpdates.bio = bio.trim();

    await db.collection('user').updateOne({ email: normalizedEmail }, { $set: userUpdates });

    const appUpdates = { updatedAt: new Date().toISOString() };
    if (typeof storeName === 'string' && storeName.trim()) appUpdates.storeName = storeName.trim();
    if (typeof storeDescription === 'string') appUpdates.storeDescription = storeDescription.trim();
    if (typeof phone === 'string') appUpdates.phone = phone.trim();

    if (Object.keys(appUpdates).length > 1) {
      await db
        .collection('sellerApplications')
        .updateOne({ userEmail: normalizedEmail }, { $set: appUpdates });
    }

    res.json({ updated: true });
  } catch (err) {
    console.error('Error updating seller profile:', err);
    res.status(500).json({ error: 'Failed to update seller profile' });
  }
});

export default router;
