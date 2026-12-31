# PixelMart – Digital Product Marketplace

A full-stack **multi-vendor digital product marketplace** where independent creators can apply to sell digital assets—website templates, UI kits, source-code packages, graphics, illustrations, e-books, and presentation decks—while buyers can discover, purchase via Stripe, and review verified products.

---

## Live Demo & Repositories

- **Live Client URL:** https://pixel-mart-digital-product-marketpl-one.vercel.app/
- **Live Server URL:** `https://your-deployed-server-url.com` *(update after server deployment)*
- **Repository:** [PixelMart-Digital-Product-Marketplace](https://github.com/web3Riyad/PixelMart-Digital-Product-Marketplace-)

---

## Key Features

### Marketplace & Discovery
- **Editorial Hero Section** with custom studio-lit showcase carousel and reusable search bar redirecting to `/products?search=...`.
- **Dynamic Home Page Sections** backed by live MongoDB data: Featured Products (6 approved), Gemini AI Product Finder, Trending Products (ranked by `totalSales`), Featured Creators, Why Choose PixelMart, Customer Reviews (single-row carousel), How It Works, and Become a Seller CTA.
- **Explore Products (`/products`)** with server-side search, category/price/rating/file-type filters, sorting (Recently Added, Popular, Price Low→High, Price High→Low), and pagination synchronized with URL query parameters.
- **Product Details (`/products/[id]`)** featuring image gallery, full metadata (file type, file size, tags, last updated), order summary (Subtotal, Discount, Final Amount), Buy Now / Add to Cart, Similar Recommended Products, and verified buyer reviews.
- **Light & Dark Theme** with polished burgundy (`#330808`) light mode, caramel (`#B06F4B`) dark mode, and persistent `localStorage` toggle.

### Authentication & Role-Based Access Control (RBAC)
- Powered by **Better Auth** with **MongoDB Adapter** supporting email/password and Google OAuth.
- Three strict stakeholder roles: **`buyer`**, **`seller`**, and **`admin`**.
- **Security by design:** All new registrations (email/password and Google) receive the **`buyer`** role by default (`input: false`). Users cannot self-assign `seller` or `admin` permissions.
- Buyers can apply via **`/become-seller`**; once approved by an Admin, their role upgrades automatically from `buyer` → `seller`.

- **Express Token & RBAC Middleware** (`pixelmart-server/middleware/auth.js`) verifying Better Auth sessions via `Authorization: Bearer <token>` (attached automatically by `src/lib/api-client.ts`).
- **Complete Public & System Pages:** `/about`, `/contact`, `/privacy-policy`, `/terms`, `/unauthorized`, custom `not-found.tsx`, `loading.tsx`, `error.tsx`, and custom PixelMart brand `icon.svg`.
- **Reusable Pagination** across 9 catalog & dashboard pages and **imgbb image upload** (`src/lib/upload-image.ts`) on Register, Add Product, and Profile forms.

### Private Per-User Cart & Stripe Payments
- Per-user cart persisted under `pixelmart-cart:<email>` with navbar badge (hidden for guests), item selection checkboxes, Select All alignment, and highlighted Clear Cart action.
- **Stripe Checkout** initiated and verified on the Express backend (`POST /api/payments/create-checkout-session`, `POST /api/payments/verify-session`).
- Authoritative prices are read directly from MongoDB (never trusted from client requests).
- Idempotent order recording prevents duplicate orders on refresh; automatically calculates **10% platform commission** and **90% seller net earnings** and increments `totalSales`.
- Dedicated `/payment/success`, `/payment/cancelled`, and `/payment/failed` pages.

### Gemini AI Product Recommendations
- Natural-language **AI Product Finder** powered by **Google Gemini (`gemini-2.5-flash`)** through the Express backend (`POST /api/ai/recommend`).
- Grounded strictly in approved MongoDB product IDs to prevent hallucinated listings or prices.
- Automatic graceful fallback to smart catalog keyword/budget/rating scoring if `GEMINI_API_KEY` is missing or rate-limited.
- Clear Results button to reset AI searches anytime.

### Role-Specific Dashboards (Sticky AI-Workspace Sidebar)
Each dashboard uses a collapsible, fixed-viewport sidebar with subtle grain texture, thin scrollbar, theme toggle, and logout:

- **Buyer Dashboard (`/dashboard/buyer`)**
  - **Overview:** Live KPIs (purchases, total spent, downloadable products, reviews), recent purchases, and downloads.
  - **My Purchases:** Orders table + details modal with Transaction ID & gateway.
  - **My Reviews:** Create, edit, and delete reviews for verified purchased products only.
  - **Profile:** Update name, phone, bio, and image (role & account status immutable).
- **Seller Studio (`/dashboard/seller`)**
  - **Overview:** Product status counts, total sales, net earnings (90%), average rating, monthly sales/earnings chart, and best sellers.
  - **Add Product:** Active category dropdown, validation, private file key; always saved as `pending`.
  - **My Products:** Table with rejection reasons, Edit modal (returns to `pending`), Archive, and Delete.
  - **Sales & Earnings:** Paid order items with 10% commission / 90% net breakdown.
  - **Reviews & Profile:** Read-only product reviews with filters + store profile & public approved listings.
- **Admin Console (`/dashboard/admin`)**
  - **Overview:** Platform KPIs, monthly revenue chart, and category distribution chart.
  - **Users:** Role management & block/unblock (protects the only active Admin account).
  - **Seller Applications:** Approve (auto-upgrades Buyer → Seller) or Reject with reason.
  - **Products & Archive:** Preview modal for all statuses, Approve, Reject (requires reason), Delete, and dedicated **Archive** tab with Restore.
  - **Orders & Payments:** Search/filter auditing (unverified orders cannot be manually marked paid).
  - **Reviews:** Remove violating reviews with logged moderation reason.

---

## Tech Stack & Packages

### Client (`pixelmart`)
| Package | Purpose |
| --- | --- |
| `next` (`16.5.3`) | React framework (App Router, Turbopack, Cache Components) |
| `react` / `react-dom` (`19.3.1`) | UI rendering |
| `better-auth` (`^1.7.32`) | Email/password & Google OAuth authentication |
| `@better-auth/mongo-adapter` (`^1.7.32`) | MongoDB adapter for Better Auth |
| `mongodb` (`^7.10.1`) | MongoDB driver for Better Auth adapter |
| `framer-motion` (`^15.0.3`) | Viewport, hover, carousel, and toast animations |
| `tailwindcss` (`4.3.3`) / `@tailwindcss/turbopack` | Utility-first styling & custom light/dark theme tokens |
| `typescript` (`^5`), `eslint` (`^10`) | Type safety and code quality |

### Server (`pixelmart-server`)
| Package | Purpose |
| --- | --- |
| `express` (`^5.3.0`) | Modular REST API server |
| `mongodb` (`^8.0.0`) | MongoDB Atlas database driver & aggregation pipelines |
| `stripe` (`^23.4.0`) | Server-side Stripe Checkout creation & verification |
| `cors` (`^2.8.6`) | Cross-origin requests between client and server |
| `dotenv` (`^18.0.10`) | Environment variable loading |

---

## Project Architecture

```text
Assignment10/
├── pixelmart/                     # Next.js 16 Frontend
│   └── src/
│       ├── app/                   # App Router pages & Better Auth API route
│       │   ├── api/auth/[...all]/ # Better Auth handler
│       │   ├── products/          # Explore & Product Details ([id])
│       │   ├── cart/              # Private per-user cart
│       │   ├── become-seller/     # Private seller application & status page
│       │   ├── payment/           # success, cancelled, failed pages
│       │   ├── login/ & register/ # Auth pages (email/password + Google)
│       │   └── dashboard/         # buyer/, seller/, admin/ (+ archive/)
│       ├── components/            # Navbar, Hero, ProductCard, AI Finder, Shells, etc.
│       ├── lib/                   # auth.ts & auth-client.ts
│       └── types/                 # Shared TypeScript interfaces
└── pixelmart-server/              # Modular Express 5 Backend
    ├── index.js                   # Entry point & route mounting
    ├── config/db.js               # DNS setup, MongoClient & getDb()
    ├── utils/helpers.js           # escapeRegex, rating recalc, seller order helpers
    └── routes/
        ├── public.js              # Categories, products, creators, reviews, applications
        ├── buyer.js               # Buyer overview, purchases, reviews CRUD, profile
        ├── seller.js              # Seller overview, products CRUD, sales, earnings, profile
        ├── admin.js               # Admin overview, users, apps, products, orders, payments, reviews
        ├── payments.js            # Stripe checkout & session verification
        └── ai.js                  # Gemini AI recommendations & similar products
```

---

## Environment Variables

### Client (`pixelmart/.env`)
```env
MONGODB_USER=your_mongodb_user
MONGODB_PASSWORD=your_mongodb_password
MONGODB_URL=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/
BETTER_AUTH_SECRET=your_random_secret_string
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
# Optional: enables hosted avatar uploads on /register
NEXT_PUBLIC_IMGBB_API_KEY=your_imgbb_api_key
```

### Server (`pixelmart-server/.env`)
```env
MONGODB_USER=your_mongodb_user
MONGODB_PASSWORD=your_mongodb_password
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
GEMINI_API_KEY=AIza_your_gemini_api_key
# Optional for production CORS & Stripe redirects
CLIENT_URL=http://localhost:3000
PORT=5000
```

> **Google OAuth Redirect URI:** Add `http://localhost:3000/api/auth/callback/google` in Google Cloud Console (and your production domain URL after deploying).

---

## Getting Started Locally

1. **Install dependencies**
   ```bash
   cd pixelmart-server && npm install
   cd ../pixelmart && npm install
   ```

2. **Configure `.env` files** in both `pixelmart-server/` and `pixelmart/` using the templates above.

3. **Run the Express server** (port `5000`)
   ```bash
   cd pixelmart-server
   node index.js
   ```

4. **Run the Next.js client** (port `3000`)
   ```bash
   cd pixelmart
   npm run dev
   ```

5. **Open** `http://localhost:3000`

---

## API Overview (`pixelmart-server`)

| Group | Endpoints |
| --- | --- |
| **Public** | `GET /api/categories`, `GET /api/products/featured`, `GET /api/products/trending`, `GET /api/products`, `GET /api/products/:id`, `GET /api/creators/featured`, `GET /api/reviews/featured`, `GET/POST /api/seller-applications` |
| **Buyer** | `GET /api/buyer/overview`, `GET /api/buyer/purchases`, `GET/POST/PATCH/DELETE /api/buyer/reviews`, `GET/PATCH /api/buyer/profile` |
| **Seller** | `GET /api/seller/overview`, `GET/POST/PATCH/DELETE /api/seller/products`, `GET /api/seller/sales`, `GET /api/seller/earnings`, `GET /api/seller/reviews`, `GET/PATCH /api/seller/profile` |
| **Admin** | `GET /api/admin/overview`, `GET/PATCH /api/admin/users`, `GET/PATCH /api/admin/seller-applications`, `GET/PATCH/DELETE /api/admin/products`, `GET /api/admin/orders`, `GET /api/admin/payments`, `GET/DELETE /api/admin/reviews` |
| **Payments** | `POST /api/payments/create-checkout-session`, `POST /api/payments/verify-session` |
| **AI** | `POST /api/ai/recommend`, `GET /api/products/:id/similar` |

---

## Stripe Test Card

Use in **Test Mode** (`sk_test_...`):
- **Success:** `4242 4242 4242 4242` • Any future expiry • Any 3-digit CVC • Any ZIP
- **Declined:** `4000 0000 0000 0002`

---

## Author

**Riyad Khandakar** — [GitHub](https://github.com/web3Riyad)
