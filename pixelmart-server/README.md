# PixelMart Server

Modular Express 5 + MongoDB REST API powering **PixelMart – Digital Product Marketplace**, including Stripe payment processing and Gemini AI product recommendations.

## Structure

```text
pixelmart-server/
├── index.js            # Express app setup, CORS, JSON limit (10mb), route mounting
├── config/
│   └── db.js           # DNS configuration, MongoClient, and getDb()
├── utils/
│   └── helpers.js      # Regex escaping, rating recalculation, seller order helpers
└── routes/
    ├── public.js       # Categories, products, creators, reviews, seller applications
    ├── buyer.js        # Buyer overview, purchases, verified reviews CRUD, profile
    ├── seller.js       # Seller overview, products CRUD, sales, earnings, reviews, profile
    ├── admin.js        # Admin overview, users, applications, products, orders, payments, reviews
    ├── payments.js     # Stripe Checkout creation & verification
    └── ai.js           # Gemini AI recommendations & similar products
```

## Packages Used

- `express` (`^5.3.0`) — HTTP server & routing
- `mongodb` (`^8.0.0`) — MongoDB Atlas driver & aggregation pipelines
- `stripe` (`^23.4.0`) — Server-side Checkout & payment verification
- `cors` (`^2.8.6`) — Cross-origin resource sharing
- `dotenv` (`^18.0.10`) — Environment variable configuration

## Environment Variables (`.env`)

```env
MONGODB_USER=your_mongodb_user
MONGODB_PASSWORD=your_mongodb_password
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
GEMINI_API_KEY=AIza_your_gemini_api_key
CLIENT_URL=http://localhost:3000
PORT=5000
```

## Running Locally

```bash
npm install
node index.js
```

Server starts on `http://localhost:5000` (health check: `GET /`).
