# Chassets — Personal Budget Tracker

Single-user budget tracking PWA (PHP ₱). Monorepo: `backend/` (Express + Mongoose → Render)
and `frontend/` (Vite + React PWA → Netlify). Full architecture and build phases: [PLAN.md](PLAN.md).

## Local development

```bash
# backend (needs MongoDB running locally or a MONGODB_URI in backend/.env)
cd backend
cp .env.example .env   # fill in MONGODB_URI + JWT_SECRET
npm install
npm run dev            # http://localhost:5000

# frontend
cd frontend
cp .env.example .env   # VITE_API_URL=http://localhost:5000
npm install
npm run dev            # http://localhost:5173
```

First launch shows a **Create your PIN** screen — that's the only "signup" there is.
Default tags (wants/needs/House/travel) and starter categories seed automatically on the
first successful DB connection (or run `npm run seed` in `backend/`).

## Forgot PIN

```bash
cd backend
NEW_PIN=1234 npm run reset-pin   # uses MONGODB_URI from .env — point it at prod to reset prod
```

(PowerShell: `$env:NEW_PIN='1234'; npm run reset-pin`)

## App icons

`frontend/public/` holds the source SVGs and the generated PNG set (192/512/maskable/
apple-touch). After changing the icon design, regenerate with:
`cd frontend && npm i -D playwright-core && node scripts/make-icons.mjs`

## Deploy

- **Backend → Render**: root dir `backend`, build `npm ci`, start `node src/server.js`,
  health check `/api/health`. Set `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGIN` (Netlify URL),
  `NODE_ENV=production`. The in-process scheduler self-pings `/api/health` every 14 min via
  `RENDER_EXTERNAL_URL` so the free instance never spins down (production only).
- **Frontend → Netlify**: `frontend/netlify.toml` handles base/build/publish + SPA redirect.
  Set `VITE_API_URL` to the Render URL.
