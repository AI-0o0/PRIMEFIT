# PRIMEFIT

## Live Demo

**https://primefit-deploy.vercel.app**

Deployed on Vercel with a MongoDB Atlas database (seeded catalog, categories and demo data). Default admin login: `admin@primefit.com` / `PrimeFitAdmin!2026` (role `super_admin`).

## Quick Start (Run Locally)

Requirements: **Node.js 22+** (the npm scripts use `--env-file-if-exists`) and a running **MongoDB** server. Install Node.js, install/start MongoDB locally, then follow the steps below.

1. From the repository root, create `.env`, set `MONGO_URI`, and review the environment variables:

   ```bash
   cp .env.example .env
   # Edit .env and set MONGO_URI, for example:
   # MONGO_URI=mongodb://127.0.0.1:27017/primefit
   # JWT_SECRET is optional in development; see Environment Variables below.
   ```

2. From the `backend/` folder, install dependencies, seed the database, and start the server:

   ```bash
   cd backend
   npm install
   npm run seed
   npm run dev
   ```

3. Open `http://127.0.0.1:8081`.

**Default admin login (development):** `admin@primefit.com` / `PrimeFitAdmin!2026` (role `super_admin`). Seeding without `ADMIN_EMAIL`/`ADMIN_PASSWORD` creates this account and prints a clear note that these are development defaults to change in production. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` to use your own credentials instead. Re-running the seed never overwrites an existing admin's password.

- If `JWT_SECRET` is missing in development, the server does **not** crash: it prints a warning and uses an ephemeral random secret for that run. Login sessions reset on every server restart, so set `JWT_SECRET` in `.env` for stable sessions and always in production.
- Only a missing `MONGO_URI` fails fast, with a clear message.
- Normal seeding is idempotent: it does not duplicate categories/products and does not overwrite admin-edited store settings or existing admin passwords.
- Optional demo data: run `SEED_DEMO=true npm run seed` from `backend/`. See [Optional Demo Data](#optional-demo-data).

## Overview

PrimeFit is a fitness gear store built as a web programming project. The idea is a one-stop online shop for supplements, training equipment, apparel, and accessories, with a responsive storefront, MongoDB-backed catalog, cart, guest checkout, customer accounts, staff roles and permissions, and an admin area for products, orders, users, and store settings.

## Features

- Landing page with categories loaded from the API, services, FAQ, reviews, and contact sections; contact info is loaded from the public settings API with hardcoded fallbacks.
- Store pages: products, product details, cart, checkout, login, and signup.
- Store and admin feedback: animated toast notifications, custom confirmation dialogs for destructive actions, and skeleton loading states instead of plain loading text.
- REST API built with Express and Mongoose (MongoDB).
- Guest browsing, cart, and checkout work with no account required.
- Optional customer signup/login using an httpOnly cookie session.
- Customer account page (`account.html`) with personal order history and tracking, eligible-order cancellation with stock restoration, editable contact information, email/password changes, an Auto/Light/Dark appearance setting, and logout. Staff can also view their own account.
- Staff roles: `customer`, `support`, `admin`, and `super_admin`, with server-side `requireRole` guards.
- Seeded bootstrap `super_admin` account with a development default (or env overrides); super admins can add `admin` and `support` accounts in Users & Roles.
- Admin area with a shared shell: dashboard stats, product CRUD, order management with status updates, users/roles management, and store contact settings.
- Store settings: public `GET /api/settings`; only a `super_admin` can update contact info (`storeName`, `email`, `phone`, `address`). Admins see settings read-only; support and customers cannot open the page.
- Light and dark themes: store pages follow the operating system by default, and customers can choose Auto, Light, or Dark in `account.html` → Appearance (saved for that device). The admin shell keeps its own manual light/dark toggle.
- Optional local demo data (`SEED_DEMO=true`) with demo customers, staff, historical orders, and low-stock examples, plus clean removal (`SEED_DEMO=clean`).

## Tech Stack

### Frontend

- **UI:** semantic static HTML5, modern CSS with shared PrimeFit light/dark theme variables, and responsive layouts.
- **Interactivity:** vanilla JavaScript (no framework), `fetch`-based API calls, dynamic product/category/order rendering, and accessible expandable controls.
- **Session UX:** shared auth navigation, customer account page, admin shell, and httpOnly-cookie session handling.
- **Assets:** local fonts, SVG icons, and product imagery under `frontend/assets/`.

### Backend

- **Runtime:** Node.js 22+ with CommonJS modules.
- **HTTP API:** Express 5 with JSON middleware, cookie parsing, static-file serving, and role-based middleware.
- **Data layer:** MongoDB accessed through Mongoose 8 with validated schemas.
- **Authentication:** bcryptjs password hashing, JSON Web Tokens in an httpOnly cookie, and express-rate-limit on signup/login.
- **Testing:** Node/Python API assertions plus headless Firefox browser E2E checks.

### Database

- Local MongoDB (`mongodb://127.0.0.1:27017/primefit` by default).

