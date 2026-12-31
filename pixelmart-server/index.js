import cors from 'cors';
import dns from 'node:dns';
import express from 'express';
import { MongoClient, ObjectId } from 'mongodb';
import Stripe from 'stripe';
import 'dotenv/config';

dns.setServers(['8.8.8.8', '1.1.1.1']);

const app = express();
const port = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

const uri = `mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASSWORD}@cluster0.khhcdmh.mongodb.net/`;
const client = new MongoClient(uri);

let dbPromise = null;

async function getDb() {
  if (!dbPromise) {
    dbPromise = client.connect().then(() => {
      console.log('Successfully connected to MongoDB (pixelmart)!');
      return client.db('pixelmart');
    });
  }
  return dbPromise;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'PixelMart API' });
});

// Public: Active categories
app.get('/api/categories', async (req, res) => {
  try {
    const db = await getDb();
    const categories = await db
      .collection('categories')
      .find({ isActive: true })
      .sort({ name: 1 })
      .toArray();
    res.json({ categories });
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Failed to load categories' });
  }
});

// Public: 6 Featured approved products
app.get('/api/products/featured', async (req, res) => {
  try {
    const db = await getDb();
    const products = await db
      .collection('products')
      .find({ status: 'approved' })
      .sort({ rating: -1, totalSales: -1, createdAt: -1 })
      .limit(6)
      .toArray();
    res.json({ products });
  } catch (err) {
    console.error('Error fetching featured products:', err);
    res.status(500).json({ error: 'Failed to load featured products' });
  }
});

// Public: Trending approved products by totalSales
app.get('/api/products/trending', async (req, res) => {
  try {
    const db = await getDb();
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 1), 12);
    const products = await db
      .collection('products')
      .find({ status: 'approved' })
      .sort({ totalSales: -1, rating: -1 })
      .limit(limit)
      .toArray();
    res.json({ products });
  } catch (err) {
    console.error('Error fetching trending products:', err);
    res.status(500).json({ error: 'Failed to load trending products' });
  }
});

// Public: Explore products with search, filters, sorting, and pagination
app.get('/api/products', async (req, res) => {
  try {
    const db = await getDb();
    const {
      search = '',
      category = '',
      minPrice,
      maxPrice,
      rating,
      fileType = '',
      sort = 'recent',
      page = '1',
      limit = '12',
    } = req.query;

    const filter = { status: 'approved' };

    if (typeof search === 'string' && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { name: pattern },
        { shortDescription: pattern },
        { fullDescription: pattern },
        { tags: pattern },
        { sellerName: pattern },
        { storeName: pattern },
        { category: pattern },
        { fileType: pattern },
      ];
    }

    if (typeof category === 'string' && category.trim() && category !== 'all') {
      filter.category = category.trim();
    }

    if (typeof fileType === 'string' && fileType.trim() && fileType !== 'all') {
      filter.fileType = new RegExp(escapeRegex(fileType.trim()), 'i');
    }

    const min = minPrice !== undefined && minPrice !== '' ? Number(minPrice) : null;
    const max = maxPrice !== undefined && maxPrice !== '' ? Number(maxPrice) : null;
    if ((min !== null && !Number.isNaN(min)) || (max !== null && !Number.isNaN(max))) {
      filter.price = {};
      if (min !== null && !Number.isNaN(min)) filter.price.$gte = min;
      if (max !== null && !Number.isNaN(max)) filter.price.$lte = max;
    }

    const minRating = rating !== undefined && rating !== '' ? Number(rating) : null;
    if (minRating !== null && !Number.isNaN(minRating)) {
      filter.rating = { $gte: minRating };
    }

    const sortMap = {
      price_asc: { price: 1, createdAt: -1 },
      price_desc: { price: -1, createdAt: -1 },
      popular: { totalSales: -1, rating: -1 },
      recent: { createdAt: -1 },
    };
    const sortStage = sortMap[sort] || sortMap.recent;

    const currentPage = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(limit) || 12, 1), 48);
    const skip = (currentPage - 1) * pageSize;

    const productsCol = db.collection('products');
    const [products, total] = await Promise.all([
      productsCol.find(filter).sort(sortStage).skip(skip).limit(pageSize).toArray(),
      productsCol.countDocuments(filter),
    ]);

    res.json({
      products,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.max(Math.ceil(total / pageSize), 1),
    });
  } catch (err) {
    console.error('Error querying products:', err);
    res.status(500).json({ error: 'Failed to query products' });
  }
});

