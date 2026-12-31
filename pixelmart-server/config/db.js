import dns from 'node:dns';
import { MongoClient } from 'mongodb';
import 'dotenv/config';

dns.setServers(['8.8.8.8', '1.1.1.1']);

const uri = `mongodb+srv://${process.env.MONGODB_USER}:${process.env.MONGODB_PASSWORD}@cluster0.khhcdmh.mongodb.net/`;
export const client = new MongoClient(uri);

let dbPromise = null;

async function ensureIndexes(db) {
  try {
    await Promise.all([
      // Products: explore filtering, trending sort, seller lookup
      db.collection('products').createIndex({ status: 1, category: 1 }),
      db.collection('products').createIndex({ status: 1, totalSales: -1, rating: -1 }),
      db.collection('products').createIndex({ sellerEmail: 1, createdAt: -1 }),
      db.collection('products').createIndex({ createdAt: -1 }),

      // Orders: buyer history, seller sales, idempotent Stripe session lookup
      db.collection('orders').createIndex({ buyerEmail: 1, createdAt: -1 }),
      db.collection('orders').createIndex({ paymentStatus: 1, 'items.sellerEmail': 1 }),
      db.collection('orders').createIndex(
        { stripeSessionId: 1 },
        { unique: true, sparse: true }
      ),

      // Reviews: product reviews & duplicate review check
      db.collection('reviews').createIndex({ productId: 1, createdAt: -1 }),
      db.collection('reviews').createIndex({ buyerEmail: 1, productId: 1 }),

      // Seller Applications & Auth Session lookups
      db.collection('sellerApplications').createIndex({ userEmail: 1, status: 1 }),
      db.collection('session').createIndex({ token: 1 }),
    ]);
    console.log('MongoDB indexes ensured successfully.');
  } catch (err) {
    console.warn('Index setup warning:', err?.message);
  }
}

export async function getDb() {
  if (!dbPromise) {
    dbPromise = client.connect().then(async () => {
      console.log('Successfully connected to MongoDB (pixelmart)!');
      const db = client.db('pixelmart');
      await ensureIndexes(db);
      return db;
    });
  }
  return dbPromise;
}
