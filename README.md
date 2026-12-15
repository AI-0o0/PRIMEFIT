# PRIMEFIT

PrimeFit is a fitness gear store built as a Phase 1 + Phase 2 web programming project.
It includes a responsive landing page, a product catalog backed by MongoDB, a cart,
guest checkout, product management, and optional customer accounts with a cookie-based
login and a seeded admin role.

## Features

- Landing page with categories, services, FAQ, reviews, and contact sections.
- Store pages: products, product details, cart, checkout, login, signup, and admin.
- REST API built with Express and Mongoose (MongoDB).
- Guest browsing, cart, and checkout work with no account required.
- Optional customer signup/login using an httpOnly cookie session.
- Admin account created only from environment variables through the seed script.
- Light and dark themes follow the operating system setting automatically.

## Tech Stack

- **Backend:** Node.js, Express 5, Mongoose, MongoDB.
- **Auth:** bcryptjs password hashing, JSON Web Tokens in an httpOnly cookie, express-rate-limit.
- **Frontend:** static HTML, CSS, and vanilla JavaScript.
- **Database:** local MongoDB (`mongodb://127.0.0.1:27017/primefit` by default).

## Project Structure

```
backend/
  auth.js              auth helpers and middleware (requireAuth, requireAdmin, optionalAuth)
  data.js              seed categories and products
  seed.js              seeds categories, products, and the admin account
  server.js            Express app and API routes
  models/              Category, Order, Product, User
  routes/auth.js       /api/auth routes
frontend/
  index.html           landing page
  products.html        catalog
  product-details.html single product page
  cart.html            cart
  checkout.html        checkout (guest or logged in)
  login.html           login page
  signup.html          customer signup page
  admin.html           temporary admin placeholder
  manage.html          public product management page (as required before submission)
  api.js               shared fetch wrapper
  auth.js              shared auth helpers for the store pages
  store.css            store, auth, and admin styles
  styles.css           landing styles and theme variables
screenshots/           light/dark screenshots of the pages
```

## Getting Started

Requirements: Node.js 18+ and a running MongoDB server.

1. Create the environment file at the repository root:

   ```bash
   cp .env.example .env
   ```

2. Fill in `.env` (see the variables below). Generate a secret with:

   ```bash
   openssl rand -hex 32
   ```

3. Install dependencies and seed the database:

   ```bash
   cd backend
   npm install
   npm run seed
   ```

4. Start the server:

   ```bash
   npm run dev
   ```

5. Open `http://127.0.0.1:8081`.

The seed script is idempotent: running it again does not duplicate products or categories.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development` or `production`. In production the auth cookie is marked `secure`. |
| `PORT` | No | Server port (default `8081`). |
| `MONGO_URI` | Yes | MongoDB connection string, for example `mongodb://127.0.0.1:27017/primefit`. |
| `JWT_SECRET` | Yes | Long random secret used to sign login cookies. The server exits with a clear message if it is missing. |
| `ADMIN_NAME` | No | Display name for the seeded admin account (default `PrimeFit Admin`). |
| `ADMIN_EMAIL` | No | Email for the seeded admin account. Admin seeding is skipped when empty. |
| `ADMIN_PASSWORD` | No | Password for the seeded admin account. Choose a strong value in your local `.env`; never commit it. |

`.env` is gitignored; `.env.example` contains placeholders only.

## Admin Account

- There is **no public admin signup**. Customer signup always creates the `customer` role.
- The admin account is created by `npm run seed` from `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`.
- Running the seed again when the admin already exists does not overwrite the password.
  If an existing account with the admin email has another role, it is promoted to `admin`
  and its password is left unchanged.
- After logging in, an admin is redirected to `admin.html`, which is currently a temporary
  placeholder showing the admin name and a logout button.

## API Routes

### Auth

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/signup` | Public | Creates a `customer` account, sets the auth cookie, returns `{ user }`. Duplicate email returns `409`. |
| `POST` | `/api/auth/login` | Public | Verifies email and password, sets the auth cookie, returns `{ user }`. Invalid credentials return `401`. |
| `POST` | `/api/auth/logout` | Public | Clears the auth cookie and returns `{ ok: true }`. |
| `GET` | `/api/auth/me` | Optional | Returns `{ user }` for the current cookie, or `{ user: null }`. |

Login and signup are rate limited to 20 attempts per 15 minutes per IP.

### Categories and Products

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Public | Lists categories ordered by position. |
| `GET` | `/api/products` | Public | Lists products; optional `?category=` filter. |
| `GET` | `/api/products/:id` | Public | Returns one product; invalid id returns `400`, missing product `404`. |
| `POST` | `/api/products` | Public (for now) | Creates a product. |
| `PUT` | `/api/products/:id` | Public (for now) | Updates a product. |
| `DELETE` | `/api/products/:id` | Public (for now) | Deletes a product. |

Product write routes stay public before project submission so the grader can test them
without logging in. `requireAdmin` middleware is implemented in `backend/auth.js` and marked
with comments in `backend/server.js` so it can be attached after submission.

### Orders

| Method | Route | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/orders` | Public (for now) | Lists orders, newest first. Admin protection is prepared and commented in `server.js`. |
| `POST` | `/api/orders` | Public / optional login | Places an order as a guest or links it to the logged-in user. Prices are read from MongoDB and stock is reserved safely. |

## Optional Login and Guest Checkout

- Guests can browse products, manage the cart, and place orders without logging in.
- The store header shows Login / Sign up when logged out and the user name plus Logout when
  logged in. An Admin link appears only for admin accounts.
- On checkout, logged-in users have their name and email prefilled (still editable); guests
  see a non-blocking "Have an account? Log in" link.
- The landing page (`index.html`) is unchanged and does not include auth navigation.

## Screenshots

Light and dark screenshots for home, products, product details, cart, checkout, and manage
are in the `screenshots/` folder.

## Team

| Name | ID | Contribution |
| --- | --- | --- |
| (add team member) | (add ID) | (add contribution) |