## Project Structure

```
backend/
  auth.js              auth helpers and middleware (requireAuth, requireRole, requireAdmin, optionalAuth, JWT secret handling)
  data.js              seed categories, products, and default store settings
  seed.js              seeds categories, products, settings, the super_admin account, and optional demo data
  server.js            Express app and API routes (products, orders, settings, static frontend)
  orderStock.js        shared order cancellation and stock-restoration logic
  models/              Category, DemoMeta, Order, Product, Settings, User
  routes/auth.js       /api/auth routes
  routes/admin.js      /api/admin routes (dashboard stats and users & roles)
  routes/account.js    authenticated customer account routes (orders, profile, password)
frontend/
  index.html           landing page
  products.html        catalog
  product-details.html single product page
  cart.html            cart
  checkout.html        checkout (guest or logged in)
  account.html         customer account (orders, profile, password, logout)
  login.html           login page
  signup.html          customer signup page
  admin.html           admin dashboard
  admin-products.html  admin product management
  admin-orders.html    admin orders table with status updates
  admin-users.html     admin users, roles and account status
  admin-settings.html  admin store contact settings
  admin.js             dashboard logic
  admin-orders.js      orders list, expandable items and status updates
  admin-products.js    product CRUD logic
  admin-users.js       users directory, staff creation and role/active controls
  admin-settings.js    settings form, save status and read-only admin view
  admin-shell.js       shared admin shell, role guard and theme toggle
  admin.css            admin layout styles (shared palette and theme variables)
  manage.html          redirects to admin-products.html (staff only)
  api.js               shared fetch wrapper
  auth.js              shared auth helpers for the store pages
  account.js           account page orders, profile, password, appearance, and logout logic
  theme.js             applies the saved Auto/Light/Dark theme before page paint
  categories.js        loads landing category cards from /api/categories
  landing-settings.js  fills landing contact text from /api/settings with fallback
  account.css          customer account layout and status styles
  store.css            store and auth styles
  styles.css           landing styles and theme variables
screenshots/           light/dark screenshots of the main pages
```

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development` or `production` (defaults to development behavior). In production the auth cookie is marked `secure`. |
| `PORT` | No | Server port (default `8081`). |
| `MONGO_URI` | Yes | MongoDB connection string, for example `mongodb://127.0.0.1:27017/primefit`. Server and seed exit with a clear message if missing. |
| `JWT_SECRET` | Optional in dev; set in production | Long random secret used to sign login cookies. If empty in development, the server generates an ephemeral random secret for that run and warns that sessions reset on restart. Set a stable value with `openssl rand -hex 32`. |
| `ADMIN_NAME` | No | Display name for the seeded admin account (default `PrimeFit Admin`). |
| `ADMIN_EMAIL` | No | Email for the seeded admin account. If empty, the development default `admin@primefit.com` is used. |
| `ADMIN_PASSWORD` | No | Password for the seeded admin account. If empty, the development default `PrimeFitAdmin!2026` is used; change this in production. |
| `SEED_DEMO` | No | `true` seeds optional demo users, orders, and low-stock examples; `clean` removes tagged demo data and restores the demo stock adjustment. Leave unset for normal seeding. |

`.env` is gitignored; `.env.example` contains safe defaults/comments and no real credentials. Copying `.env.example` to `.env` and setting only `MONGO_URI` is enough to run locally with the default admin and dev ephemeral JWT secret.

## Admin Account and Roles

