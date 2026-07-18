# Trendora — Full-Stack E-Commerce Platform

A complete e-commerce platform built as part of the **CodeAlpha Full Stack
Development Internship** (Task 1: Simple E-commerce Store), then extended into
a SaaS-grade store. Vanilla HTML/CSS/JS frontend (no framework, no build
step), real Express + MongoDB backend — no mock data.

## Features

- 🛍️ **Product catalog** — browsable by category, with search (keyword),
  price-range and rating filters, and sort (featured/price/newest/rating)
- ❤️ **Wishlist** — save/remove products, dedicated page, live nav badge
- ⭐ **Reviews & ratings** — one review per user per product; average rating
  recalculates automatically
- 🛒 **Shopping cart** — server-side, persisted per user
- 💳 **Checkout & payments** — Stripe, JazzCash, and Easypaisa (hosted
  redirect, sandbox/test mode) alongside Cash on Delivery; shipping address,
  order summary, live shipping calculation
- 📦 **Order history** — status and payment state per order
- 📊 **Admin dashboard** — revenue, order/status breakdown, low-stock alerts,
  a 30-day revenue trend, and per-order status control
- 🔐 **Auth** — JWT sessions, bcrypt-hashed passwords; the *only* account that
  can ever become admin is the one matching `ADMIN_EMAIL` in `.env` — no
  signup field or API parameter grants `isAdmin`
- 📧 **Transactional email** — welcome email on signup, order-confirmation
  email on checkout (both optional — skipped cleanly if SMTP isn't configured)
- 👤 **Account management** — profile editing, saved addresses
- 🎨 **Responsive, themeable UI** — mobile nav collapses at 1040px; a live
  color-swatch theme switcher persists across the site

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (no framework, no build step) |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens (JWT), bcrypt |
| Payments | Stripe, JazzCash, Easypaisa (all sandbox/test mode) |
| Email | Nodemailer (SMTP) |
| Security | Helmet, express-rate-limit, CORS |

## Project Structure

```
trendora/
├── frontend/              static site — served by any static host
│   ├── *.html              one page per route (index, products, product,
│   │                       cart, checkout, orders, wishlist, admin, ...)
│   ├── css/                 one stylesheet per page + shared css/style.css
│   └── js/
│       ├── apiClient.js     fetch wrapper + auth token storage
│       ├── api.js            typed accessors over every backend endpoint
│       └── ...                per-page logic (app.js, products.js, checkout.js, admin.js, ...)
└── backend/                Express REST API
    ├── models/              User, Product, Cart, Order, Wishlist (Mongoose schemas)
    ├── controllers/          request handlers (products, cart, orders, wishlist, admin, payments, auth, users)
    ├── routes/               /api/{auth,users,products,cart,orders,wishlist,admin,payments}
    ├── middleware/           JWT auth, error handling, file upload
    └── utils/                seedProducts.js, mailer.js, paymentHash.js (JazzCash/Easypaisa signing)
```

## API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create an account (auto-promoted to admin if it matches `ADMIN_EMAIL`) | — |
| POST | `/api/auth/login` | Log in, get a JWT | — |
| GET | `/api/products` | List products (`?category=&keyword=&minPrice=&maxPrice=&minRating=&sort=`) | — |
| GET | `/api/products/:slug` | Product detail | — |
| POST | `/api/products/:slug/reviews` | Submit a review (once per user) | ✅ |
| POST/PUT/DELETE | `/api/products` *(admin)* | Product CRUD | ✅ admin |
| GET | `/api/users/profile` | Current user's profile | ✅ |
| PUT | `/api/users/profile` | Update profile | ✅ |
| GET/POST/DELETE | `/api/users/addresses` | Saved addresses | ✅ |
| GET/POST/PUT/DELETE | `/api/cart` | Cart CRUD | ✅ |
| GET/POST/DELETE | `/api/wishlist` | Wishlist CRUD | ✅ |
| POST | `/api/orders` | Create an order from the cart | ✅ |
| GET | `/api/orders/myorders` | Order history | ✅ |
| GET | `/api/orders/:id` | Single order | ✅ |
| POST | `/api/payments/{stripe,jazzcash,easypaisa}/create-session` | Start a hosted payment | ✅ |
| POST | `/api/payments/{jazzcash,easypaisa}/callback`, `/stripe/webhook` | Provider payment confirmation | — (signature-verified) |
| GET | `/api/admin/stats` | Revenue, order/status breakdown, low stock | ✅ admin |
| GET | `/api/admin/orders` | All orders, paginated | ✅ admin |
| PUT | `/api/admin/orders/:id/status` | Update an order's status | ✅ admin |

## Running Locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm run seed               # loads the product catalog into MongoDB
npm start                   # → http://localhost:5001
```

Needs a running MongoDB — either local `mongod`, or a
[MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) connection
string in `MONGO_URI`.

**Becoming the admin:** set `ADMIN_EMAIL` in `.env` to your own email, then
register (or log in) with that exact address — that account is auto-promoted,
everyone else stays a regular shopper no matter what they submit. Same idea
as designating the store owner in Shopify or the first user in WordPress.

**Payments:** Stripe/JazzCash/Easypaisa each need their own sandbox
credentials in `.env` (see the comments in `.env.example` for where to get
free test keys); leave a provider's block blank to disable it — Cash on
Delivery always works regardless.

**Transactional email:** set `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` in `.env` to
enable the welcome and order-confirmation emails. For Gmail: enable 2-Step
Verification, generate an **App Password**, and use
`SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`. Leave blank to skip emails
entirely — nothing else breaks.

### 2. Frontend

```bash
cd frontend
python3 -m http.server 8934
```

Open `http://localhost:8934/index.html`. `js/apiClient.js` points at
`http://localhost:5001/api` by default in local dev.

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for the full walkthrough (MongoDB Atlas →
Render → Netlify).

## License

MIT
