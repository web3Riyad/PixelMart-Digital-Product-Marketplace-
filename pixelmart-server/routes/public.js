import { Router } from 'express';
import { ObjectId } from 'mongodb';
import { getDb } from '../config/db.js';
import { escapeRegex } from '../utils/helpers.js';

const router = Router();

// Public: Active categories
router.get('/api/categories', async (req, res) => {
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
router.get('/api/products/featured', async (req, res) => {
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
router.get('/api/products/trending', async (req, res) => {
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
router.get('/api/products', async (req, res) => {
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
router.get('/api/products/:id', async (req, res) => {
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
router.get('/api/creators/featured', async (req, res) => {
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
router.get('/api/reviews/featured', async (req, res) => {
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

// Become a Seller: Get logged-in user's latest application
router.get('/api/seller-applications/me', async (req, res) => {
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
router.post('/api/seller-applications', async (req, res) => {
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

export default router;