- There is **no public admin signup**. Customer signup always creates the `customer` role.
- The bootstrap `super_admin` is created by `npm run seed`:
  - If `ADMIN_EMAIL`/`ADMIN_PASSWORD` are set, those credentials are used (and `ADMIN_NAME` if set).
  - If they are not set, the development defaults are `admin@primefit.com` / `PrimeFitAdmin!2026`, with a console warning to change them in production.
- Re-running seed never overwrites an existing admin's password. If an existing account with the admin email has another role, it is promoted to `super_admin` and its password is left unchanged.
- Roles are `customer`, `support`, `admin`, and `super_admin`. `super_admin` passes every `requireRole` check. Signup always creates a `customer`. Disabled accounts (`isActive: false`) lose access immediately, including existing cookies; disabled login returns `403`.
- After logging in, staff accounts are redirected to `admin.html`.

### Roles and Permissions Summary

| Capability | Customer | Support | Admin | Super_admin |
| --- | --- | --- | --- | --- |
| Browse store, cart, guest checkout | Yes | Yes | Yes | Yes |
| Signup/login as customer account | Yes | — | — | — |
| Admin dashboard | No | Orders-only view, no revenue | Full view with revenue | Full view with revenue |
| Products: view public catalog | Yes | Yes | Yes | Yes |
| Products: create/edit/delete | No (`403`) | No (`403`) | Yes | Yes |
| Orders: list/update status | No (`403`) | Yes | Yes | Yes |
| Users directory | No | No (`403`) | Read-only | Yes, full management |
| Create staff / change roles / enable-disable accounts | No | No (`403`) | No (`403`) | Yes |
| Store settings: view public values | Yes | Yes (public API) | Read-only in admin page | Editable |
| Store settings: update (`PUT /api/settings`) | No (`403`) | No (`403`) | No (`403`) | Yes |
| Admin Settings page (`admin-settings.html`) | Cannot open (redirects to store) | Cannot open (redirects to dashboard) | Opens read-only | Opens editable |
| Personal account page (`account.html`) | Own account | Own account | Own account | Own account |
| Own order history / cancel eligible orders | Yes | Own account only | Own account only | Own account only |

Guests receive `401` on protected API routes. Staff-only admin pages redirect guests to login.

## Optional Demo Data

Normal `npm run seed` behavior: without `SEED_DEMO=true` it only seeds categories, products, default store settings, and the bootstrap admin, and it does **not** delete any existing demo data.

To make the admin dashboard look active in demos, run the seed from `backend/` with the flag:

```bash
SEED_DEMO=true npm run seed
```

This adds:

- 8 fake Egyptian customer accounts plus 1 demo `support` account and 1 demo `admin` account.
- 40 historical orders spread over the last 30 days with a realistic mix of statuses (mostly
  `delivered`, some `confirmed`/`shipped`/`pending`, a few `cancelled`), real catalog items and
  prices, Egyptian cities and phone numbers, Cash on Delivery, and 28 customer-linked orders plus
  12 guest orders.
- Low-stock examples: existing products are lowered to `<= 5` stock (on a fresh seed:
  Home Training Set `8 -> 4`, Everyday Gym Bag `16 -> 3`, Hex Dumbbell Pair `9 -> 2`).
  No fake products are created.

Historical demo orders are inserted directly and **do not decrement current stock**. Only the
low-stock adjustment changes stock: its original stock and delta are recorded in the `DemoMeta`
collection (`demometas`) so cleanup can reverse just that adjustment while preserving any real
stock changes made in the meantime.

### Demo Accounts (demo only)