// Public: Single approved product details + verified reviews
app.get('/api/products/:id', async (req, res) => {
  try {
    const db = await getDb();
    const { id } = req.params;

    const idFilters = [{ _id: id }, { slug: id }];
    if (ObjectId.isValid(id)) {
      idFilters.push({ _id: new ObjectId(id) });
    }

    const product = await db.collection('products').findOne({
      status: 'approved',
      $or: idFilters,
    });

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const productIdStr = product._id.toString();
    const reviews = await db
      .collection('reviews')
      .find({ productId: productIdStr })
      .sort({ createdAt: -1 })
      .toArray();

    res.json({ product, reviews });
  } catch (err) {
    console.error('Error fetching product details:', err);
    res.status(500).json({ error: 'Failed to load product details' });
  }
});

// Public: Featured creators with published product counts
app.get('/api/creators/featured', async (req, res) => {
  try {
    const db = await getDb();
    const creatorStats = await db
      .collection('products')
      .aggregate([
        { $match: { status: 'approved' } },
        {
          $group: {
            _id: '$sellerEmail',
            sellerId: { $first: '$sellerId' },
            sellerName: { $first: '$sellerName' },
            storeName: { $first: '$storeName' },
            publishedCount: { $sum: 1 },
            totalSales: { $sum: '$totalSales' },
          },
        },
        { $sort: { totalSales: -1, publishedCount: -1 } },
        { $limit: 6 },
      ])
      .toArray();

    const emails = creatorStats.map((c) => c._id).filter(Boolean);
    const [users, apps] = await Promise.all([
      db.collection('user').find({ email: { $in: emails } }).toArray(),
      db.collection('sellerApplications').find({ userEmail: { $in: emails } }).toArray(),
    ]);

    const userByEmail = new Map(users.map((u) => [u.email, u]));
    const appByEmail = new Map(apps.map((a) => [a.userEmail, a]));

    const creators = creatorStats.map((c) => {
      const user = userByEmail.get(c._id);
      const appInfo = appByEmail.get(c._id);
      return {
        sellerId: c.sellerId,
        name: user?.name || c.sellerName,
        storeName: appInfo?.storeName || c.storeName || c.sellerName,
        bio: user?.bio || appInfo?.storeDescription || '',
        image: user?.image || null,
        publishedCount: c.publishedCount,
        totalSales: c.totalSales,
      };
    });

    res.json({ creators });
  } catch (err) {
    console.error('Error fetching featured creators:', err);
    res.status(500).json({ error: 'Failed to load featured creators' });
  }
});

// Public: Featured customer reviews
app.get('/api/reviews/featured', async (req, res) => {
  try {
    const db = await getDb();
    const limit = Math.min(Math.max(Number(req.query.limit) || 6, 4), 12);
    const reviews = await db
      .collection('reviews')
      .find({})
      .sort({ rating: -1, createdAt: -1 })
      .limit(limit)
      .toArray();
    res.json({ reviews });
  } catch (err) {
    console.error('Error fetching featured reviews:', err);
    res.status(500).json({ error: 'Failed to load reviews' });
  }
});

