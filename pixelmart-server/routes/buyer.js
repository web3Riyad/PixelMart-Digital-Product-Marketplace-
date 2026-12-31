import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';
import { verifyBuyer, verifyToken } from '../middleware/auth.js';
import { recalculateProductRating } from '../utils/helpers.js';

const router = Router();
router.use('/api/buyer', verifyToken, verifyBuyer);

// Buyer Dashboard: Overview stats
router.get('/api/buyer/overview', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Buyer email is required' });

    const db = await getDb();
    const [orders, reviews] = await Promise.all([
      db.collection('orders').find({ buyerEmail: email }).sort({ createdAt: -1 }).toArray(),
      db.collection('reviews').find({ buyerEmail: email }).sort({ createdAt: -1 }).toArray(),
    ]);

    const paidOrders = orders.filter((o) => o.paymentStatus === 'paid');
    const totalAmountSpent = paidOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    const downloadedIds = new Set();
    const recentDownloads = [];
    for (const order of paidOrders) {
      for (const item of order.items || []) {
        if (!downloadedIds.has(item.productId)) {
          downloadedIds.add(item.productId);
          recentDownloads.push({
            productId: item.productId,
            productName: item.productName,
            category: item.category,
            sellerName: item.sellerName,
            purchasedAt: order.createdAt,
            orderNumber: order.orderNumber,
          });
        }
      }
    }

    res.json({
      stats: {
        totalPurchases: paidOrders.length,
        totalAmountSpent: Number(totalAmountSpent.toFixed(2)),
        downloadableProducts: downloadedIds.size,
        totalReviews: reviews.length,
      },
      recentPurchases: orders.slice(0, 5),
      recentDownloads: recentDownloads.slice(0, 5),
    });
  } catch (err) {
    console.error('Error loading buyer overview:', err);
    res.status(500).json({ error: 'Failed to load buyer overview' });
  }
});

// Buyer Dashboard: My Purchases
router.get('/api/buyer/purchases', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Buyer email is required' });

    const db = await getDb();
    const orders = await db
      .collection('orders')
      .find({ buyerEmail: email })
      .sort({ createdAt: -1 })
      .toArray();
    res.json({ orders });
  } catch (err) {
    console.error('Error loading buyer purchases:', err);
    res.status(500).json({ error: 'Failed to load purchases' });
  }
});

// Buyer Dashboard: My Reviews + eligible purchased products not yet reviewed
router.get('/api/buyer/reviews', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Buyer email is required' });

    const db = await getDb();
    const [reviews, orders] = await Promise.all([
      db.collection('reviews').find({ buyerEmail: email }).sort({ createdAt: -1 }).toArray(),
      db.collection('orders').find({ buyerEmail: email, paymentStatus: 'paid' }).toArray(),
    ]);

    const reviewedProductIds = new Set(reviews.map((r) => String(r.productId)));
    const eligibleMap = new Map();
    for (const order of orders) {
      for (const item of order.items || []) {
        const pid = String(item.productId);
        if (!reviewedProductIds.has(pid) && !eligibleMap.has(pid)) {
          eligibleMap.set(pid, {
            productId: pid,
            productName: item.productName,
            orderId: order._id.toString(),
          });
        }
      }
    }

    res.json({
      reviews,
      eligibleProducts: Array.from(eligibleMap.values()),
    });
  } catch (err) {
    console.error('Error loading buyer reviews:', err);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

// Buyer Dashboard: Create a review (verified purchaser only, 1 per product)
router.post('/api/buyer/reviews', async (req, res) => {
  try {
    const { email, buyerName, buyerId, productId, rating, comment } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const numRating = Number(rating);

    if (!normalizedEmail || !productId || !comment?.trim() || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Valid product, rating (1-5), and comment are required' });
    }

    const db = await getDb();
    const paidOrder = await db.collection('orders').findOne({
      buyerEmail: normalizedEmail,
      paymentStatus: 'paid',
      'items.productId': String(productId),
    });

    if (!paidOrder) {
      return res.status(403).json({ error: 'Only verified purchasers can review this product' });
    }

    const existing = await db.collection('reviews').findOne({
      buyerEmail: normalizedEmail,
      productId: String(productId),
    });
    if (existing) {
      return res.status(409).json({ error: 'You have already reviewed this product' });
    }

    const item = (paidOrder.items || []).find((i) => String(i.productId) === String(productId));
    const now = new Date().toISOString();
    const newReview = {
      _id: new ObjectId().toString(),
      productId: String(productId),
      productName: item?.productName || 'Digital Product',
      buyerId: buyerId || '',
      buyerName: buyerName || normalizedEmail.split('@')[0],
      buyerEmail: normalizedEmail,
      orderId: paidOrder._id.toString(),
      rating: numRating,
      comment: comment.trim(),
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('reviews').insertOne(newReview);
    await recalculateProductRating(db, productId);
    res.status(201).json({ review: newReview });
  } catch (err) {
    console.error('Error creating review:', err);
    res.status(500).json({ error: 'Failed to submit review' });
  }
});

// Buyer Dashboard: Update own review
router.patch('/api/buyer/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { email, rating, comment } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const numRating = Number(rating);

    if (!normalizedEmail || !comment?.trim() || numRating < 1 || numRating > 5) {
      return res.status(400).json({ error: 'Valid email, rating (1-5), and comment are required' });
    }

    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }], buyerEmail: normalizedEmail }
      : { _id: id, buyerEmail: normalizedEmail };

    const existing = await db.collection('reviews').findOne(filter);
    if (!existing) {
      return res.status(404).json({ error: 'Review not found or access denied' });
    }

    const updatedAt = new Date().toISOString();
    await db
      .collection('reviews')
      .updateOne(filter, { $set: { rating: numRating, comment: comment.trim(), updatedAt } });

    await recalculateProductRating(db, existing.productId);
    res.json({ review: { ...existing, rating: numRating, comment: comment.trim(), updatedAt } });
  } catch (err) {
    console.error('Error updating review:', err);
    res.status(500).json({ error: 'Failed to update review' });
  }
});

