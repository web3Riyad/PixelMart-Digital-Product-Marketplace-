# PixelMart – Multi-Vendor Digital Product Marketplace

**PixelMart** is a full-stack multi-vendor digital marketplace where independent creators apply to publish and sell digital products—website templates, UI kits, source-code packages, graphics, illustrations, e-books, and presentation decks—while buyers discover products via **Gemini AI** or advanced backend filtering, purchase securely with **Stripe**, and leave verified reviews.

> This repository contains both the **Next.js 16 frontend (`pixelmart/`)** and the **modular Express 5 + MongoDB backend (`pixelmart-server/`)**.

---

## Live Demo & Links

- **Live Client URL:** https://pixel-mart-digital-product-marketpl-one.vercel.app/
- **Live Server URL:** `https://pixel-mart-digital-product-marketpl-pi.vercel.app/`
- **GitHub Repository:** [web3Riyad/PixelMart-Digital-Product-Marketplace-](https://github.com/web3Riyad/PixelMart-Digital-Product-Marketplace-)
- **Client Documentation:** [pixelmart/README.md](./pixelmart/README.md)
- **Server Documentation:** [pixelmart-server/README.md](./pixelmart-server/README.md)

---

## System Architecture

```mermaid
flowchart LR
    U["Browser (Buyer / Seller / Admin)"] --> FE["Next.js 16 Client\n(pixelmart)"]
    FE -->|"Auth (Email/Password & Google)"| BA["Better Auth Handler\n/api/auth/[...all]"]
    BA --> DB[("MongoDB Atlas\n(pixelmart)")]
    FE -->|"REST API Calls"| BE["Express 5 Modular API\n(pixelmart-server)"]
    BE --> DB
    BE -->|"Checkout & Verify"| ST["Stripe API"]
    BE -->|"Structured JSON Recommendations"| GM["Google Gemini API\n(gemini-2.5-flash)"]
```

---

## Key Features

### Public Marketplace Experience

- **Editorial Hero Section** with custom studio-lit product showcase carousel and reusable search bar routing to `/products?search=...`.
- **Dynamic Home Page** powered by live MongoDB data:
  - **Featured Products** (6 approved products via MongoDB `.limit(6)`)
  - **Gemini AI Product Finder** (natural-language discovery with clear/reset controls)
  - **Trending Products** (ranked by `totalSales`)
  - **Featured Creators** (published product counts & sales)
  - **Why Choose PixelMart**, **Customer Reviews** (single-row carousel), **How It Works**, and **Become a Seller** CTA.
- **Explore Products (`/products`)** with server-side search, category/price/rating/file-type filters, sorting (`recent`, `popular`, `price_asc`, `price_desc`), and pagination synchronized with URL query parameters.
- **Product Details (`/products/[id]`)** with image gallery, full metadata, order summary (Subtotal, Applicable Discount, Final Amount), Buy Now / Add to Cart, Similar Recommended Products, and verified purchaser reviews.
- **Light & Dark Theme** featuring deep burgundy (`#330808`) light mode, warm caramel (`#B06F4B`) dark mode, and persistent `localStorage` toggle.

### Authentication & Role-Based Access Control (RBAC)

- **Better Auth + MongoDB Adapter** supporting email/password registration & login (with live password strength checklist) and **Google OAuth**.
- Three strict stakeholder roles: **`buyer`**, **`seller`**, and **`admin`**.
- All new sign-ups (email/password and Google) receive the **`buyer`** role by default (`input: false`). Users cannot self-assign `seller` or `admin`.
- Buyers can submit a **Seller Application** on **`/become-seller`** (`pending` → `approved` / `rejected`). Once approved by an Admin, the user's role automatically upgrades from **`buyer` → `seller`**.
- **Express Token & RBAC Middleware** (`middleware/auth.js`): verifies Better Auth session tokens (`Authorization: Bearer <token>` or session cookie) against MongoDB, enforces `verifyBuyer` / `verifySeller` / `verifyAdmin`, and blocks suspended accounts (`403`).
- Authenticated client fetch wrapper (`src/lib/api-client.ts`) automatically attaches the bearer token on protected requests.

### Private Per-User Cart & Stripe Payments

- Per-user cart stored under `pixelmart-cart:<email>`, hidden from guests, with live Navbar badge, item selection checkboxes, Select All alignment, and highlighted Clear Cart button.
- **Stripe Checkout** initiated and verified on the Express backend (`POST /api/payments/create-checkout-session`, `POST /api/payments/verify-session`).
- Authoritative prices are read from MongoDB (never trusted from client input), with idempotent order creation, **10% platform commission**, **90% seller net earnings**, and automatic `totalSales` increments.
- Dedicated **`/payment/success`**, **`/payment/cancelled`**, and **`/payment/failed`** routes.

### Gemini AI Product Recommendations

- Natural-language **AI Product Finder** powered by **Google Gemini (`gemini-2.5-flash`)** on Express (`POST /api/ai/recommend`).
- Grounded strictly in real approved MongoDB product IDs (prevents hallucinated products or wrong prices).
- Automatic graceful fallback to smart catalog keyword/budget/rating matching when `GEMINI_API_KEY` is missing or unavailable.
- **Similar Recommended Products** endpoint (`GET /api/products/:id/similar`) on Product Details pages.

### Role-Specific Dashboards (Sticky AI-Workspace Sidebar)

All 3 dashboards feature a fixed, collapsible sidebar with subtle grain texture, thin scrollbar, theme toggle, and logout:

| Role       | Base Route          | Included Pages                                                                                                                                                                                                                                                                                                                   |
| ---------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Buyer**  | `/dashboard/buyer`  | Overview (live KPIs, recent purchases & downloads), My Purchases (table + receipt modal), My Reviews (create/edit/delete verified reviews), Profile                                                                                                                                                                              |
| **Seller** | `/dashboard/seller` | Overview (KPIs, monthly sales/earnings chart, best sellers), Add Product (`pending`), My Products (edit/archive/delete + rejection reasons), Sales, Earnings (10% fee / 90% net), Reviews (read-only + filters), Profile & public listings                                                                                       |
| **Admin**  | `/dashboard/admin`  | Overview (KPIs, monthly revenue chart, category distribution), Users (role change & block/unblock with sole-admin protection), Seller Applications (approve/reject), Products (preview modal for all statuses, approve/reject/archive/delete), Archive (dedicated tab with restore/delete), Orders, Payments, Reviews moderation |

---

### Additional Production Enhancements

- **Pagination** across **9 pages** (`/products`, Admin Products/Archive/Users/Orders/Payments/Reviews, Seller Products, Buyer Purchases).
- **MongoDB Indexes** (`config/db.js`) optimizing `products`, `orders` (incl. unique sparse `stripeSessionId`), `reviews`, `sellerApplications`, and `session` lookups.
- **Image Hosting (imgbb)** via reusable `src/lib/upload-image.ts` across Register, Add Product, Buyer Profile, and Seller Profile forms.
- **Complete Public & System Pages:** `/about`, `/contact`, `/privacy-policy`, `/terms`, `/unauthorized`, custom `not-found.tsx`, `loading.tsx`, `error.tsx`, and custom PixelMart brand `icon.svg`.

---

## Repository Structure

```text
Assignment10/
├── README.md                      # Root project documentation
├── pixelmart/                     # Next.js 16 Client (App Router, TS, Tailwind v4)
│   ├── public/images/             # Custom studio-lit hero showcase assets
│   └── src/
│       ├── app/                   # Pages, API auth handler, dashboards, payment pages
│       ├── components/            # Navbar, Hero, ProductCard, AI Finder, Footer, Shells
│       ├── lib/                   # auth.ts, auth-client.ts, api-client.ts, upload-image.ts
│       └── types/                 # Shared TypeScript interfaces
└── pixelmart-server/              # Express 5 Modular API (ES Modules)
    ├── index.js                   # Entry point, CORS, JSON (10mb), route mounting
    ├── config/db.js               # DNS setup, MongoClient, getDb(), & indexes
    ├── middleware/auth.js         # verifyToken, verifyBuyer, verifySeller, verifyAdmin
    ├── utils/helpers.js           # escapeRegex, rating recalc, seller order helpers
    └── routes/
        ├── public.js              # Categories, products, creators, reviews, applications
        ├── buyer.js               # Buyer overview, purchases, reviews CRUD, profile
        ├── seller.js              # Seller overview, products CRUD, sales, earnings, profile
        ├── admin.js               # Admin overview, users, apps, products, orders, payments, reviews
        ├── payments.js            # Stripe Checkout creation & verification
        └── ai.js                  # Gemini AI recommendations & similar products
```

---

## Tech Stack

- **Frontend (`pixelmart`):** Next.js `16.5.3`, React `19.3.1`, TypeScript `5`, Tailwind CSS `4.3.3`, Framer Motion `15.0.3`, Better Auth `1.7.32`, MongoDB Adapter (`^1.7.32`), ESLint `10`.
- **Backend (`pixelmart-server`):** Node.js (ES Modules), Express `5.3.0`, MongoDB `8.0.0`, Stripe `23.4.0`, CORS `2.8.6`, Dotenv `18.0.10`.
- **Database & External Services:** MongoDB Atlas, Google OAuth 2.0, Stripe (Test Mode), Google Gemini API (`gemini-2.5-flash`).

---

## Environment Variables

### `pixelmart/.env`

```env
MONGODB_USER=mongodb_user
MONGODB_PASSWORD=mongodb_password
MONGODB_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/
BETTER_AUTH_SECRET=random_secret_string
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
GOOGLE_CLIENT_ID=google_oauth_client_id
GOOGLE_CLIENT_SECRET=google_oauth_client_secret
# Optional: hosted image uploads on /register, Add Product, and Profile pages
NEXT_PUBLIC_IMGBB_API_KEY=imgbb_api_key
```

### `pixelmart-server/.env`

```env
MONGODB_USER=mongodb_user
MONGODB_PASSWORD=mongodb_password
STRIPE_SECRET_KEY=sk_test_stripe_secret_key
GEMINI_API_KEY=AIza_gemini_api_key
# Optional for production deployment
CLIENT_URL=http://localhost:3000
PORT=5000
```

---

## Local Development Setup

```bash
# 1. Start the Express backend (port 5000)
cd pixelmart-server
npm install
node index.js

# 2. In a second terminal, start the Next.js frontend (port 3000)
cd pixelmart
npm install
npm run dev
```

Visit **`http://localhost:3000`**.

---

## Stripe Test Cards

| Scenario           | Card Number           | Expiry          | CVC          |
| ------------------ | --------------------- | --------------- | ------------ |
| **Success (Visa)** | `4242 4242 4242 4242` | Any future date | Any 3 digits |
| **Declined**       | `4000 0000 0000 0002` | Any future date | Any 3 digits |

---

## Deployment Checklist

- [x] Replace client live URL placeholder with `https://pixel-mart-digital-product-marketpl-one.vercel.app/`.
- [x] Add `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `STRIPE_SECRET_KEY`, `GEMINI_API_KEY`, and `NEXT_PUBLIC_IMGBB_API_KEY`.
- [ ] Update `CLIENT_URL` on the server and `NEXT_PUBLIC_API_URL` / `BETTER_AUTH_URL` / `NEXT_PUBLIC_APP_URL` on the client to match deployed URLs.
- [ ] Add production Google OAuth callback URL: `https://pixel-mart-digital-product-marketpl-one.vercel.app/api/auth/callback/google`.

---

## Author

**Riyad Khandakar** — [GitHub](https://github.com/web3Riyad)
