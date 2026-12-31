import cors from 'cors';
import express from 'express';
import 'dotenv/config';

import { getDb } from './config/db.js';
import adminRoutes from './routes/admin.js';
import aiRoutes from './routes/ai.js';
import buyerRoutes from './routes/buyer.js';
import paymentRoutes from './routes/payments.js';
import publicRoutes from './routes/public.js';
import sellerRoutes from './routes/seller.js';

const app = express();
const port = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'PixelMart API' });
});

// Mount modular route files
app.use(publicRoutes);
app.use(buyerRoutes);
app.use(sellerRoutes);
app.use(adminRoutes);
app.use(paymentRoutes);
app.use(aiRoutes);

app.listen(port, () => {
  console.log(`PixelMart server listening on port ${port}`);
});

getDb().catch((err) => {
  console.error('Initial MongoDB connection error:', err);
});
