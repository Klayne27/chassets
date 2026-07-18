# Chassets — Personal Budget Tracker (PWA) — Implementation Plan

> App name: **Chassets** (renamed from the placeholder "Ipon" on 2026-07-17; lives in
> `frontend/src/lib/constants.js`, the PWA manifest, `index.html`, and `sw.js`).

## Context

Greenfield build. A single-user budget tracking PWA for one real person in the Philippines
(PHP ₱), used daily on laptop + phone. Monorepo: `backend/` (Express/Mongoose → Render) and
`frontend/` (Vite/React → Netlify). Neobrutalist-pastel design system already tokenized
(`tailwind.config.js` + global `index.css` supplied) — all UI builds on those tokens and
prebuilt classes (`.card-base`, `.btn-*`, `.seg`, `.bottom-nav-cutout`, `.overlay-open`,
`.input-field`, `.skeleton`), never ad-hoc styling.

## Tech Stack

- **Backend**: Node, Express, MongoDB (Atlas), Mongoose, jsonwebtoken + bcrypt (PIN auth),
  node-cron (scheduler), web-push (VAPID push), Cloudinary + multer (receipt uploads),
  dayjs (+ utc/timezone plugins — Manila-day math)
- **Frontend**: React + Vite (JavaScript/JSX), vite-plugin-pwa (injectManifest),
  react-router-dom, TanStack Query (server state), Zustand + immer (client state),
  Axios, Tailwind CSS v3, Framer Motion, react-hot-toast, react-tooltip, Recharts,
  Lucide icons, @fontsource (self-hosted Space Grotesk / Quicksand / Caveat), dayjs
- **Deploy**: backend → Render (with in-process self-ping keep-alive), frontend → Netlify

## Decisions (confirmed / deliberate)

- **Tags**: DB collection, seeded with `wants / needs / House / travel`, editable later
- **PIN lock**: prompt on every cold launch + auto re-lock after 15 min inactivity/background
- **Budgets**: calendar-month cycle (no rollover in v1)
- **Extras in scope**: budget threshold push (80%/100%), bill reminder push 2 days before
  due, per-account low-balance warning, end-of-month summary on dashboard
