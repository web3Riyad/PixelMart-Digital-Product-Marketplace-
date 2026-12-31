import { Router } from 'express';
import { ObjectId } from 'mongodb';
import Stripe from 'stripe';
import { getDb } from '../config/db.js';
import { verifyToken } from '../middleware/auth.js';

const router = Router();

function getStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not configured in pixelmart-server/.env');
  }
  return new Stripe(key);
}

// Create a Stripe Checkout Session (prices always read from MongoDB — never trusted from client)
router.post('/api/payments/create-checkout-session', verifyToken, async (req, res) => {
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
router.post('/api/payments/verify-session', async (req, res) => {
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

export default router;