// Helper: recalculate product average rating & reviewCount after review mutations
async function recalculateProductRating(db, productId) {
  const stats = await db
    .collection('reviews')
    .aggregate([
      { $match: { productId: String(productId) } },
      { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ])
    .toArray();

  const nextRating = stats[0] ? Number(stats[0].avg.toFixed(1)) : 0;
  const nextCount = stats[0] ? stats[0].count : 0;

  const filter = ObjectId.isValid(productId)
    ? { $or: [{ _id: productId }, { _id: new ObjectId(productId) }] }
    : { _id: productId };

  await db
    .collection('products')
    .updateOne(filter, { $set: { rating: nextRating, reviewCount: nextCount } });
}

// Buyer Dashboard: Overview stats
app.get('/api/buyer/overview', async (req, res) => {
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
app.get('/api/buyer/purchases', async (req, res) => {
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
app.get('/api/buyer/reviews', async (req, res) => {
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
app.post('/api/buyer/reviews', async (req, res) => {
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
app.patch('/api/buyer/reviews/:id', async (req, res) => {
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
app.delete('/api/buyer/reviews/:id', async (req, res) => {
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
app.get('/api/buyer/profile', async (req, res) => {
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
app.patch('/api/buyer/profile', async (req, res) => {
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

// Become a Seller: Get logged-in user's latest application
app.get('/api/seller-applications/me', async (req, res) => {
  try {
    const email = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (!email) return res.status(400).json({ error: 'User email is required' });

    const db = await getDb();
    const application = await db
      .collection('sellerApplications')
      .find({ userEmail: email })
      .sort({ createdAt: -1 })
      .limit(1)
      .next();

    res.json({ application: application || null });
  } catch (err) {
    console.error('Error loading seller application:', err);
    res.status(500).json({ error: 'Failed to load seller application' });
  }
});

// Become a Seller: Submit a new seller application (status always starts as "pending")
app.post('/api/seller-applications', async (req, res) => {
  try {
    const {
      userId,
      userName,
      email,
      storeName,
      storeDescription,
      primaryCategory,
      portfolioUrl,
      phone,
      experience,
    } = req.body || {};

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || !storeName?.trim() || !storeDescription?.trim()) {
      return res.status(400).json({
        error: 'Email, Store Name, and Store Description are required.',
      });
    }

    const db = await getDb();
    const user = await db.collection('user').findOne({ email: normalizedEmail });
    if (user?.role === 'seller') {
      return res.status(409).json({ error: 'Your account is already an approved Seller.' });
    }
    if (user?.role === 'admin') {
      return res.status(403).json({ error: 'Admin accounts cannot submit seller applications.' });
    }

    const existing = await db.collection('sellerApplications').findOne({
      userEmail: normalizedEmail,
      status: { $in: ['pending', 'approved'] },
    });
    if (existing) {
      return res.status(409).json({
        error:
          existing.status === 'approved'
            ? 'Your seller application is already approved.'
            : 'You already have a pending seller application under review.',
      });
    }

    const now = new Date().toISOString();
    const application = {
      _id: new ObjectId().toString(),
      userId: userId || user?._id?.toString() || '',
      userName: userName || user?.name || normalizedEmail.split('@')[0],
      userEmail: normalizedEmail,
      storeName: storeName.trim(),
      storeDescription: storeDescription.trim(),
      primaryCategory: typeof primaryCategory === 'string' ? primaryCategory.trim() : '',
      portfolioUrl: typeof portfolioUrl === 'string' ? portfolioUrl.trim() : '',
      phone: typeof phone === 'string' ? phone.trim() : '',
      experience: typeof experience === 'string' ? experience.trim() : '',
      status: 'pending',
      rejectionReason: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('sellerApplications').insertOne(application);
    res.status(201).json({ application });
  } catch (err) {
    console.error('Error submitting seller application:', err);
    res.status(500).json({ error: 'Failed to submit seller application' });
  }
});

// Helper: extract paid order items owned by a specific seller
async function getSellerPaidOrderItems(db, sellerEmail) {
  const orders = await db
    .collection('orders')
    .find({ paymentStatus: 'paid', 'items.sellerEmail': sellerEmail })
    .sort({ createdAt: -1 })
    .toArray();

  const items = [];
  for (const order of orders) {
    for (const item of order.items || []) {
      if (String(item.sellerEmail || '').toLowerCase() === sellerEmail) {
        const grossSale = Number(item.grossSale ?? item.paidPrice ?? 0);
        const commission = Number(item.commission ?? (grossSale * 0.1).toFixed(2));
        const netEarnings = Number(item.netEarnings ?? (grossSale * 0.9).toFixed(2));
        items.push({
          orderId: order._id.toString(),
          orderNumber: order.orderNumber || order._id.toString().slice(-6),
          purchaseDate: order.createdAt,
          productId: item.productId,
          productName: item.productName,
          category: item.category,
          quantity: Number(item.quantity || 1),
          grossSale,
          commission,
          netEarnings,
          buyerName: order.buyerName || '',
          transactionId: order.transactionId || '',
        });
      }
    }
  }
  return items;
}

// Seller Dashboard: Overview (real MongoDB stats + monthly chart data)
app.get('/api/seller/overview', async (req, res) => {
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
app.get('/api/seller/products', async (req, res) => {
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
app.post('/api/seller/products', async (req, res) => {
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
app.patch('/api/seller/products/:id', async (req, res) => {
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
app.delete('/api/seller/products/:id', async (req, res) => {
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
app.get('/api/seller/sales', async (req, res) => {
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
app.get('/api/seller/earnings', async (req, res) => {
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
app.get('/api/seller/reviews', async (req, res) => {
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
app.get('/api/seller/profile', async (req, res) => {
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

app.patch('/api/seller/profile', async (req, res) => {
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

// ==================== ADMIN DASHBOARD APIs ====================

// Admin Overview: real stats + monthly revenue + category distribution + registrations
app.get('/api/admin/overview', async (req, res) => {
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
app.get('/api/admin/users', async (req, res) => {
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

app.patch('/api/admin/users/:id', async (req, res) => {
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
app.get('/api/admin/seller-applications', async (req, res) => {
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

app.patch('/api/admin/seller-applications/:id', async (req, res) => {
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
app.get('/api/admin/products', async (req, res) => {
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

app.patch('/api/admin/products/:id', async (req, res) => {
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

app.delete('/api/admin/products/:id', async (req, res) => {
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
app.get('/api/admin/orders', async (req, res) => {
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

app.get('/api/admin/payments', async (req, res) => {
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
app.get('/api/admin/reviews', async (req, res) => {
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

app.delete('/api/admin/reviews/:id', async (req, res) => {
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

// ==================== STRIPE PAYMENT APIs ====================

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not configured in pixelmart-server/.env');
  }
  return new Stripe(key);
}

// Create a Stripe Checkout Session (prices always read from MongoDB — never trusted from client)
app.post('/api/payments/create-checkout-session', async (req, res) => {
  try {
    const { productIds, buyerId, buyerName, buyerEmail } = req.body || {};
    const normalizedEmail =
      typeof buyerEmail === 'string' ? buyerEmail.trim().toLowerCase() : '';

    if (!normalizedEmail || !Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({
        error: 'Logged-in buyer email and at least one product ID are required.',
      });
    }

    const db = await getDb();
    const user = await db.collection('user').findOne({ email: normalizedEmail });
    if (user?.accountStatus === 'blocked') {
      return res.status(403).json({
        error: 'Your account is blocked from making purchases.',
      });
    }

    const uniqueIds = Array.from(new Set(productIds.map((id) => String(id))));
    const idConditions = uniqueIds.flatMap((id) => {
      const list = [{ _id: id }];
      if (ObjectId.isValid(id)) list.push({ _id: new ObjectId(id) });
      return list;
    });

    const products = await db
      .collection('products')
      .find({ status: 'approved', $or: idConditions })
      .toArray();

    if (products.length === 0) {
      return res.status(404).json({ error: 'No approved products found for checkout.' });
    }

    // Prevent sellers from buying their own products
    const validProducts = products.filter(
      (p) => String(p.sellerEmail || '').toLowerCase() !== normalizedEmail
    );
    if (validProducts.length === 0) {
      return res.status(400).json({
        error: 'Sellers cannot purchase their own products.',
      });
    }

    const lineItems = validProducts.map((p) => {
      const unitAmountDollars =
        p.discountPrice !== null && p.discountPrice !== undefined && p.discountPrice < p.price
          ? Number(p.discountPrice)
          : Number(p.price);

      return {
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(unitAmountDollars * 100),
          product_data: {
            name: p.name,
            description: p.shortDescription || p.category,
            images: p.thumbnail && /^https?:\/\//i.test(p.thumbnail) ? [p.thumbnail] : [],
          },
        },
        quantity: 1,
      };
    });

    const stripe = getStripe();
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: normalizedEmail,
      line_items: lineItems,
      success_url: `${clientUrl}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/payment/cancelled`,
      metadata: {
        buyerId: buyerId || user?._id?.toString() || '',
        buyerName: buyerName || user?.name || normalizedEmail.split('@')[0],
        buyerEmail: normalizedEmail,
        productIds: JSON.stringify(validProducts.map((p) => p._id.toString())),
      },
    });

    res.json({ url: session.url, sessionId: session.id });
  } catch (err) {
    console.error('Error creating Stripe checkout session:', err);
    res.status(500).json({
      error: err?.message || 'Failed to initiate Stripe checkout.',
    });
  }
});

// Verify Stripe Checkout Session & idempotently record paid order in MongoDB
app.post('/api/payments/verify-session', async (req, res) => {
  try {
    const { sessionId } = req.body || {};
    if (!sessionId || typeof sessionId !== 'string') {
      return res.status(400).json({ error: 'Stripe session_id is required.' });
    }

    const db = await getDb();

    // Idempotency: return existing order if already verified
    const existingOrder = await db
      .collection('orders')
      .findOne({ stripeSessionId: sessionId });
    if (existingOrder) {
      return res.json({ verified: true, order: existingOrder });
    }

    const stripe = getStripe();
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.status(400).json({
        verified: false,
        error: `Payment is not completed (status: ${session.payment_status}).`,
      });
    }

    const buyerEmail = (
      session.metadata?.buyerEmail ||
      session.customer_email ||
      ''
    ).toLowerCase();
    const buyerName = session.metadata?.buyerName || buyerEmail.split('@')[0];
    const buyerId = session.metadata?.buyerId || '';
    const productIds = JSON.parse(session.metadata?.productIds || '[]');

    const idConditions = productIds.flatMap((id) => {
      const list = [{ _id: id }];
      if (ObjectId.isValid(id)) list.push({ _id: new ObjectId(id) });
      return list;
    });

    const products = await db
      .collection('products')
      .find({ $or: idConditions })
      .toArray();

    let subtotal = 0;
    let totalAmount = 0;
    const orderItems = products.map((p) => {
      const regularPrice = Number(p.price || 0);
      const paidPrice =
        p.discountPrice !== null && p.discountPrice !== undefined && p.discountPrice < regularPrice
          ? Number(p.discountPrice)
          : regularPrice;
      const commission = Number((paidPrice * 0.1).toFixed(2));
      const netEarnings = Number((paidPrice * 0.9).toFixed(2));

      subtotal += regularPrice;
      totalAmount += paidPrice;

      return {
        productId: p._id.toString(),
        productName: p.name,
        category: p.category,
        sellerId: p.sellerId,
        sellerName: p.sellerName,
        sellerEmail: p.sellerEmail,
        quantity: 1,
        regularPrice,
        paidPrice,
        grossSale: paidPrice,
        commission,
        netEarnings,
      };
    });

    const now = new Date().toISOString();
    const transactionId =
      typeof session.payment_intent === 'string'
        ? session.payment_intent
        : session.id;

    const orderDoc = {
      _id: new ObjectId().toString(),
      orderNumber: `PM-${Date.now().toString().slice(-6)}`,
      stripeSessionId: session.id,
      transactionId,
      buyerId,
      buyerName,
      buyerEmail,
      items: orderItems,
      subtotal: Number(subtotal.toFixed(2)),
      discount: Number(Math.max(subtotal - totalAmount, 0).toFixed(2)),
      totalAmount: Number(totalAmount.toFixed(2)),
      paymentGateway: 'Stripe',
      paymentStatus: 'paid',
      orderStatus: 'completed',
      createdAt: now,
      updatedAt: now,
    };

    await db.collection('orders').insertOne(orderDoc);

    // Increment totalSales for each purchased product
    for (const p of products) {
      await db
        .collection('products')
        .updateOne({ _id: p._id }, { $inc: { totalSales: 1 } });
    }

    res.status(201).json({ verified: true, order: orderDoc });
  } catch (err) {
    console.error('Error verifying Stripe session:', err);
    res.status(500).json({
      verified: false,
      error: err?.message || 'Failed to verify payment session.',
    });
  }
});

// ==================== GEMINI AI RECOMMENDATION APIs ====================

function fallbackRankProducts(products, rawQuery, limit = 6) {
  const query = String(rawQuery || '').toLowerCase();
  const words = query
    .replace(/[^a-z0-9\s.$]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !['under', 'for', 'the', 'and', 'with', 'need', 'want', 'build', 'building', 'me', 'some', 'find'].includes(w));

  // Detect optional "under $50" / "below 40" budget
  const budgetMatch = query.match(/(?:under|below|max|<=?)\s*\$?(\d+(?:\.\d+)?)/i);
  const maxBudget = budgetMatch ? Number(budgetMatch[1]) : null;

  const scored = products
    .filter((p) => {
      if (maxBudget === null) return true;
      const effectivePrice = p.discountPrice ?? p.price;
      return Number(effectivePrice) <= maxBudget;
    })
    .map((p) => {
      const haystack = [
        p.name,
        p.category,
        p.shortDescription,
        p.fullDescription,
        p.fileType,
        ...(p.tags || []),
      ]
        .join(' ')
        .toLowerCase();

      let score = 0;
      for (const word of words) {
        if (haystack.includes(word)) score += 3;
      }
      score += Number(p.rating || 0) * 0.4;
      score += Math.min(Number(p.totalSales || 0) / 50, 2);
      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((s) => s.product);
}

app.post('/api/ai/recommend', async (req, res) => {
  try {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const limit = Math.min(Math.max(Number(req.body?.limit) || 6, 1), 6);

    if (!query) {
      return res.status(400).json({ error: 'Please describe what digital product you are looking for.' });
    }

    const db = await getDb();
    const approvedProducts = await db
      .collection('products')
      .find({ status: 'approved' })
      .sort({ totalSales: -1, rating: -1 })
      .toArray();

    if (approvedProducts.length === 0) {
      return res.json({
        products: [],
        reason: 'No approved products are currently available in the catalog.',
        source: 'fallback',
      });
    }

    const productById = new Map(approvedProducts.map((p) => [p._id.toString(), p]));
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (apiKey) {
      try {
        const catalogSnapshot = approvedProducts.map((p) => ({
          id: p._id.toString(),
          name: p.name,
          category: p.category,
          price: p.discountPrice ?? p.price,
          fileType: p.fileType,
          tags: (p.tags || []).slice(0, 5),
          rating: p.rating,
          sales: p.totalSales,
        }));

        const prompt = [
          'You are PixelMart AI, a helpful digital product recommendation assistant.',
          `User request: "${query}"`,
          `Choose up to ${limit} BEST matching product IDs strictly from the catalog below.`,
          'If the user specifies a budget (like "under $50"), respect the product price field.',
          'Return ONLY valid JSON with this exact shape: {"productIds":["id1","id2"],"reason":"1-2 concise sentences explaining why these match the user request."}',
          `Catalog JSON: ${JSON.stringify(catalogSnapshot)}`,
        ].join('\n');

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.3,
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const rawText = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const parsed = JSON.parse(rawText);
          const matchedProducts = (Array.isArray(parsed.productIds) ? parsed.productIds : [])
            .map((id) => productById.get(String(id)))
            .filter(Boolean)
            .slice(0, limit);

          if (matchedProducts.length > 0) {
            return res.json({
              products: matchedProducts,
              reason:
                typeof parsed.reason === 'string' && parsed.reason.trim()
                  ? parsed.reason.trim()
                  : `Top ${matchedProducts.length} products matched for "${query}".`,
              source: 'gemini',
            });
          }
        } else {
          console.warn('Gemini API non-OK status:', geminiRes.status);
        }
      } catch (aiErr) {
        console.warn('Gemini API failed, falling back to smart catalog match:', aiErr?.message);
      }
    }

    // Graceful fallback when GEMINI_API_KEY is missing or API is temporarily unavailable
    const fallbackProducts = fallbackRankProducts(approvedProducts, query, limit);
    return res.json({
      products: fallbackProducts,
      reason: `Matched ${fallbackProducts.length} top-rated approved products from the catalog for "${query}".`,
      source: 'fallback',
    });
  } catch (err) {
    console.error('Error in AI recommend:', err);
    res.status(500).json({ error: 'Failed to generate recommendations' });
  }
});

// Similar recommended products for Product Details page
app.get('/api/products/:id/similar', async (req, res) => {
  try {
    const { id } = req.params;
    const db = await getDb();

    const idFilters = [{ _id: id }, { slug: id }];
    if (ObjectId.isValid(id)) idFilters.push({ _id: new ObjectId(id) });

    const target = await db.collection('products').findOne({ $or: idFilters });
    if (!target) {
      return res.json({ products: [] });
    }

    const candidates = await db
      .collection('products')
      .find({ status: 'approved', _id: { $ne: target._id } })
      .toArray();

    const targetTags = new Set((target.tags || []).map((t) => String(t).toLowerCase()));
    const ranked = candidates
      .map((p) => {
        let score = p.category === target.category ? 5 : 0;
        for (const tag of p.tags || []) {
          if (targetTags.has(String(tag).toLowerCase())) score += 2;
        }
        score += Number(p.rating || 0) * 0.3;
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((item) => item.product);

    res.json({ products: ranked });
  } catch (err) {
    console.error('Error fetching similar products:', err);
    res.status(500).json({ error: 'Failed to load similar products' });
  }
});

app.listen(port, () => {
  console.log(`PixelMart server listening on port ${port}`);
});

getDb().catch((err) => {
  console.error('Initial MongoDB connection error:', err);
});
