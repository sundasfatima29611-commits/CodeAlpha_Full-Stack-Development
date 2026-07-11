# Deploying Trendora

Three pieces to deploy: the **database** (MongoDB Atlas), the **API**
(Render), and the **static frontend** (Netlify, Vercel, or similar). They end
up on three different domains, so a few settings have to be pointed at each
other manually — that's most of what this doc is about.

---

## 1. MongoDB Atlas (database)

1. Sign up / log in at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas/register).
2. Create a free (M0) cluster.
3. **Database Access** (left sidebar) → add a database user with a username/password.
4. **Network Access** (left sidebar) → add `0.0.0.0/0` ("Allow access from anywhere").
   Render's servers don't have a fixed IP, so this is the standard approach for
   this kind of deployment — security relies on the DB username/password, not
   an IP allowlist.
5. **Database** → **Connect** → **Drivers** → **Node.js** → copy the connection
   string. It looks like:
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   ```
   Replace `<username>`/`<password>` with the values from step 3, and add a
   database name before the `?`, e.g. `.../trendora?retryWrites=...`.

Keep this string handy — it's the `MONGO_URI` for the next step.

---

## 2. Backend → Render

1. Push this repo to GitHub (see step 0 below if you haven't yet).
2. At [render.com](https://render.com), sign up / log in → **New** → **Web Service**.
3. Connect your GitHub repo.
4. Configure:
   - **Root Directory**: `trendora/backend`
   - **Runtime**: Node
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: Free is fine to start
5. Add environment variables (Render dashboard → **Environment**):
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGO_URI` | the Atlas connection string from step 1 |
   | `JWT_SECRET` | a long random string — generate one with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `JWT_EXPIRES_IN` | `30d` |
   | `CLIENT_ORIGIN` | your frontend's deployed URL (step 3) — you can leave this blank for the first deploy and fill it in once you have the frontend URL, then redeploy |
   
   Do **not** set `PORT` — Render provides it automatically and the app already reads `process.env.PORT`.
6. Deploy. Once live, note the service URL (e.g. `https://trendora-api.onrender.com`).
7. Seed the production database once, from your machine, pointed at Atlas:
   ```bash
   cd trendora/backend
   MONGO_URI="<your Atlas connection string>" npm run seed
   ```
8. Sanity check: `curl https://<your-render-url>/api/health` → `{"status":"ok"}`.

**Free tier note**: Render's free web services spin down after inactivity and
take ~30–60s to wake up on the next request. That's normal, not a bug.

---

## 3. Frontend → Netlify (or Vercel / any static host)

The frontend is plain static files — no build step.

1. In `trendora/frontend/js/apiClient.js`, set `PRODUCTION_API_BASE_URL` to
   your Render URL + `/api`, e.g.:
   ```js
   const PRODUCTION_API_BASE_URL = 'https://trendora-api.onrender.com/api';
   ```
   Commit this change.
2. At [netlify.com](https://netlify.com), sign up / log in → **Add new site** → **Import an existing project** → connect the same GitHub repo.
3. Configure:
   - **Base directory**: `trendora/frontend`
   - **Build command**: (leave empty)
   - **Publish directory**: `trendora/frontend` (or `.` relative to the base directory)
4. Deploy. Note the resulting URL (e.g. `https://trendora.netlify.app`).
5. Back in Render, set the backend's `CLIENT_ORIGIN` env var to this URL and
   redeploy the backend (or trigger a manual restart) — this is what allows
   the deployed frontend to actually call the API (CORS).

---

## 4. Verify the deployed site

- Open the Netlify URL, register a new account, browse products, add to cart,
  check out. If anything fails, open the browser console — CORS errors there
  almost always mean `CLIENT_ORIGIN` (backend) doesn't exactly match the
  frontend's URL, or `PRODUCTION_API_BASE_URL` (frontend) doesn't match the
  backend's URL.
- `GET https://<render-url>/api/health` should always return `{"status":"ok"}`
  — useful for confirming the backend itself is up before debugging the
  frontend.

---

## Updating after the first deploy

Both Render and Netlify redeploy automatically on every push to the connected
branch — just `git push`.