**These credentials are for local demos only. Never enable demo data in production.** All demo
accounts use the reserved email domain `@demo.primefit.local` and share the password
**`DemoPass!2026`**.

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| `support` | Demo Support | `support@demo.primefit.local` | `DemoPass!2026` |
| `admin` | Demo Admin | `admin@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Ahmed Hassan | `ahmed.hassan@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Mona Ibrahim | `mona.ibrahim@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Omar Mahmoud | `omar.mahmoud@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Sara Adel | `sara.adel@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Karim Mostafa | `karim.mostafa@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Nourhan Samir | `nourhan.samir@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Youssef Tarek | `youssef.tarek@demo.primefit.local` | `DemoPass!2026` |
| `customer` | Layla Fathy | `layla.fathy@demo.primefit.local` | `DemoPass!2026` |

The demo `support` account still sees only the orders-focused dashboard with no revenue figures.

### Re-running and Cleaning Demo Data

Re-running `SEED_DEMO=true npm run seed` is idempotent: demo users are only created when missing,
demo orders are upserted by their `demoKey` (tagged with `demo: true`), and low-stock adjustments
are applied only once, so counts stay unchanged and status edits are preserved.

To remove only tagged demo records and restore the demo stock adjustment:

```bash
SEED_DEMO=clean npm run seed
```

Cleanup deletes users whose email ends with `@demo.primefit.local` and orders tagged with
`demo: true`/`demoKey`, removes the `DemoMeta` marker, and increments back the recorded low-stock
deltas. Real users, real orders, and products are left untouched.

## API Routes

### Auth

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Creates a `customer` account, sets the auth cookie, returns `{ user }`. Duplicate email returns `409`. |
| `POST` | `/api/auth/login` | Public | Verifies email and password, sets the auth cookie, returns `{ user }`. Invalid credentials return `401`; disabled accounts return `403`. |
| `POST` | `/api/auth/logout` | Public | Clears the auth cookie and returns `{ ok: true }`. |
| `GET` | `/api/auth/me` | Optional | Returns `{ user }` for the current cookie, or `{ user: null }`. |

Login and signup are rate limited to 20 attempts per 15 minutes per IP.

### Customer Account

All account routes use `requireAuth`. The authenticated cookie identifies the account; the
client never sends a user id. Responses never include `passwordHash`.

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/account/orders` | Authenticated | Returns only orders whose `user` is the current logged-in user, newest first. Guests receive `401`; another customer's orders are never returned. |
| `PUT` | `/api/account/orders/:id/cancel` | Authenticated | Cancels one of the current user's `pending` or `confirmed` orders and restores its reserved stock. Another user's or unknown order returns `404`; shipped/delivered/cancelled orders return `409`. |
| `PUT` | `/api/account/profile` | Authenticated | Updates `name`, `phone`, `address`, and `city`. Changing `email` requires the correct current password; invalid email returns `400` and a duplicate email returns `409`. |
| `PUT` | `/api/account/password` | Authenticated | Verifies the current password with bcrypt and hashes the new password (minimum 8 characters). A wrong current password returns `401`; the current session remains valid after a successful change. |

The customer account page is `account.html`: a logged-in customer's name in the store navigation
links to it, guests are redirected to `login.html?next=account.html`, and staff may also view
their own account. It contains My Orders (tracking, expandable line items/address, and eligible
cancellation), My Information, Change Password, Appearance (Auto / Light / Dark), and Logout.
The appearance choice is stored in the browser for that device, applies immediately to every
store page, and Auto follows the device light/dark setting.

### Categories and Products

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Public | Lists categories ordered by position. |
| `GET` | `/api/products` | Public | Lists products; optional `?category=` filter. |
| `GET` | `/api/products/:id` | Public | Returns one product; invalid id returns `400`, missing product `404`. |
| `POST` | `/api/products` | Admin / super_admin | Creates a product. |
| `PUT` | `/api/products/:id` | Admin / super_admin | Updates a product. |
| `DELETE` | `/api/products/:id` | Admin / super_admin | Deletes a product. |

Product reads stay public. Product writes require `requireRole('admin')`: guests get `401`,
customers and support get `403`, and admin/super_admin succeed. The public `manage.html`
page redirects to `admin-products.html`; product management lives inside the admin shell at
`admin-products.html` (staff only).