// Buyer Dashboard: Delete own review
router.delete('/api/buyer/reviews/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Buyer email is required' });

    const db = await getDb();
    const filter = ObjectId.isValid(id)
      ? { $or: [{ _id: id }, { _id: new ObjectId(id) }], buyerEmail: email }
      : { _id: id, buyerEmail: email };

    const existing = await db.collection('reviews').findOne(filter);
    if (!existing) {
      return res.status(404).json({ error: 'Review not found or access denied' });
    }

    await db.collection('reviews').deleteOne(filter);
    await recalculateProductRating(db, existing.productId);
    res.json({ deleted: true });
  } catch (err) {
    console.error('Error deleting review:', err);
    res.status(500).json({ error: 'Failed to delete review' });
  }
});

// Buyer Dashboard: Profile (read)
router.get('/api/buyer/profile', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'Email is required' });

    const db = await getDb();
    const user = await db.collection('user').findOne({ email });
    if (!user) return res.status(404).json({ error: 'User not found' });

    res.json({
      profile: {
        name: user.name || '',
        email: user.email,
        image: user.image || '',
        phone: user.phone || '',
        bio: user.bio || '',
        role: user.role || 'buyer',
        accountStatus: user.accountStatus || 'active',
      },
    });
  } catch (err) {
    console.error('Error fetching profile:', err);
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

// Buyer Dashboard: Profile (update permitted fields ONLY — role & accountStatus immutable)
router.patch('/api/buyer/profile', async (req, res) => {
  try {
    const { email, name, image, phone, bio } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail) return res.status(400).json({ error: 'Email is required' });

    const updates = {
      updatedAt: new Date().toISOString(),
    };
    if (typeof name === 'string' && name.trim()) updates.name = name.trim();
    if (typeof image === 'string') updates.image = image.trim();
    if (typeof phone === 'string') updates.phone = phone.trim();
    if (typeof bio === 'string') updates.bio = bio.trim();

    const db = await getDb();
    const result = await db.collection('user').findOneAndUpdate(
      { email: normalizedEmail },
      { $set: updates },
      { returnDocument: 'after' }
    );

    if (!result) return res.status(404).json({ error: 'User not found' });

    res.json({
      profile: {
        name: result.name || '',
        email: result.email,
        image: result.image || '',
        phone: result.phone || '',
        bio: result.bio || '',
        role: result.role || 'buyer',
        accountStatus: result.accountStatus || 'active',
      },
    });
  } catch (err) {
    console.error('Error updating profile:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
