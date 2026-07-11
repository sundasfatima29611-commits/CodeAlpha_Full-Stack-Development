# Trendora — Full-Stack E-Commerce Platform

A complete e-commerce web application built as part of the **CodeAlpha Full Stack
Development Internship** (Task 1: Simple E-commerce Store). Vanilla HTML/CSS/JS
frontend, real Express + MongoDB backend — no framework, no mock data.

## Features

- 🛍️ **Product catalog** — browsable by category (Women, Men, Accessories,
  Footwear), with a real product detail page for every item
- 🛒 **Shopping cart** — server-side, persisted per user (add / update quantity /
  remove), with "Add to Cart" and "Buy Now" on every product card
- 💳 **Order processing** — full checkout flow (shipping address, order summary,
  live shipping calculation) that creates a real order and clears the cart
- 🔐 **User registration & login** — JWT-based authentication, bcrypt-hashed
  passwords
- 👤 **Account management** — profile editing, saved addresses, order history
- 🗄️ **Database** — MongoDB (Mongoose) storing products, users, carts, and orders
- 🎨 **Themeable UI** — a live color-swatch theme switcher that persists across
  the whole site

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, vanilla JavaScript (no framework, no build step) |
| Backend | Node.js, Express.js |
| Database | MongoDB with Mongoose |
| Auth | JSON Web Tokens (JWT), bcrypt |
| Security | Helmet, express-rate-limit, CORS |

## Project Structure

```
trendora/
├── frontend/            static site — served by any static host
│   ├── *.html            one page per route (index, products, product, cart, checkout, ...)
│   ├── css/               one stylesheet per page + shared css/style.css
│   └── js/
│       ├── apiClient.js   fetch wrapper + auth token storage
│       ├── api.js          typed accessors over every backend endpoint
│       └── ...              per-page logic (app.js, cart.js, checkout.js, ...)
└── backend/              Express REST API
    ├── models/            User, Product, Cart, Order (Mongoose schemas)
    ├── controllers/       request handlers
    ├── routes/            /api/auth, /api/users, /api/products, /api/cart, /api/orders
    ├── middleware/        JWT auth, error handling, file upload
    └── utils/              seedProducts.js — loads the real catalog into MongoDB
```

## API Endpoints

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Create an account | — |
| POST | `/api/auth/login` | Log in, get a JWT | — |
| GET | `/api/products` | List products (`?category=`, `?featured=`, `?keyword=`) | — |
| GET | `/api/products/:slug` | Product detail | — |
| GET | `/api/users/profile` | Current user's profile | ✅ |
| PUT | `/api/users/profile` | Update profile | ✅ |
| GET/POST | `/api/users/addresses` | Saved addresses | ✅ |
| GET | `/api/cart` | Current user's cart | ✅ |
| POST | `/api/cart` | Add an item | ✅ |
| PUT/DELETE | `/api/cart/:slug` | Update or remove an item | ✅ |
| POST | `/api/orders` | Create an order from the cart | ✅ |
| GET | `/api/orders/myorders` | Order history | ✅ |
| GET | `/api/orders/:id` | Single order | ✅ |

## Running Locally

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # fill in MONGO_URI and JWT_SECRET
npm run seed                # loads the product catalog into MongoDB
npm start                    # → http://localhost:5001
```

Needs a running MongoDB — either local `mongod`, or a
[MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) connection string
in `MONGO_URI`.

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