### Store Settings

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/settings` | Public | Returns the store contact settings: `storeName`, `email`, `phone`, `address`. Falls back to landing defaults if no document is seeded yet. |
| `PUT` | `/api/settings` | Super_admin | Updates any provided subset of `storeName`, `email`, `phone`, `address`. Validates non-empty trimmed strings, email format, max lengths, and rejects unknown fields with `400`. Guests get `401`; customer/support/admin get `403`. |

The landing page (`index.html`) loads `/api/settings` and updates only existing contact text
values with `textContent`, preserving the hardcoded fallback text if the request fails or a field
is empty. The admin Settings page (`admin-settings.html`) is editable for `super_admin`,
read-only for `admin`, and inaccessible to `support` and `customer`.

### Admin

All admin routes require a staff account. `GET /api/admin/stats` uses
`requireRole('admin', 'support')` and returns an orders-only payload for support
(no revenue figures) and the full dashboard payload for admin/super_admin.

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/admin/stats` | Admin / support / super_admin | Dashboard stats. Support receives `view: "orders"` with orders-only KPIs/chart and no revenue fields; admin/super_admin receive `view: "full"` with revenue, orders chart, and low-stock products. |
| `GET` | `/api/admin/users` | Admin / super_admin | Lists users with `id`, `name`, `email`, `role`, `isActive`, `createdAt` and `orderCount`. Support gets `403`; `passwordHash` is never returned. |
| `POST` | `/api/admin/users` | Super_admin | Creates an account (`name`, `email`, `password`, `role`) without changing the caller's session. Invalid role `400`, duplicate email `409`, password under 8 characters `400`. |
| `PUT` | `/api/admin/users/:id/role` | Super_admin | Changes a user's role. Invalid role `400`, unknown user `404`; blocks changing your own role and demoting the last active `super_admin`. |
| `PUT` | `/api/admin/users/:id/active` | Super_admin | Enables/disables an account (`isActive: true/false`). Blocks disabling yourself and the last active `super_admin`. Disabled accounts lose access immediately, including existing cookies. |

Users & Roles lives at `admin-users.html` inside the admin shell: role filter tabs, a table with
name, email, role badge, joined date, order count and active toggle, role selection per user,
and a staff account creation form for super admins. Admin accounts see a read-only directory;
support gets `403` on the users API and is redirected from the page.

