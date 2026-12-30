import cors from 'cors';
import dns from 'node:dns';
import express from 'express';
import { MongoClient, ObjectId } from 'mongodb';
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

app.listen(port, () => {
  console.log(`PixelMart server listening on port ${port}`);
});

getDb().catch((err) => {
  console.error('Initial MongoDB connection error:', err);
});
