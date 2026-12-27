# 🥬 GreenBasket

A smart grocery marketplace and delivery platform built with **Next.js**, **React**, and **Tailwind CSS**. Customers browse local grocery stores, fill a cart, pay with **SSLCommerz** or Cash on Delivery, and track their orders. Store managers run their own stores and can request new categories and store changes, and admins review those requests and oversee the whole platform. A **Gemini-powered AI assistant** helps shoppers plan meals and weekly lists. Everything is backed by a dedicated Express and MongoDB API.

🔗 **Live App:** [green-basket-grocery-market.vercel.app](https://green-basket-grocery-market.vercel.app)
📦 **Client Repository:** [theopsupcorp1009/green-basket-grocery-market](https://github.com/theopsupcorp1009/green-basket-grocery-market)
🖥️ **Live Server API:** [green-basket-server-drab.vercel.app](https://green-basket-server-drab.vercel.app/)
📦 **Server Repository:** [theopsupcorp1009/green-basket-server](https://github.com/theopsupcorp1009/green-basket-server)

---

## ✨ Features

### Storefront
- **Home page** with a three-slide hero carousel, a category strip loaded from the approved categories, featured products, special offers on discounted items, featured stores, a "How It Works" guide, and a "Why Choose GreenBasket" section, all with Motion animations
- **Shop page** with search (product, store, or category), a category filter built from the approved categories, in-stock filter, sorting (discount, price low to high, price high to low), and **pagination** (8 products per page)
- **Product details** page (sign-in required) showing image, category, description, unit, regular and discounted price, stock, and store info
- **Cart** with a live count in the navbar, quantity controls, remove buttons, and a summary, saved to the customer's account so it follows them across devices
- **Wishlist** saved to the account as well, with a quick move to the cart
- Empty states for no products, empty cart, no orders, no search results, and no transactions

### Customer
- **Dashboard overview** with total, pending, completed, and cancelled orders plus recent orders
- **Checkout** with a delivery address form, coupon validation, delivery fee rules, and an order summary
- **Payment** through SSLCommerz hosted checkout or Cash on Delivery
- **Stock reservation**: stock is reserved when an order is placed and restored automatically if the order is cancelled or the payment fails
- **Payment result page** that shows the verified outcome (success, failed, cancelled, or pending) and refreshes pending payments automatically
- **My Orders** with order number, store, date, total, payment status, order status, and order cancellation
- Profile management with photo upload

### Store Manager
- **Dashboard overview** with total, available, low stock, and out of stock products, orders, and total sales, with charts
- **Store switcher** for managers who run more than one store, so every page shows data for the selected store
- **My Store** list with edit and delete for the manager's own products only
- **Store requests**: ask an admin to add a new store, update a store, or delete a store, and follow the request status
- **Categories** page to browse approved categories and request a new one
- **Add Product** with image upload, an approved category, unit, price, discount price, and stock
- **Manage Orders** to move orders through Pending, Confirmed, Processing, Ready for Delivery, Out for Delivery, and Delivered, or cancel them, with a confirmation step for final actions
- Profile management

### Admin
- **Dashboard overview** with customers, managers, stores, products, orders, pending and delivered orders, and revenue from successful payments, plus a monthly revenue chart
- **Manage Managers** and **Manage Users** with activate and deactivate
- **Manage Requests** to review manager store requests (add, update, or delete a store) by moving them from Pending to Reviewing and then accepting or rejecting them with a reason
- **Manage Categories** to approve or reject categories requested by managers, so only approved ones appear on the storefront
- **Manage Stores**, **Products**, **Orders**, and **Coupons**
- **Transactions** with transaction ID, order number, customer, amount, and payment status, filterable by status
- Admin profile

### Notifications
- **Notification bell** in the dashboard header: admins are alerted when a manager sends a store request, and managers are told when their request is under review, accepted, or rejected
- Mark a single notification or all notifications as read

### AI Grocery Assistant
- Gemini-powered chat available on every page through a floating **Ask GreenBasket** button and on a full `/assistant` page
- Uses the live product catalog to suggest products, alternatives, weekly lists, meal-based groceries, and unit or quantity help
- Quick prompts, a typing indicator, error messages with a retry button, and rate limit handling

### Platform
- **Authentication** with [better-auth](https://www.better-auth.com/) and the MongoDB adapter: email and password plus Google sign-in
- Registration with role choice (Customer or Store Manager), password validation (6+ characters, uppercase and lowercase), and no public admin sign-up
- Forgot and reset password flow
- **Role-based route protection** through the Next.js proxy, so each role stays inside its own dashboard, and guests are sent to sign in and then returned to the page they wanted
- **Short-lived JWTs** minted from the session and verified by the API on every protected request
- Toast notifications, loading skeletons, a custom 404 page, error pages, and responsive layouts for mobile, tablet, and desktop

---

## 🖥️ Tech Stack

| Layer            | Technology                                              |
|------------------|----------------------------------------------------------|
| Framework        | [Next.js](https://nextjs.org/) 16 (App Router)           |
| UI Library       | React 19 with React Compiler                             |
| Styling          | Tailwind CSS v4                                          |
| Animation        | Motion (Framer Motion)                                   |
| Authentication   | better-auth, `@better-auth/mongo-adapter`, Google OAuth  |
| Authorization    | JWT (`jose`)                                             |
| AI               | Google Gemini via `@google/genai`                        |
| Notifications    | react-toastify                                           |
| Database         | MongoDB                                                  |
| Payments         | SSLCommerz (processed by the server)                     |
| Backend API      | [GreenBasket Server](https://github.com/theopsupcorp1009/green-basket-server) (Express + MongoDB) |
| Deployment       | Vercel                                                   |

### npm packages used

`next`, `react`, `react-dom`, `better-auth`, `@better-auth/mongo-adapter`, `mongodb`, `jose`, `@google/genai`, `motion`, `react-toastify`, `dotenv`, `tailwindcss`, `@tailwindcss/turbopack`, `babel-plugin-react-compiler`, `eslint`, `eslint-config-next`

---

## 📂 Project Structure

```
green-basket/
├── src/
│   ├── app/
│   │   ├── page.js                       # Home page
│   │   ├── layout.js                     # Root layout
│   │   ├── loading.jsx / error.jsx / global-error.jsx / not-found.jsx
│   │   ├── shop/
│   │   │   ├── page.jsx                  # Shop with search, filters, pagination
│   │   │   └── [id]/page.jsx             # Product details (private)
│   │   ├── assistant/page.js             # Full-page AI assistant
│   │   ├── sign-in/ sign-up/ forgot-password/ reset-password/
│   │   ├── dashboard/
│   │   │   ├── page.jsx                  # Redirects to the role's dashboard
│   │   │   ├── admin/                    # overview, requests (manage-requests alias),
│   │   │   │                             # users, managers, stores, products,
│   │   │   │                             # categories, orders, coupons,
│   │   │   │                             # transactions, profile
│   │   │   ├── manager/                  # overview, my-store, add-product,
│   │   │   │                             # categories, orders, profile
│   │   │   └── customer/                 # overview, cart, wishlist, checkout,
│   │   │                                 # orders, profile
│   │   └── api/
│   │       ├── auth/[...all]/route.js    # better-auth route handler
│   │       ├── auth/token/route.js       # Issues a short-lived JWT for the API
│   │       └── assistant/route.js        # Gemini assistant endpoint
│   ├── components/
│   │   ├── home/                         # Hero, categories, products, offers, stores, guides
│   │   ├── shop/ProductCard.jsx
│   │   ├── dashboard/                    # Sidebar, stat cards, charts, forms, badges,
│   │   │                                 # NotificationBell, StoreSwitcher, StoreRequestPanel
│   │   ├── assistant/                    # Chat UI and floating launcher
│   │   └── common/                       # Navbar, Footer, skeletons, toaster
│   ├── context/                          # CartContext, WishlistContext, ManagerStoreContext
│   ├── lib/                              # api, auth, redirect, validation, upload, format
│   └── proxy.js                          # Route protection and role routing
├── .env.example                          # Documented environment variables
├── package.json
└── next.config.mjs
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18.18+ (recommended: latest LTS)
- npm (or yarn / pnpm / bun)
- A MongoDB database
- Google OAuth credentials (optional)
- A [Gemini API key](https://aistudio.google.com/apikey)
- A running instance of the [GreenBasket Server](https://github.com/theopsupcorp1009/green-basket-server), local or hosted

### Installation

```bash
# Clone the repository
git clone https://github.com/theopsupcorp1009/green-basket-grocery-market.git
cd green-basket-grocery-market

# Install dependencies
npm install

# Create your environment file
cp .env.example .env
```

### Environment Variables

Fill in `.env`:

```env
# Backend API
NEXT_PUBLIC_API_URL=http://localhost:5000

# better-auth
BETTER_AUTH_URL=http://localhost:3000
BETTER_AUTH_SECRET=your_long_random_secret

# MongoDB (same database the server uses)
MONGODB_URL=your_mongodb_connection_string

# Google OAuth (optional)
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret

# Must match the server exactly
JWT_SECRET=your_shared_jwt_secret

# AI assistant (server-side only)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_AI_MODEL=
```

- `JWT_SECRET` must be identical on the client and the server, and both must use the same MongoDB database.
- `GEMINI_API_KEY` stays on the server and must never use a `NEXT_PUBLIC_` prefix.
- `GEMINI_AI_MODEL` is optional and defaults to the model set in the code.
- SSLCommerz credentials belong in the **server** `.env`, not here.

> Never commit `.env` or share real secrets publicly.

### Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser to see the app.

### Other scripts

```bash
npm run build   # Production build
npm run start   # Start production server
npm run lint    # Run ESLint
```

---

## 🔐 Test Accounts

Admin accounts cannot be created through public registration. Sign-up only allows the **Customer** and **Manager** roles. To create an admin, register a normal account and set its `role` to `admin` in the `user` collection.

| Role          | Email                          | Password                    |
|---------------|--------------------------------|-----------------------------|
| Admin         | _add the admin email_          | _share this privately_      |
| Store Manager | _add the manager email_        | _share this privately_      |

---

## 🎛️ How to Use

1. Open the **Home** page and click **Shop Now**, then browse or search the **Shop**.
2. **Sign up** as a **Customer** to buy, or as a **Store Manager** to sell. You can also continue with Google.
3. Open a product and add it to your **cart**. The navbar count updates instantly.
4. Go to **Checkout**, fill in the delivery details, optionally apply a coupon, and choose **SSLCommerz** or **Cash on Delivery**.
5. Track the order under **My Orders**. Cancel it while it is still pending.
6. As a manager, add products under **Add Product** and move incoming orders through the delivery stages. Need a new category? Request it under **Categories**. Need another store or a change to one? Send a request from **My Store**.
7. As an admin, approve or reject category and store requests, and monitor users, stores, orders, coupons, and transactions. The bell icon shows new requests.
8. Click **Ask GreenBasket** on any page to get help with meals, weekly lists, and product alternatives.

### Testing SSLCommerz payments

The server runs SSLCommerz in sandbox mode by default. Use the test VISA card on the payment page:

| Field       | Value                  |
|-------------|------------------------|
| Card number | `4111 1111 1111 1111`  |
| Expiry      | Any future date        |
| CVC         | `111`                  |
| OTP         | `123456`               |

The order is marked **Paid** only after the server validates the payment with SSLCommerz. The browser redirect alone never confirms a payment.

---

## 🔗 Backend Integration

Protected calls send a short-lived JWT from `/api/auth/token` in the `Authorization: Bearer <token>` header, and the server checks the token, the live session, the account status, and the real role on every request.

| Area      | Requests                                                                     |
|-----------|------------------------------------------------------------------------------|
| Storefront | `GET /products`, `GET /api/categories`                                      |
| Cart and wishlist | `GET /api/cart`, `POST/PATCH/DELETE /api/cart/items`, `DELETE /api/cart`, `GET /api/wishlist`, `POST/DELETE /api/wishlist/items` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/read-all`, `PATCH /api/notifications/:id/read` |
| Customer  | `GET /api/customers/overview`, `GET /api/customers/orders`, `PATCH /api/customers/orders/:id/cancel` |
| Checkout  | `POST /api/coupons/validate`, `POST /api/payments/initiate`, `POST /api/payments/reconcile` |
| Manager   | `GET /api/manager/overview`, `GET /api/manager/stores`, `GET /api/manager/products`, `GET /api/manager/orders`, `PATCH /api/manager/orders/:id/status`, `GET/POST /api/manager/categories`, `GET/POST /api/manager/store-requests`, `POST/PUT/DELETE /api/products` |
| Admin     | `/api/admin/*` for overview, managers, users, stores, products, orders, coupons, transactions, categories, and store requests |
| Uploads   | `POST /api/uploads/image`                                                    |

Full API documentation lives in the [server README](https://github.com/theopsupcorp1009/green-basket-server#readme).

---

## ⚠️ Notes

- The cart and wishlist belong to the signed-in account, so guests are asked to sign in before adding items.
- A manager can send only one open store request at a time, and a new category stays hidden from shoppers until an admin approves it.
- No email provider is connected. The password reset link is written to the server log instead of being emailed.
- Prices and payments use USD. Orders under $35 pay a $2.99 delivery fee, and larger orders ship free.

---

## 🌐 Deployment

This app is deployed on **Vercel**. Any push to the connected branch triggers an automatic build and deployment.

To deploy your own copy:

1. Push this repository to your GitHub account without the `.env` file.
2. Import the project into [Vercel](https://vercel.com/new).
3. Add all the environment variables listed above in the Vercel project settings.
4. Set `BETTER_AUTH_URL` to your production domain and add the matching Google OAuth redirect URL.
5. Point `NEXT_PUBLIC_API_URL` to your deployed server.
6. Make sure the server's `CLIENT_URL` is set to this app's production URL so payment redirects return correctly.

---

## 🤝 Contributing

Contributions, issues, and feature requests are welcome!

1. Fork the project
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source. Add your preferred license (e.g., MIT) here.

---

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/) and [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- Authentication powered by [better-auth](https://www.better-auth.com/)
- AI assistant powered by [Google Gemini](https://ai.google.dev/)
- Payments by [SSLCommerz](https://www.sslcommerz.com/)
- Hosted on [Vercel](https://vercel.com/)

---

## 📝 Project Summary

**GreenBasket** is a full-stack grocery marketplace split into two projects: a Next.js frontend and an Express and MongoDB backend. Customers shop across multiple stores, pay online or on delivery, and follow each order to the door, while store managers handle their own inventory, orders, and multiple stores, and admins approve categories and store requests and monitor the whole platform with live statistics and charts. The frontend uses the App Router with React 19 and the React Compiler, authenticates users with better-auth (email and password plus Google), and sends short-lived JWTs to an API that re-checks roles and ownership on every call. Payments are confirmed only after server-side validation with SSLCommerz, and a Gemini-powered assistant uses the live catalog to suggest products, alternatives, and meal plans. The project demonstrates practical experience with role-based access control, approval workflows with notifications, payment gateway integration, MongoDB aggregation for analytics, AI integration, and deploying separate frontend and backend services on Vercel.