## Orders

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/orders` | Admin / support / super_admin | Lists orders, newest first. Guests get `401`, customers get `403`. |
| `POST` | `/api/orders` | Public / optional login | Places an order as a guest or links it to the logged-in user. Prices are read from MongoDB and stock is reserved safely. |
| `PUT` | `/api/orders/:id/status` | Admin / support / super_admin | Updates an order status (`pending`, `confirmed`, `shipped`, `delivered`, `cancelled`). Invalid status returns `400`, unknown order `404`. |

Order management lives in the admin shell at `admin-orders.html`: a table with customer, phone,
city, item count, total, payment, date and status badge, status filter tabs, expandable line
item details, and a per-order status dropdown. Cancelling an order restores its reserved stock;
moving a cancelled order back to another status re-reserves stock and returns `409` with a clear
message (without changing the order or partially altering stock) when stock is insufficient.

## Complete API Route Index

Every route exposed by the application is listed below. The detailed sections above explain
request bodies, validation, and edge cases.

| Method | Route | Access | What it does |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Creates a customer account and starts a cookie session. |
| `POST` | `/api/auth/login` | Public | Verifies credentials and starts a cookie session. |
| `POST` | `/api/auth/logout` | Public | Clears the auth cookie. |
| `GET` | `/api/auth/me` | Optional | Returns the current safe user payload or `null`. |
| `GET` | `/api/categories` | Public | Lists store categories. |
| `GET` | `/api/products` | Public | Lists products, optionally filtered by `?category=`. |
| `GET` | `/api/products/:id` | Public | Returns one product. |
| `POST` | `/api/products` | Admin / super_admin | Creates a product. |
| `PUT` | `/api/products/:id` | Admin / super_admin | Updates a product. |
| `DELETE` | `/api/products/:id` | Admin / super_admin | Deletes a product. |
| `GET` | `/api/orders` | Admin / support / super_admin | Lists all orders for staff. |
| `POST` | `/api/orders` | Public / optional login | Places a guest order or links an order to the current user. |
| `PUT` | `/api/orders/:id/status` | Admin / support / super_admin | Changes an order status and manages stock reservation. |
| `GET` | `/api/settings` | Public | Returns store contact settings. |
| `PUT` | `/api/settings` | Super_admin | Updates store contact settings. |
| `GET` | `/api/account/orders` | Authenticated | Lists only the current user's orders. |
| `PUT` | `/api/account/orders/:id/cancel` | Authenticated | Cancels an eligible order owned by the current user. |
| `PUT` | `/api/account/profile` | Authenticated | Updates the current user's profile and optionally their email. |
| `PUT` | `/api/account/password` | Authenticated | Changes the current user's password. |
| `GET` | `/api/admin/stats` | Admin / support / super_admin | Returns role-aware dashboard statistics. |
| `GET` | `/api/admin/users` | Admin / super_admin | Lists users for the Users & Roles page. |
| `POST` | `/api/admin/users` | Super_admin | Creates a staff account. |
| `PUT` | `/api/admin/users/:id/role` | Super_admin | Changes an account role. |
| `PUT` | `/api/admin/users/:id/active` | Super_admin | Enables or disables an account. |

## Optional Login and Guest Checkout

- Guests can browse products, manage the cart, and place orders without logging in.
- The store header shows Login / Sign up when logged out and the user name plus Logout when
  logged in. A customer's name links to `account.html`; staff keep the Admin link behavior.
- On checkout, logged-in users have their saved name, email, phone, city, and address prefilled
  (still editable); guests see a non-blocking "Have an account? Log in" link.
- The landing page (`index.html`) is unchanged by auth and does not include auth navigation.

## Screenshots (Light / Dark)

Every page is captured in both themes in the `screenshots/` folder. Open the images directly
from the links below. The admin pages are shown with the seeded admin account and demo data.

| Page | Light | Dark |
| --- | --- | --- |
| Home (`index.html`) | [home-light.png](screenshots/home-light.png) | [home-dark.png](screenshots/home-dark.png) |
| Products (`products.html`) | [products-light.png](screenshots/products-light.png) | [products-dark.png](screenshots/products-dark.png) |
| Product details (`product-details.html`) | [details-light.png](screenshots/details-light.png) | [details-dark.png](screenshots/details-dark.png) |
| Cart (`cart.html`) | [cart-light.png](screenshots/cart-light.png) | [cart-dark.png](screenshots/cart-dark.png) |
| Checkout (`checkout.html`) | [checkout-light.png](screenshots/checkout-light.png) | [checkout-dark.png](screenshots/checkout-dark.png) |
| Login (`login.html`) | [login-light.png](screenshots/login-light.png) | [login-dark.png](screenshots/login-dark.png) |
| Sign up (`signup.html`) | [signup-light.png](screenshots/signup-light.png) | [signup-dark.png](screenshots/signup-dark.png) |
| Customer account (`account.html`) | [account-light.png](screenshots/account-light.png) | [account-dark.png](screenshots/account-dark.png) |
| Admin dashboard (`admin.html`) | [admin-dashboard-light.png](screenshots/admin-dashboard-light.png) | [admin-dashboard-dark.png](screenshots/admin-dashboard-dark.png) |
| Admin products (`admin-products.html`) | [admin-products-light.png](screenshots/admin-products-light.png) | [admin-products-dark.png](screenshots/admin-products-dark.png) |
| Admin orders (`admin-orders.html`) | [admin-orders-light.png](screenshots/admin-orders-light.png) | [admin-orders-dark.png](screenshots/admin-orders-dark.png) |
| Admin users (`admin-users.html`) | [admin-users-light.png](screenshots/admin-users-light.png) | [admin-users-dark.png](screenshots/admin-users-dark.png) |
| Admin settings (`admin-settings.html`) | [admin-settings-light.png](screenshots/admin-settings-light.png) | [admin-settings-dark.png](screenshots/admin-settings-dark.png) |
| Manage (legacy redirect, `manage.html`) | [manage-light.png](screenshots/manage-light.png) | [manage-dark.png](screenshots/manage-dark.png) |

## Team

| Full Name | Student ID | Main Contribution |
| --- | --- | --- |
| Abdelrahman Islam Omar Abdelhamid Qansoua | 2401242055 | Users page + admin dashboard |
| Rizk Khamis Abdelaziz Youssef | 2401247571 | Team member |
| Mohamed Elsayed Ali | 2401246442 | Team member |
| Tarek Farag Abdelmobdy Sedik | 2401244904 | Team member |
| Youssef Ramadan Abdelmajid Ali | 23011638 | Team member |
| Youssef Mohamed Abdelfattah Youssef | 2401243617 | Team member |
| Omar Hassan Ibrahim | 2401241409 | Team member |

| Abdelrahman Mohamed Galal Mohamed | 2401249573 | Team member |
