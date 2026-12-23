# GreenBasket — Smart Grocery Marketplace & Delivery

GreenBasket is a full-stack grocery marketplace built with **Next.js (App Router)** and
**Express + MongoDB**. It has a customer storefront and dashboard, a store manager
dashboard and a platform admin dashboard, with **SSLCommerz hosted checkout** and
**Cash on Delivery** payments.

Backend repository: [green-basket-server](https://github.com/theopsupcorp1009/green-basket-server)

## Features

- **Storefront** — home page with hero carousel, category browsing, how-it-works,
  why-choose-us, shop marketplace with search/filter/sort, product details, wishlist
  and cart (persisted in `localStorage`).
- **Customer dashboard** — overview with live stats, cart, wishlist, checkout, order
  history, cancel pending orders and profile management (including profile image
  upload through the backend imgbb integration).
- **Checkout** — delivery details, coupon validation (`/api/coupons/validate`),
  delivery fee rules, order summary, **SSLCommerz** hosted payment or **Cash on
  Delivery**.
- **Payment result page** — reads the saved order and shows the final outcome
  (success / failed / cancelled / pending), order and payment status badges,
  transaction id, gateway transaction id, card type, paid time, gateway message and
  items. The cart is cleared only after a successful payment; failed/cancelled
  payments keep the cart so the shopper can retry.
- **Store manager dashboard** — overview stats, products, add/edit product, store
  settings and orders with the status flow: Pending → Confirmed → Processing → Ready
  for Delivery → Out for Delivery → Delivered (or Cancelled).
- **Admin dashboard** — platform overview with revenue chart, users, managers, stores,
  products, orders, coupons, transactions and admin profile.
- **Auth** — email/password + Google OAuth via Better Auth, forgot/reset password
  flow, role-based dashboard routing (customer / manager / admin).
- **JWT session verification & route protection** - every protected frontend to
  backend call carries a short-lived signed JWT (`Authorization: Bearer ...`) minted
  from the Better Auth session; the Express API verifies the token, the live session,
  the user's active status and the real database role on every request. `src/proxy.js`
  protects private routes: guests are redirected straight to `/sign-in?redirect=...`
  and returned to the exact page (including query string) after login; signed-in users
  are kept inside the dashboard that matches their role.
- **AI Grocery Assistant** — a Gemini-powered chat available from the navbar
  (**Ask Assistant** → `/assistant`) and from a fixed **Ask GreenBasket** button
  with a floating chat panel that appears on every page. The assistant uses the
  live product catalog to answer questions about weekly grocery lists, meal
  prep, unit conversions and in-stock alternatives.
- **UI** — emerald + slate theme, rounded cards, `next/image`, `react-toastify`
  toasts, loading skeletons, 404/error pages and responsive layouts.

## Tech stack

- Next.js 16 (App Router, Turbopack), React 19, Tailwind CSS 4
- Better Auth with the MongoDB adapter
- `react-toastify` for notifications
- Express + MongoDB backend (`green-basket-server`)

## Getting started

1. Start the backend first (see `green-basket-server/README.md`):

   ```bash
   cd green-basket-server
   npm install
   cp .env.example .env   # fill in the values
   node index.js          # http://localhost:5000
   ```

2. Start the frontend:

   ```bash
   cd green-basket
   npm install
   cp .env.example .env   # fill in the values
   npm run dev            # http://localhost:3000
   ```

3. Open [http://localhost:3000](http://localhost:3000).

## Environment variables

Copy `.env.example` to `.env` in this repo. Never commit the real `.env`.

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Origin of the Express API, e.g. `http://localhost:5000`. |
| `BETTER_AUTH_URL` | Public origin of this app, e.g. `http://localhost:3000`. |
| `BETTER_AUTH_SECRET` | Long random secret used by Better Auth. |
| `MONGODB_URL` | MongoDB connection string for `greenbasket-database` (Better Auth users, sessions and accounts). |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google OAuth credentials. |
| `JWT_SECRET` | Shared secret used by `/api/auth/token` to sign short-lived HS256 session JWTs. Must match `JWT_SECRET` in `green-basket-server/.env`. |
| `GEMINI_API_KEY` | Server-side key for the Gemini API, used by `POST /api/assistant` (the AI Grocery Assistant). Never expose it with a `NEXT_PUBLIC_` prefix. |
| `GEMINI_AI_MODEL` | Optional model override for the assistant. Leave empty to use the default `gemini-helium`. |

### SSLCommerz configuration

SSLCommerz is processed by the backend, so its credentials belong in
**`green-basket-server/.env`**:

```env
SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASS=your_store_password
SSLCOMMERZ_STORE_IS_LIVE=false
```

- `SSLCOMMERZ_STORE_IS_LIVE=false` → sandbox (`https://sandbox.sslcommerz.com`)
- `SSLCOMMERZ_STORE_IS_LIVE=true` → live (`https://securepay.sslcommerz.com`)

The frontend never receives the store password. The checkout page calls
`GET /api/payments/config` to show a **Test Mode (Sandbox)** or **Live** badge and
disables SSLCommerz if the backend is not configured. See the backend README for the
full payment flow, security checks and IPN setup.

## Session verification (JWT), roles and route protection

GreenBasket uses **Better Auth for the browser session** (httpOnly cookie) and a
**short-lived signed JWT for every frontend to Express API call**:

1. `src/proxy.js` (Next.js 16 Proxy, formerly middleware) runs before `/dashboard/*`,
   `/shop/:id`, `/sign-in` and `/sign-up`. It reads the real Better Auth session with
   `auth.api.getSession()` and treats deactivated accounts as signed out.
   - Guests visiting a private page are redirected **directly** to
     `/sign-in?redirect=<encoded pathname + query string>`.
   - After login the user is sent back to that exact page and query string when it is
     allowed for their role; a dashboard page that belongs to another role (or a
     missing/invalid `redirect`) falls back to the user's own role dashboard.
   - Signed-in users visiting `/sign-in` or `/sign-up` are redirected to the
     `redirect` page (if allowed for their role) or to their role dashboard.
   - `/dashboard` goes to `/dashboard/admin`, `/dashboard/manager` or
     `/dashboard/customer` depending on the role, and each role is kept inside its
     own `/dashboard/<role>/*` area.
2. `GET /api/auth/token` (`src/app/api/auth/token/route.js`) verifies the Better Auth
   session server-side and signs a 15-minute HS256 JWT with `sub` (user id), `sid`
   (Better Auth session id), `role`, `email`, `name`, issuer `green-basket` and
   audience `green-basket-api`, using the shared `JWT_SECRET`. Inactive accounts get
   `403`; guests get `401`.
3. `src/lib/api.js` (`apiFetch`, `apiFetchOptionalAuth`, `getJwtToken`,
   `clearJwtToken`, `redirectToSignIn`) fetches the token (cached in memory until
   shortly before expiry), attaches `Authorization: Bearer <token>` and retries once
   with a fresh token after a `401`. If the session is gone it clears the token and
   replaces the page with `/sign-in?redirect=<current dashboard path + query>`.
   `clearJwtToken()` runs on sign-in and sign-out so tokens are never reused across
   sessions.
4. `src/lib/redirect.js` holds the shared `normalizeRole`, `getRoleHome`,
   `sanitizeRedirectPath`, `getDashboardRole` and `resolvePostLoginDestination`
   helpers used by both `proxy.js` and the sign-in page.
5. Every protected fetch/action in the customer, manager and admin dashboards uses
   `apiFetch`; browser code no longer sends `userId`, `managerId` or `adminId`. The
   Express API derives identity from the verified JWT (`Authorization: Bearer ...`),
   checks the token signature/issuer/audience/expiry, the matching Better Auth
   session row (exists, not expired, belongs to the same user), the active user
   account and that the signed `role` claim still equals the role stored in MongoDB.
   Missing/invalid/expired tokens return `401`; wrong roles return `403`.

Auth-related files: `src/proxy.js`, `src/lib/redirect.js`, `src/lib/api.js`,
`src/app/api/auth/token/route.js`, `src/app/sign-in/page.jsx`,
`src/app/dashboard/layout.jsx` (client-side guard kept as defense in depth).

## AI Grocery Assistant (Gemini)

The assistant is built on the Gemini **Interactions API** through
`@google/genai` (`ai.interactions.create`). The API key stays on the server: the
browser only talks to the Next.js route handler.

- **UI entry points**
  - **Ask Assistant** in the navbar (desktop and mobile menus) opens the full-page
    chat at `/assistant`.
  - **Ask GreenBasket** is a fixed pill button (bottom-right) rendered by
    `src/components/assistant/AskGreenBasket.jsx` in the root layout, so it is
    present on every page. It opens the emerald chat panel above the button
    (close with the X button, `Esc`, or by clicking the launcher again). The
    floating panel is hidden on `/assistant`, where the full-page chat is shown.
  - Both surfaces share `src/components/assistant/AssistantChat.jsx`: greeting
    bubble, quick prompts (`Weekly List`, `Meal Prep`, `Units`, `Alternatives`),
    typing indicator, input `Ask about groceries, meals...`, send button, inline
    error message with **Try again**, and **New chat** on the full page.
- **API route** — `POST /api/assistant` (`src/app/api/assistant/route.js`)
  1. Validates `{ messages: [{ role: "user" | "assistant", content }] }` (last
     message must be from the user, at most 2,000 characters per message, and the
     most recent 16 turns / 12,000 characters are forwarded).
  2. Reads the live catalog from `GET ${NEXT_PUBLIC_API_URL}/products` (the same
     public storefront endpoint, which already hides deactivated stores) and puts
     it in the system instruction. If the catalog is unreachable, the assistant
     still answers general questions but is told not to invent products or prices.
  3. Rebuilds the recent turns as `user_input` / `model_output` steps and calls
     `ai.interactions.create({ model, store: false, system_instruction, input, generation_config })`
     with `model = GEMINI_AI_MODEL || "gemini-helium"`. `store: false` means no
     conversation is stored by the Gemini service; the chat history lives only in
     the browser tab.
  4. Returns `{ reply }` (plain text). The route retries once after a transient
     client/network error and enforces a 60-second timeout.
- **Errors** — missing `GEMINI_API_KEY` returns `503` ("not configured yet"),
  invalid input returns `400`, too many requests returns `429` (best-effort
  in-memory limit of 20 messages per minute per client, and an exhausted Gemini
  quota returns `429` with a "usage limit reached" message), upstream failures
  return `502` and timeouts return `504`. The UI shows the returned message with
  a **Try again** button; the key is never sent to the browser or logged.
- **Configuration** — add `GEMINI_API_KEY=...` (and optionally
  `GEMINI_AI_MODEL=...`) to `green-basket/.env`, then restart `npm run dev`.
  No backend change is needed because the catalog endpoint is already public.

Assistant-related files: `src/app/api/assistant/route.js`, `src/lib/assistant.js`,
`src/components/assistant/AssistantChat.jsx`,
`src/components/assistant/AskGreenBasket.jsx`,
`src/components/assistant/AssistantPage.jsx`, `src/app/assistant/page.js`.

## Payment flow at a glance

1. Shopper fills delivery details on `/dashboard/customer/checkout` and picks
   **SSLCommerz** (or **Cash on Delivery**).
2. The page calls `POST /api/payments/initiate` with the verified customer JWT (the
   backend takes the customer identity from the token, never from the request body).
   For SSLCommerz the backend opens a
   hosted session, saves the order as `Pending` / `Unpaid` / `paymentOutcome: pending`
   and returns the hosted `redirectUrl`; the browser is sent to SSLCommerz.
3. After payment, SSLCommerz POSTs the browser to `/api/payments/success`, `/fail` or
   `/cancel` on the backend. The backend validates successful payments with the
   SSLCommerz validator API (transaction id, amount, currency), cross-checks fail /
   cancel callbacks with the gateway's transaction-query API, updates the order and
   transaction, counts the coupon once on first validated success, and redirects to
   `/dashboard/customer/checkout/result`. A validated payment always wins over an
   earlier unverified fail/cancel, and a paid order is never downgraded.
4. The result page loads the saved order (never the URL `status`) and shows **Payment
   Successful!**, **Payment Failed**, **Payment Cancelled** or **Payment Pending**.
   While an online order is pending it automatically polls
   `POST /api/payments/reconcile` (which only marks the order paid after real gateway
   validation) and the **Refresh Status** button checks immediately, so the page
   updates to the final outcome in real time. The cart is cleared only on success.

The sign-in page is a plain email/password + Google sign-in form; no demo accounts
are listed in the UI.

### Sandbox test payment

With `SSLCOMMERZ_STORE_IS_LIVE=false`, use the SSLCommerz sandbox test card:

- Card number: `4111 1111 1111 1111`
- Expiry: any future date (for example `12/30`), CVC: `111`
- OTP page: enter `123456`, then choose **Success** or **Failed**

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js dev server on port 3000. |
| `npm run build` | Create a production build. |
| `npm run start` | Serve the production build. |
| `npm run lint` | Run ESLint. |

## Project structure

```
src/
├── app/
│   ├── page.jsx                 # Home page
│   │   ├── shop/                    # Marketplace + product details
│   ├── assistant/               # Full-page AI chat (/assistant)
│   ├── sign-in, sign-up, forgot-password, reset-password
│   ├── api/auth/[...all]/       # Better Auth route handler
│   ├── api/auth/token/          # Short-lived JWT minting for the Express API
│   ├── api/assistant/           # Server-side Gemini chat route
│   └── dashboard/
│       ├── customer/            # Overview, cart, wishlist, checkout + result, orders, profile
│       ├── manager/             # Overview, my store, add/edit product, orders, profile
│       └── admin/               # Overview, users, managers, stores, products, orders, coupons, transactions, profile
├── components/
│   ├── assistant/               # Chat panel, floating Ask GreenBasket widget, /assistant page
│   ├── common/                  # Header, footer, shared UI
│   ├── home/                    # Home page sections
│   ├── shop/                    # Product cards and filters
│   └── dashboard/               # Dashboard shell, badges, tables, states, icons
├── context/                     # Cart and wishlist providers
└── lib/                         # Auth client/server, JWT API client, redirect helpers, formatting, validation
```