- **Language**: JavaScript/JSX (Tailwind config's content glob is `{js,jsx}`); Tailwind v3
- **Chart aggregation**: server-side `/api/stats/*` endpoints (Mongo aggregation pipelines)
- **Money**: stored as integer centavos everywhere — no floats
- **Timezone**: all "day"/"month" logic pinned to `Asia/Manila` (Render runs UTC)
- **Auth transport**: JWT Bearer token in localStorage (frontend/backend on different
  domains; cross-site cookies are fragile on iOS Safari PWAs; personal-app threat model)
- **Flagged addition**: account-to-account **transfers** as a third transaction type
- **Forgot PIN**: manual backend script (`npm run reset-pin`, reads `NEW_PIN` env)

---

## 1. Repo layout

```
Chassets/
├── PLAN.md
├── README.md                 # setup, seeding, PIN reset, deploy steps
├── backend/                  # Express + Mongoose, deploys to Render
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js         # entry: connect DB, start HTTP, start scheduler
│       ├── app.js            # express app: middleware, routes, error handler
│       ├── config/           # env loading/validation, cloudinary, webpush setup
│       ├── models/           # User, Account, Category, Tag, Transaction,
│       │                     #   Budget, RecurringCharge, Loan
│       ├── routes/           # one router per resource + auth, stats, push, health
│       ├── controllers/      # thin — validate, call service, respond
│       ├── services/         # transactionService (balance math),
│       │                     #   recurringService (due-posting), alertService (push),
│       │                     #   statsService (aggregation pipelines)
│       ├── middleware/       # auth (JWT), lazyDueCheck, errorHandler, validate
│       ├── jobs/             # scheduler.js (node-cron: self-ping + due-charge tick)
│       ├── utils/            # dates.js (Manila-day helpers), money.js
│       └── scripts/          # seed.js (tags/categories/first-run), reset-pin.js
└── frontend/                 # Vite + React PWA, deploys to Netlify
    ├── package.json
    ├── vite.config.js        # vite-plugin-pwa (injectManifest strategy)
    ├── netlify.toml          # SPA redirect
    ├── tailwind.config.js    # the supplied config, verbatim
    ├── index.html
    ├── public/               # icons, favicons
    └── src/
        ├── main.jsx
        ├── App.jsx           # providers: QueryClient, Router, Toaster, LockGate
        ├── sw.js             # custom service worker (precache + push handlers)
        ├── styles/index.css  # supplied global CSS + [data-theme] blocks
        ├── api/              # axios instance + per-resource endpoint fns
        ├── stores/           # lockStore, themeStore, filterStore, uiStore (Zustand)
        ├── hooks/            # useIsDesktop, useInactivityLock, queries/ (TanStack)
        ├── lib/              # currency.js (₱ formatting), dates.js, constants.js
        ├── components/
        │   ├── layout/       # AppShell, Sidebar, BottomNav (notch + FAB), TopBar
        │   ├── ui/           # ResponsiveFormShell, ConfirmDialog, AmountInput,
        │   │                 #   Money, DateRangeFilter, CategoryPicker, TagPicker,
        │   │                 #   EmptyState, SkeletonList
        │   └── charts/       # themed Recharts wrappers
        └── features/         # auth/ dashboard/ transactions/ accounts/ budgets/
                              #   categories/ tags/ recurring/ loans/ calendar/ profile/
```

---

## 2. MongoDB schema design

Single user → **no `userId` foreign keys anywhere**. One `users` document is a
settings/credentials singleton.

### `users` (singleton)
```js
{
  name: String,
  pinHash: String,              // bcrypt
  failedAttempts: Number,       // lockout state
  lockedUntil: Date | null,
  notificationPrefs: {
    budgetAlerts: Boolean,      // default true
    billReminders: Boolean,
    lowBalance: Boolean,
    autoPostReceipts: Boolean,  // push when a recurring charge auto-posts
  },
  pushSubscriptions: [{ endpoint, keys: {p256dh, auth}, userAgent, createdAt }],
}
```

### `accounts`
```js
{
  name: String,
  type: 'cash' | 'debit' | 'credit',
  balance: Number,              // integer centavos; for credit = amount OWED
  creditLimit: Number | null,   // credit only; available = creditLimit - balance
  lowBalanceThreshold: Number | null,  // centavos; null = off
  lowBalanceNotifiedAt: Date | null,   // debounce: one push per crossing
  icon: String, color: String,  // lucide name + palette token key
  isArchived: Boolean, sortOrder: Number,
}
```

### `categories`
```js
{ name, icon, color, kind: 'expense'|'income', isArchived, sortOrder }
// index: { name: 1 } unique (case-insensitive collation)
```

### `tags`
```js
{ name, isArchived }   // seeded: wants, needs, House, travel
```

### `transactions`
```js
{
  type: 'expense' | 'income' | 'transfer',
  amount: Number,                    // centavos, always positive
  accountId: ObjectId,               // source account
  toAccountId: ObjectId | null,      // transfer only
  categoryId: ObjectId | null,       // null for transfers
  tagIds: [ObjectId],
  date: Date,                        // stored UTC, interpreted in Asia/Manila
  note: String,
  receipt: { url, publicId } | null, // Cloudinary
  recurringChargeId: ObjectId | null // set when auto-posted
}
// indexes: {date:-1}, {categoryId:1,date:-1}, {accountId:1,date:-1},
//          {recurringChargeId:1,date:-1}
```

### `budgets`
One doc per category; the amount applies to every calendar month (no per-month docs, no
rollover in v1 — noted as future work).
```js
{ categoryId: ObjectId (unique), amount: Number,        // centavos/month
  notified80At: Date|null, notified100At: Date|null }   // reset when month changes
```

### `recurringcharges`
```js
{
  name, amount, type: 'expense'|'income',
  accountId, categoryId, tagIds,
  frequency: 'weekly'|'monthly'|'yearly',
  dayOfMonth: Number|null, weekday: Number|null, month: Number|null,
  nextDueDate: Date,             // the single source of truth for scheduling
  lastPostedAt: Date|null,
  reminderDaysBefore: Number,    // default 2
  remindedForDueDate: Date|null, // idempotency for the reminder push
  isActive: Boolean, endDate: Date|null, note: String,
}
// index: { isActive: 1, nextDueDate: 1 }
```

### `loans`
```js
{
  personName: String,
  direction: 'lent' | 'borrowed',
  principal: Number,             // centavos
  repayments: [{ amount, date, note, transactionId: ObjectId|null }],
  status: 'open' | 'settled',    // derived, stored for querying
  date: Date, dueDate: Date|null, note: String,
  accountId: ObjectId|null,      // if set, creating loan/repayment also creates a
                                 // linked transaction so account balances stay true
}
```

### Balance integrity
`transactionService` is the only writer of `account.balance`: atomic `$inc` on create,
reverse-then-apply on edit, reverse on delete (transfers touch both accounts). Add
`POST /api/accounts/:id/recalculate` that recomputes a balance from full transaction
history — drift-repair valve.

---

## 3. Express API structure

Base path `/api`. JSON errors `{ error: { message, code } }` via one error middleware.
`requireAuth` (JWT) on everything **except** `/api/health` and `/api/auth/*`
unlock/status/setup. `lazyDueCheck` middleware on authenticated requests.

```
GET    /api/health                     ok + uptime + mongoose.readyState (no writes)

GET    /api/auth/status                { initialized } — drives first-run PIN setup
POST   /api/auth/setup                 create singleton user + PIN (only if !initialized)
POST   /api/auth/unlock                { pin } → { token } | 401 | 429 {retryAfterMs}
POST   /api/auth/change-pin            { currentPin, newPin }

CRUD   /api/accounts                   GET, POST, PATCH /:id, DELETE /:id (archive)
POST   /api/accounts/:id/recalculate

CRUD   /api/transactions               GET list w/ ?from&to&categoryId&tagId&accountId
                                       &type&q&page&limit (sort date desc), POST,
                                       PATCH /:id, DELETE /:id
POST   /api/uploads/receipt            multipart → Cloudinary (multer memory storage),
                                       returns { url, publicId }

CRUD   /api/categories                 (+ delete blocked/reassign if txns exist)
CRUD   /api/tags

GET    /api/budgets?month=2026-07      budgets joined with spent-so-far for that month
PUT    /api/budgets/:categoryId        upsert amount; DELETE to remove

CRUD   /api/recurring
POST   /api/recurring/:id/post-now     manual trigger

CRUD   /api/loans
POST   /api/loans/:id/repayments       add repayment (optionally creates transaction)

GET    /api/stats/summary?from&to              { income, expense, net }
GET    /api/stats/by-category?from&to&type     [{ categoryId, name, color, total }]
GET    /api/stats/by-tag?from&to               same shape per tag
GET    /api/stats/budget-vs-actual?month       [{ category, budget, actual }]
GET    /api/stats/balance-history?from&to&accountId?   [{ date, balance }] (running)
GET    /api/stats/income-vs-expense?months=6   [{ month, income, expense }]
GET    /api/stats/calendar?month               [{ day, expense, income, count }]
GET    /api/stats/monthly-summary?month        totals, top categories, vs prev month

GET    /api/push/public-key
POST   /api/push/subscribe             upsert subscription by endpoint
DELETE /api/push/subscribe             body: { endpoint }
```

### Scheduler + self-ping (Render keep-alive)
`src/jobs/scheduler.js`, started from `server.js` **only when
`NODE_ENV === 'production'`**:

- **node-cron `*/14 * * * *`** → `fetch(`${SELF_URL}/api/health`)`. `SELF_URL` =
  `process.env.RENDER_EXTERNAL_URL || process.env.SELF_URL`; if neither is set, log a
  warning and skip (local dev never pings).
- **node-cron `*/15 * * * *`** (staggered minute offset) → `runDueTasks()`:
  1. **Auto-post due charges**: for each active charge with
     `nextDueDate <= endOfToday (Manila)`, atomically claim it with
     `findOneAndUpdate({_id, nextDueDate: {$lte: cutoff}}, {$set: {nextDueDate: advance(...)}})`
     — the atomic advance is the idempotency lock, so the cron tick and the lazy fallback
     can never double-post. Then create the transaction via `transactionService` (balance
     `$inc` included), set `lastPostedAt`, fire web-push ("₱1,200 posted for Netflix").
     Catch-up: if the service slept past a due date, loop until `nextDueDate` is in the
     future, posting each missed occurrence on its original date.
  2. **Bill reminders**: charges where `nextDueDate - reminderDaysBefore <= today` and
     `remindedForDueDate != nextDueDate` → push, stamp `remindedForDueDate`.
- **Lazy fallback**: `lazyDueCheck` middleware — on any authenticated request, if the last
  `runDueTasks()` finished > 10 min ago, fire it non-blocking (`setImmediate`, guarded by
  an in-process `isRunning` flag + timestamp). Runs in dev too, so local testing works
  without cron.

**Budget-threshold + low-balance alerts are event-driven, not cron**: after every expense
write, `alertService` checks (a) the category's month-to-date total vs budget — push at
≥80% and ≥100%, using `notified80At/notified100At` stamped with the current month so each
fires once per month; (b) the account's new balance vs `lowBalanceThreshold` — push once
per crossing (reset `lowBalanceNotifiedAt` when balance rises back above).

---

## 4. React app structure & routing

Routes (react-router-dom, all lazy-loaded except Dashboard):

| Path | Page |
|---|---|
| `/` | Dashboard |
| `/transactions` | Transactions list + filters |
| `/calendar` | Month calendar + day drill-down |
| `/budgets` | Budgets manage + progress |
| `/accounts` | Accounts list/manage |
| `/recurring` | Recurring charges |
| `/loans` | Loans/lent |
| `/profile` | Profile, theme, notifications, PIN change, categories & tags mgmt |

**Navigation**: Desktop (`lg:` ≥1024px) — persistent left `Sidebar` with all 8 routes.
Mobile — `BottomNav` using `.bottom-nav-cutout`, 4 tabs (Home, Transactions, Calendar,
Profile) + a center **FAB in the notch** = "Add transaction" (opens the bottom sheet from
anywhere). Budgets/Accounts/Recurring/Loans reached from Dashboard cards and Profile links
on mobile.

**`<ResponsiveFormShell>`**: one component wrapping every add/edit flow. `useIsDesktop()`
(matchMedia): mobile → Framer Motion bottom sheet (spring slide-up, drag-to-dismiss,
`.card-base` top-rounded panel); desktop → centered modal. Both render into a portal, add
`.overlay-open` to `<body>` while open (reuses the existing animation-pause pattern), trap
focus, lock scroll. Forms written once as children: TransactionForm, AccountForm,
BudgetForm, RecurringForm, LoanForm, RepaymentForm, CategoryForm.

**Charts**: Recharts wrapped in `components/charts/` with colors read from the
CSS-variable tokens so charts re-theme automatically.

---

## 5. State split — TanStack Query vs Zustand

**TanStack Query (all server state)**: accounts, transactions (keyed by filter object),
categories, tags, budgets, recurring, loans, every `/api/stats/*` response, auth status.
Query keys like `['transactions', {from,to,categoryId,...}]`. Mutations invalidate the
touched resource + `['stats']` + `['accounts']` (balances change). Optimistic update only
for transaction create (the most frequent daily action); everything else is
invalidate-and-refetch. `staleTime` ~30s for lists, ~5min for categories/tags.

**Zustand (client/UI state only)**:
- `lockStore` — `isLocked` (initial `true`, never persisted → guarantees lock on every
  cold launch), `unlock()`, `lock()`. `useInactivityLock` hook listens to
  `visibilitychange` + activity events; >15 min hidden/idle → `lock()`.
- `themeStore` (persist → localStorage) — `theme: 'pink'|'blue'|'lavender'|'mint'`,
  `mode: 'light'|'dark'|'system'`; subscriber writes `data-theme` + `.dark` onto `<html>`.
- `filterStore` (immer) — global date-range preset (`week|month|custom {from,to}`) +
  category/tag/account filters, shared by Dashboard, Transactions, and charts;
  session-persisted so switching pages keeps the active range.
- `uiStore` (immer) — which sheet/modal is open + payload
  (`{ sheet: 'transaction', editId }`), sidebar collapse.

JWT lives in localStorage via a tiny `auth.js` helper (not a store); Axios request
interceptor attaches it, response interceptor on 401 → `lockStore.lock()`.

---

## 6. PIN-lock auth flow (full)

- **Storage**: bcrypt hash in the singleton `users` doc. First run: `/api/auth/status` →
  `initialized: false` → LockScreen shows "Create your PIN" (enter twice) →
  `POST /api/auth/setup`.
- **Unlock**: 4–6 digit PIN pad (`.card-base` + big `.btn-secondary` digits, existing
  `animate-shake` on wrong PIN). `POST /api/auth/unlock` → bcrypt compare → **JWT, 12h
  expiry**, HS256 with `JWT_SECRET`. Token → localStorage.
- **Lockout/backoff** (server-side, survives refresh): 5 consecutive failures →
  `lockedUntil = now + 30s`, doubling on further failures (30s → 1m → 2m → 5m, cap 15m).
  429 + `retryAfterMs`; LockScreen shows countdown. Success resets `failedAttempts`.
- **Re-lock**: client `lockStore` starts locked on every launch (PWA standalone included).
  15-min inactivity/background → locked. Locking only hides the UI behind the LockScreen
  overlay (a `LockGate` above the router in `App.jsx`); it does not clear the JWT, so
  re-unlock is a fresh PIN check against `/api/auth/unlock` (new token each time).
- **Expiry**: any 401 → lock + clear token; unlocking issues a new token.
- **PIN change**: Profile page, requires current PIN.
- **Forgot PIN**: `backend/src/scripts/reset-pin.js` run manually (Render shell or locally
  against prod DB) with `NEW_PIN` env var.

---

## 7. Chart data aggregation — server-side

All chart/dashboard numbers come from the `/api/stats/*` endpoints built on Mongo
aggregation pipelines in `statsService`.

Why server-side over client-side aggregation of cached transactions: (a) correctness over
arbitrary date ranges without needing every transaction in the cache — client-side silently
lies once the list query is paginated or filtered; (b) balance-over-time needs running
balances seeded from *all history before the range start*, trivial in a pipeline, awkward
client-side; (c) payloads stay tiny on a phone; (d) offline reads are already handled by
the SW caching GET responses, so client-side aggregation buys nothing there. TanStack Query
caches each stats response under `['stats', name, params]`; any transaction mutation
invalidates `['stats']`.

All `$match` stages bucket dates using Manila-day boundaries from `utils/dates.js` (never
raw UTC midnight).

---

## 8. PWA / offline / push / theming

- **vite-plugin-pwa, `injectManifest`** with custom `src/sw.js` (needed for push handlers):
  precache the app shell (built JS/CSS, index.html, icons, self-hosted @fontsource fonts);
  `registerType: 'autoUpdate'`.
- **Runtime caching**: GET `/api/**` → `NetworkFirst` (fallback to cache, maxAge 24h,
  networkTimeout ~4s) so recent data is viewable offline / during Render cold-starts;
  mutations are network-only — no offline write queue in v1 (toast explains when offline).
- **Manifest**: `display: standalone`, portrait, theme/background colors from the pastel
  palette, maskable icons.
- **Push flow**: Profile toggle → `Notification.requestPermission()` →
  `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` (key from
  `/api/push/public-key`) → `POST /api/push/subscribe`. Backend `web-push` + VAPID keys.
  `sw.js` handles `push` (show notification) and `notificationclick` (focus/open at a
  relevant route). Expired subscriptions (410 on send) are pruned.
- **Theming**: `index.css` gains `[data-theme='blue'|'lavender'|'mint']` blocks overriding
  `--accent`, `--accent-2`, `--surface` (light mode) — pink stays the `:root` default.
  `.dark` controls dark mode independently, so any theme × light/dark combo works.
  `themeStore` writes both onto `<html>`; an inline script in `index.html` reads
  localStorage before first paint to avoid theme flash.
- **Currency/locale**: `lib/currency.js` —
  `Intl.NumberFormat('en-PH', { style:'currency', currency:'PHP' })` over centavos;
  `AmountInput` handles ₱ entry → centavos.

---

## 9. Deployment (Render + Netlify)

**Backend → Render**: root dir `backend`, build `npm ci`, start `node src/server.js`,
health-check path `/api/health`. Env vars: `MONGODB_URI` (Atlas free tier), `JWT_SECRET`,
`CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET`,
`VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`, `CORS_ORIGIN` (the Netlify
URL), `NODE_ENV=production`. `RENDER_EXTERNAL_URL` is set by Render automatically and
feeds the self-ping (`SELF_URL` as manual override). CORS locked to `CORS_ORIGIN`
(+ localhost in dev).

**Frontend → Netlify**: base `frontend`, build `npm run build`, publish `dist`.
`netlify.toml` with SPA redirect `/* → /index.html 200`. Env: `VITE_API_URL`.

`.env.example` in both folders; root `README.md` documents setup, seeding, PIN reset, and
deploy steps.

---

## 10. Phased build order

1. ✅ **Skeleton + design system** — *COMPLETE (2026-07-17).* Monorepo scaffolded, both
   `package.json`s, Tailwind v3 + supplied config/CSS + self-hosted @fontsource fonts,
   Express app with `/api/health`, Mongo connection (non-fatal retry loop), error handling,
   scheduler with prod-only self-ping + `lazyDueCheck` skeleton; frontend AppShell
   (Sidebar/BottomNav with notch FAB/TopBar, all 8 routes), themeStore + 4 themes ×
   light/dark working, PWA (injectManifest sw.js with API NetworkFirst caching + push
   handlers pre-wired). *Deploying to Render/Netlify still pending — needs the user's
   accounts/env vars (see README).* Note: the supplied Tailwind config referenced an
   `animate-shake` keyframe that was never defined; the `@keyframes shake` was added in
   `index.css`.
2. ✅ **Auth** — *COMPLETE (2026-07-17).* User model, status/setup/unlock (with doubling
   lockout backoff)/change-pin endpoints, JWT middleware, LockScreen + PinPad (first-run
   "Create your PIN" flow, lockout countdown, shake feedback), LockGate, 15-min inactivity
   re-lock, Axios interceptors (attach token / 401→lock), `reset-pin` script.
3. ✅ **Core data** — *COMPLETE (2026-07-17).* Accounts, Categories, Tags: models
   (case-insensitive unique names), CRUD routes, idempotent seeding on boot + `npm run seed`
   (4 tags + 8 starter categories), management UIs (Accounts page; Categories/Tags managers
   on Profile), `ResponsiveFormShell` built with AccountForm/CategoryForm/ChangePinForm as
   consumers, ConfirmDialog, SegControl, AmountInput (₱→centavos), dashboard with real
   account balances, `/api/me` (name + notification prefs). Verified by
   `backend npm run smoke` — 26 end-to-end checks against an in-memory MongoDB (auth
   lifecycle, lockout, seeds, accounts/categories/tags CRUD) all passing; `vite build`
   green.
4. ✅ **Transactions** — *COMPLETE (2026-07-17).* Transaction model + `transactionService`
   as the sole balance writer (expense/income/transfer with credit-card "owed" semantics;
   edits reverse-then-apply; deletes reverse). `startingBalance` anchor added to Account —
   direct balance edits shift the anchor, `POST /api/accounts/:id/recalculate` rebuilds
   from history. Filtered/paginated list API (`from/to/categoryId/tagId/accountId/type/q`),
   Cloudinary receipt upload (`POST /api/uploads/receipt`, multer→upload_stream, replaced/
   deleted images cleaned up best-effort), category-delete guard (409 when referenced),
   tag-delete pulls the tag from transactions. Frontend: `filterStore` + `DateRangeFilter`
   (week/month/custom + type/category/account, shared across pages), TransactionForm in the
   ResponsiveFormShell (type seg, category chips, tag chips, receipt photo, delete-with-
   confirm), global `TransactionSheetHost` wired to the bottom-nav FAB + sidebar "New
   transaction", Transactions page with day-grouped list, optimistic create, and
   load-more pagination. Verified: smoke suite extended to **47 checks** (balance math for
   all types incl. credit + transfers, edit/delete reversal, anchor/recalculate, filters,
   guards) all passing; `vite build` green.
5. ✅ **Budgets + stats + dashboard + charts** — *COMPLETE (2026-07-17).* Budget model
   (one doc per category, `notified*` stamps reserved for phase 7) + routes (`GET /api/budgets`
   joined with month-to-date spend, `PUT`/`DELETE /api/budgets/:categoryId`, expense-only +
   positive-amount guards). Full `statsService` on Mongo aggregation pipelines with all seven
   `/api/stats/*` endpoints (summary, by-category, by-tag, budget-vs-actual, balance-history,
   income-vs-expense, monthly-summary); all date bucketing pinned to `Asia/Manila`.
   `balance-history` seeds its opening balance from `startingBalance` + all pre-range history
   and carries a running total per Manila day (net worth across accounts, or a single
   account's own line with credit "owed" sign), ending exactly at the live balance.
   Frontend: **dataviz skill applied** — validated 8-slot categorical palette (reference
   instance, re-validated against both app surfaces #fffdf8/#2c243f) in `lib/chartColors.js`,
   entity-stable slot assignment by category creation order (never by rank), extras fold into
   a gray "Other", income/expense as the validated blue/rose pair (red/green fails deutan).
   Recharts wrappers (`CategoryDonut` with value-sorted labeled legend, `BalanceLine` area,
   `IncomeExpenseBars`, `TagBars`, shared `ChartTooltip`) reading CSS tokens + a `useIsDark`
   observer so they re-theme; every chart carries labeled legends/values (relief rule for the
   sub-3:1 slots), thin marks, 2px surface gaps. Budgets page (month nav, overall + per-
   category progress with under/near/over states, BudgetForm) and a fully rebuilt Dashboard
   (total balance, account cards, monthly recap with vs-prev deltas, budget snapshot with
   over-budget list, donut + net-worth + income/expense charts, quick links, recent activity).
   Verified: smoke suite extended to **61 checks** (budget upsert/guards/join, all stats
   endpoints incl. the invariant that balance-history ends at live net worth) passing;
   `vite build` green; **charts rendered headless via Edge and visually eyeballed** in both
   light and dark (no collisions/overflow, colors distinct and mode-stable).
6. ✅ **Calendar page** — *COMPLETE (2026-07-17).* `GET /api/stats/calendar?month=` aggregation
   (per-Manila-day `{ day, expense, income, count }`, transfers count toward activity but not
   in/out totals). Frontend `CalendarPage`: 7-column month grid with correct leading-blank
   alignment, month nav (can't go past the current month), today highlighted, per-day
   expense (danger) / income (success) compact-formatted, active-day fills, and a Spent/Earned
   footer. `DayDetailSheet` drill-down (reuses the transactions list bracketed to one Manila
   day, reuses `TransactionRow`, per-day totals, and an "Add" that prefills the date). Added a
   `defaultDate` path through `TransactionSheetHost` → `TransactionForm` so day-scoped adds
   don't trip edit mode. Verified: smoke suite **63 checks** (calendar cell totals + active-day
   count) passing; `vite build` green; **grid rendered headless via Edge and eyeballed** in
   light + dark (correct weekday alignment, today highlight, colored per-day amounts).
7. ✅ **Recurring + scheduler + push** — *COMPLETE (2026-07-17).* RecurringCharge model
   (`nextDueDate` as the single scheduling source of truth). `recurringService.runDueTasks()`
   auto-posts every due occurrence via `transactionService` (so balance math + alerts run for
   free), using an **atomic `findOneAndUpdate` advance of `nextDueDate` as the idempotency
   lock** — the cron tick and the lazy fallback can never double-post — with implicit
   **catch-up** (a charge still due after advancing is re-selected and posted on its own
   original date, so downtime is covered) and end-date deactivation. Reminders fire once per
   due date (`remindedForDueDate` guard) inside the `reminderDaysBefore` window.
   `alertService`: web-push send with 410/404 subscription pruning, plus **event-driven**
   budget-threshold (80%/100%, once each per calendar month via `notified*` stamps) and
   low-balance (once per crossing, re-arms on recovery) checks hooked into every
   `transactionService` create/update. `config/webpush.js` VAPID setup (no-op until keys
   set). Routes: recurring CRUD + `POST /:id/post-now`; `GET /api/push/public-key`,
   `POST`/`DELETE /api/push/subscribe` (endpoint-upsert, no dupes). Scheduler now delegates
   `runDueTasks` to the service (dynamic import so the module loads before Mongo connects).
   Frontend: recurring/push APIs + hooks, `lib/push.js` (VAPID key decode, subscribe/
   unsubscribe, permission flow), RecurringPage (due-status cards, "Post now", active/paused)
   + RecurringForm (type/frequency/category/tags/start-date/reminder), and a Profile
   NotificationsCard (push on/off toggle + the four per-type preference switches).
   Verified: smoke suite **82 checks** (auto-post, no-double-post on re-run, catch-up posting
   exactly 3 missed occurrences, post-now, recurring CRUD, push subscribe/upsert/store-once/
   unsubscribe) passing; a throwaway VAPID-configured run confirmed `sendNotification` fires
   the correct payload (`₱50.00 posted for Netflix`) on auto-post; `vite build` green.
8. ✅ **Loans** — *COMPLETE (2026-07-17).* Loan model (person, lent/borrowed, principal,
   embedded repayments with per-item `transactionId`, stored derived status, optional
   `accountId` link). `loanService`: linking an account creates real transactions through
   `transactionService` (origination = money out for "lent" / in for "borrowed"; repayments
   mirror it) on a system **"Loans" category auto-created on demand** (case-insensitive
   lookup), so balances, stats, and the transactions list all stay true. Overpay guard
   (can't repay past the remainder), principal locked once repayments exist (else a
   principal edit also updates the linked origination tx), manual settle ("forgive the
   rest") / reopen, repayment delete + loan delete reverse every linked transaction
   (best-effort if one was already removed). Routes: loans CRUD +
   `POST /:id/repayments` + `DELETE /:id/repayments/:repaymentId`.
   Frontend: LoansPage (owed-to-you / you-owe summary, Open|Settled seg filter, avatar
   cards with repayment progress + overdue flag), LoanForm (direction, optional account
   link with plain-language labels, due-back date), LoanDetailSheet (remaining + progress,
   repayment history with per-item delete, inline add-repayment, Settle/Reopen, delete) —
   detail state derived from the query cache by id so it always shows fresh data.
   Verified: smoke suite **101 checks** (linked lent/borrowed balance effects, Loans
   category auto-create, partial repay, overpay guard, principal lock, full-repay
   auto-settle, repayment-delete reversal + reopen, unlinked no-op, manual settle, loan
   delete reversing all linked txs) passing; `vite build` green.
9. ✅ **Profile + polish** — *COMPLETE (2026-07-18).* Earlier phases already delivered the
   Profile page's notification prefs (phase 7), PIN change (phase 2), and low-balance
   threshold UI (phase 3); this phase finished the PWA + polish items:
   **VAPID keys generated** into `backend/.env` (subject = owner email — copy the same three
   vars to Render on deploy). **Offline hardening**: the lock screen no longer falls into
   "Create your PIN" when the status request fails — it shows a "Can't reach the server" +
   retry card — and network-level Axios errors now read "You're offline — check your
   connection". **PWA icons**: real PNG set (192/512 transparent, 512 maskable full-bleed,
   180 apple-touch) rasterized from the source SVGs via headless Edge
   (`frontend/scripts/make-icons.mjs`, re-runnable), registered in the manifest +
   `apple-touch-icon` link. **Theme polish**: the `theme-color` meta now follows the active
   theme surface (and dark mode) so browser chrome/titlebar matches. **Motion polish**:
   subtle enter-only page transition per route in AppShell (no exit pass — keeps
   Suspense/scroll simple). Verified: production build precaches 46 entries; **headless-Edge
   offline check** — SW takes control, manifest exposes all four icon entries, airplane-mode
   reload renders the full shell (fonts + tokens intact, screenshot eyeballed) and shows the
   offline card; smoke suite **101 checks** passing (public-key check made env-aware now
   that VAPID is configured locally).

**All nine build phases are complete.** Remaining before daily use: deploy backend → Render
(env vars incl. the VAPID pair, `CORS_ORIGIN=https://chassets.netlify.app` already chosen)
and frontend → Netlify (`VITE_API_URL`), then run the deploy checks in §11 (self-ping keeps
the service warm; install the PWA on her phone; enable notifications from Profile).

## 11. Verification

- **Per-phase**: run backend (nodemon) + frontend (vite) locally against Mongo; exercise
  each flow in the browser (create account → transaction → balance changes → stats
  reflect it).
- **Scheduler**: temporarily shrink cron to `*/1` with a charge due today — verify single
  post (no double from lazy fallback), catch-up after simulated downtime (backdate
  `nextDueDate` 3 days), push received.
- **PIN**: wrong-PIN backoff timing, lock-on-launch in installed PWA, 15-min re-lock,
  401→lock path.
- **PWA**: Lighthouse installability pass; airplane-mode launch shows shell + cached data;
  push received with app closed (Android Chrome).
- **Timezone**: create a transaction at ~7am Manila (≈11pm UTC previous day) and confirm
  it lands on the correct calendar day and month bucket.
- **Deploy**: after phase 1, confirm Render logs show self-pings every 14 min and the
  service stays warm past 15 min of idle.
