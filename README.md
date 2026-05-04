# SkinMart — Production Deployment Guide

## Stack
- **Frontend** → Vercel (Vite + React)
- **Backend** → Render (Node.js + Express)
- **Database** → Railway (MySQL)
- **Chatbot** → Render (Python/FastAPI, optional)

---

## 1. Database — Railway

1. Create a new project on [railway.app](https://railway.app)
2. Add a **MySQL** service
3. Go to the MySQL service → **Connect** tab → copy:
   - `MYSQL_HOST` → your `DB_HOST`
   - `MYSQL_PORT` → your `DB_PORT`
   - `MYSQL_USER` → your `DB_USER`
   - `MYSQL_PASSWORD` → your `DB_PASSWORD`
   - `MYSQL_DATABASE` → your `DB_NAME`
4. Run the schema and seed files in Railway's query console:
   - `backend/database/schema.sql`
   - `backend/database/seed.sql`

---

## 2. Backend — Render

1. Create a new **Web Service** on [render.com](https://render.com)
2. Connect your GitHub repo, set root directory to `backend`
3. **Build Command:** `npm install`
4. **Start Command:** `node server.js`
5. Add **Environment Variables** (Settings → Environment):

| Variable | Value |
|---|---|
| `DB_HOST` | From Railway |
| `DB_PORT` | From Railway |
| `DB_USER` | From Railway |
| `DB_PASSWORD` | From Railway |
| `DB_NAME` | From Railway |
| `JWT_SECRET` | Run: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `FRONTEND_URL` | Your Vercel URL (e.g. `https://skinmart.vercel.app`) |
| `RAZORPAY_KEY_ID` | Your Razorpay key (if using payments) |
| `RAZORPAY_KEY_SECRET` | Your Razorpay secret (if using payments) |

6. Deploy and confirm logs show:
   - `✅ MySQL Database connected successfully.`
   - `🚀 Server running on port 10000`

---

## 3. Frontend — Vercel

1. Import your repo on [vercel.com](https://vercel.com)
2. Set **Root Directory** to `frontend`
3. **Build Command:** `npm run build`
4. **Output Directory:** `dist`
5. Add **Environment Variables** (Settings → Environment Variables):

| Variable | Value |
|---|---|
| `VITE_API_URL` | Your Render backend URL, e.g. `https://skinmart-backend.onrender.com` (**no trailing slash, no /api**) |
| `VITE_CHATBOT_URL` | Your chatbot URL (optional) |

6. Redeploy after adding env vars — Vite bakes them in at build time.

---

## 4. Verify

- Visit your Vercel URL — home page should load products
- Navigate to `/collection` — products should appear
- Login at `/login` — auth should work
- Refresh any deep page (e.g. `/orders/1`) — should not 404 (fixed by `vercel.json`)

---

## Local Development

```bash
# Terminal 1 — Backend
cd backend
cp .env.example .env   # fill in your Railway DB creds
npm install
node server.js

# Terminal 2 — Frontend
cd frontend
cp .env.example .env   # leave VITE_API_URL empty for dev (Vite proxy handles it)
npm install
npm run dev
```

The Vite dev server proxies `/api/*` to `localhost:5000` automatically — no env var needed in development.

---

## What Was Fixed

| # | File | Fix |
|---|---|---|
| 1 | `frontend/src/admin/api/apiService.js` | Removed `/api` from `baseURL` — was causing `/api/api/...` double-prefix |
| 2 | `frontend/src/api/client.js` | Unified base URL, added production error logging |
| 3 | `frontend/src/pages/OrderDetails.jsx` | Removed duplicate `getApiBaseUrl()`, now uses shared `getBaseUrl()` |
| 4 | `frontend/src/components/ChatWidget.jsx` | Replaced hardcoded `http://localhost:8000` with `VITE_CHATBOT_URL` |
| 5 | `frontend/vercel.json` | Created SPA rewrite rule — fixes 404 on page refresh |
| 6 | `backend/modules/products/routes/products.routes.js` | Moved `PUT /questions/:questionId/answer` before `PUT /:id` — was being shadowed |
| 7 | `backend/config/db.js` | Added `parseInt()` for port, logs full error, calls `process.exit(1)` |
| 8 | `backend/shared/auth.middleware.js` | Removed insecure `\|\| 'your_secret_key'` fallback, crashes if JWT_SECRET missing |
| 9 | `backend/server.js` | CORS now uses `process.env.FRONTEND_URL` instead of wildcard `*` |
| 10 | `frontend/package.json` | Moved `axios` to `dependencies`; removed `cloudinary`, `multer`, `multer-storage-cloudinary` |
| 11 | `backend/render.yaml` | Created deployment manifest |
| 12 | `backend/.env.example` | Created |
| 13 | `frontend/.env.example` | Created |
