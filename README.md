# Trendora

A full-stack e-commerce site — vanilla HTML/CSS/JS frontend, Express + MongoDB backend.

## Project structure

```
trendora/
  frontend/   static site (no build step) — served by any static host
  backend/    Express REST API (auth, products, cart, orders) — Node + MongoDB
```

## Local development

### Backend

```bash
cd backend
npm install
cp .env.example .env   # then fill in MONGO_URI and JWT_SECRET
npm run seed            # loads the product catalog from frontend/js/products-data.js
npm start                # http://localhost:5001
```

Requires a running MongoDB instance — either local (`mongod`) or a
[MongoDB Atlas](https://www.mongodb.com/cloud/atlas/register) connection string in `MONGO_URI`.

### Frontend

Any static file server works, e.g.:

```bash
cd frontend
python3 -m http.server 8934
```

Then open `http://localhost:8934/index.html`. Set `js/apiClient.js`'s `API_BASE_URL`
to point at the backend (defaults to `http://localhost:5001/api` for local dev).

## Deployment

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions covering MongoDB
Atlas, deploying the API to Render, and deploying the static frontend.
