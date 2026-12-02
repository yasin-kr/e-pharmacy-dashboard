# E-Pharmacy Dashboard

React pharmacy administrator dashboard with Firebase Authentication and private Firestore collections. The default data mode is **firebase**. A separately tested Express/MongoDB API is retained for the backend assignment (`VITE_DATA_MODE=api`); demo mode is for offline previews only.

- Live frontend: https://e-pharmacy-yasin-kr.web.app
- Live REST API: https://e-pharmacy-api-na5j.onrender.com/api/health

## Requirements and design references

- [Original frontend technical task](docs/frontend-requirements.txt)
- [Original backend technical task](docs/backend-requirements.txt)
- [Acceptance criteria and architecture](docs/acceptance.md)
- Supplied mockups: [desktop](images/dekstop), [tablet](images/tablet), [mobile](images/mobile). The visual design was intentionally revised; these files document the original reference. No Figma URL was supplied.
- Technologies: React, Vite, React Router, React Hook Form, Yup, Firebase Auth, Firestore, Express, MongoDB/Mongoose, JWT, Playwright.

## Firebase setup

Firebase project: `e-pharmacy-yasin-kr`; Standard Firestore region: `europe-west3` (Frankfurt).

1. Run `npm ci`. Copy `.env.example` to `.env`.
2. Run `npx -y firebase-tools@latest login`. Select your own project in `.firebaserc` when forking.
3. Fetch web config with `npx -y firebase-tools@latest apps:sdkconfig WEB APP_ID --project PROJECT_ID`; copy apiKey/authDomain/projectId/appId to the corresponding VITE_FIREBASE variables.
4. Use a Standard Firestore database. This project's selected location is Frankfurt (`europe-west3`). Deploy rules and email/password auth with `npx -y firebase-tools@latest deploy --only auth,firestore`.
5. Set ADMIN_EMAIL and a unique ADMIN_PASSWORD of at least 12 characters in `.env`. Set `FIREBASE_USE_CLI_LOGIN=true` to use your trusted local Firebase CLI session, or provide Application Default Credentials. Run `npm run seed:firebase`. The importer creates an admin claim and imports the supplied records idempotently; it never resets existing account passwords.
6. Run `npm run dev`. Credentials are not included in the frontend bundle. Sign in with the seeded account.
7. Publish with `npm run build` and `npx -y firebase-tools@latest deploy --only hosting`.

All collections live below `users/{uid}` and require that UID plus a trusted admin claim. Customers can be edited but not created/deleted from the browser; orders and transactions are read-only. Product/supplier creation timestamps use the server clock. Calendar dates are Firestore timestamps and are converted to YYYY-MM-DD at the UI boundary.

## Verification

- `npm run build` — production bundle.
- `npm run format:check` — source formatting.
- `npm run test:ui` — translated component rendering.
- `npm run test:api` — isolated MongoDB API integration tests.
- `npm run test:browser` — Chrome, real isolated API, CRUD, session persistence, protected routes, valid HTML and 320/375/768/1440px layouts. Chrome must be installed.
- `npm run test:rules` — Firestore emulator tests for owner/admin isolation, invalid writes, immutable fields and read-only records. Requires Java 21+ on PATH.

Tests never connect to the production MongoDB database. Firebase rules tests use only the `demo-e-pharmacy` emulator project.

## Alternative Express/MongoDB setup

1. Install Node.js 22.12+ and run npm ci.
2. Set VITE_DATA_MODE=api in .env. Set JWT_SECRET to a randomly generated secret of at least 32 characters. Set ADMIN_PASSWORD to a unique password of 12-128 characters.
3. Start Docker Desktop, then run docker compose up -d mongo (or supply your MongoDB Atlas URI in MONGODB_URI).
4. Run npm run seed to create the administrator and import the supplied E-Pharmacy JSON data.
5. Run npm run dev:server in one terminal and npm run dev in another.
6. Log in using ADMIN_EMAIL and ADMIN_PASSWORD. The seed defaults to vendor@gmail.com / Clayton Santos for email/name; there is no hard-coded API password.

Never commit .env or secrets. ADMIN_PASSWORD is used only by the seed command. Re-running the seed does not overwrite an existing account password or existing imported records.

## Commands

| Command            | Purpose                                                    |
| ------------------ | ---------------------------------------------------------- |
| npm run dev        | Vite frontend; proxies /api to localhost:3000              |
| npm run dev:server | API with Node watch mode                                   |
| npm start          | Production API server                                      |
| npm run seed       | Idempotent source-data import                              |
| npm run test:api   | Integration tests against a temporary real MongoDB process |
| npm run build      | Frontend production build                                  |

The first API test run downloads MongoDB to the tool cache. Tests use a disposable database and never connect to MONGODB_URI.

## API contract

Successful login returns token, user and expiresIn. Send Authorization: Bearer TOKEN on all remaining endpoints except /api/health. Sessions expire after eight hours. Logout deletes the server session immediately, invalidating that token. Session tokens are kept in browser sessionStorage. A new login is required after expiry; refresh tokens are not implemented.

| Method | Route               | Result                                                              |
| ------ | ------------------- | ------------------------------------------------------------------- |
| POST   | /api/user/login     | Email/password login                                                |
| GET    | /api/user/user-info | Current administrator                                               |
| GET    | /api/user/logout    | Invalidate current session                                          |
| GET    | /api/dashboard      | Totals, last-30-day statistics, five recent customers, transactions |
| GET    | /api/orders         | Orders, filtering/sorting/pagination                                |
| GET    | /api/products       | Products and available categories                                   |
| POST   | /api/products       | Add product                                                         |
| PUT    | /api/products/:id   | Replace editable product fields                                     |
| DELETE | /api/products/:id   | Delete product, 204 response                                        |
| GET    | /api/suppliers      | Suppliers                                                           |
| POST   | /api/suppliers      | Add supplier                                                        |
| PUT    | /api/suppliers/:id  | Replace editable supplier fields                                    |
| GET    | /api/customers      | Customers                                                           |
| GET    | /api/customers/:id  | Customer, linked orders and transactions                            |
| PUT    | /api/customers/:id  | Update customer (required by frontend)                              |
| GET    | /api/health         | 200 when MongoDB is connected, otherwise 503                        |

List responses: { items, total, page, limit, totalPages }; products additionally include categories. Writes return { item }. Errors return { message } and optionally validation errors. Invalid input is 400, missing/expired authentication 401, forbidden origin/role 403, missing or unowned record 404, duplicate record 409 and unexpected failures 500.

List query parameters: q (or name), page (default 1), limit (default 20, maximum 100), sortBy and order=asc|desc. Products also accept category; orders/suppliers accept status. Default sort is newest createdAt first. Allowed sort fields:

- Products: name, price, stock, createdAt
- Suppliers: name, amount, deliveryDate, createdAt
- Customers: name, spent, registerDate, createdAt
- Orders: name, price, date, createdAt

Product body: name, category, stock (nonnegative integer), supplier, price (nonnegative number).
Supplier body: name, address, company, deliveryDate (YYYY-MM-DD), amount (nonnegative number), status (Active or Deactive).
Customer body: name, email, address, phone, registerDate (YYYY-MM-DD).
PUT requires all editable fields. Unknown body fields are rejected. Each database operation is scoped to the authenticated administrator; owner cannot be supplied by clients. Public registration is deliberately absent.

## Source-data normalization

The importer reads the supplied E-Pharmacy directory: 60 products, 5 suppliers, 88 customers, 25 orders and 12 income/expense records. Comma-separated amounts and currency prefixes become numbers, dates become ISO dates, suppliers becomes supplier/company, register_date becomes registerDate and order_date becomes date. Heart and Leg map to Medicine while sourceCategory preserves the original category. Shipped and Delivered statuses from the source are preserved.

Source transactions do not include dates, customer IDs or countries. Missing facts are not invented. Undated transactions are shown but excluded from last-30-day financial totals. Imported products/suppliers without creation dates use an epoch sentinel so import day is not presented as new activity. Customer/order dates retain the supplied historical dates. Orders are linked to a customer only when the source name matches exactly one customer. Unmatched orders remain in the order list but cannot be attributed to a customer history. Country is returned if available; source records currently omit it.

The pharmacy locations and reviews JSON files belong to storefront features outside the supplied admin endpoint scope and are not imported.

## Deployment

render.yaml defines a Render Node web service using npm ci, npm start and /api/health. It generates JWT_SECRET. Supply MONGODB_URI and CORS_ORIGINS (comma-separated exact frontend origins). TRUST_PROXY=1 supports Render's reverse proxy.

1. Create an Atlas database user and allow network access for the backend deployment.
2. Connect the repository in Render and create a Blueprint from render.yaml.
3. Configure the MongoDB URI and frontend origin. Keep ADMIN_PASSWORD out of frontend variables.
4. Run npm run seed once against the production URI from a trusted local terminal; then remove the seed password from that environment.
5. Deploy the frontend dist directory separately, with VITE_DATA_MODE=api and VITE_API_URL=https://YOUR-API.onrender.com/api set at build time. Configure the frontend host to rewrite SPA routes to index.html.
6. Check /api/health, login, a protected list, a write and logout on the live service.

Existing Express/MongoDB deployment: https://e-pharmacy-api-na5j.onrender.com. The health endpoint is `/api/health`; its `revision` identifies the deployed Render commit when available. Firebase Hosting is deployed separately from this service.

Official references: [Express error handling](https://expressjs.com/en/guide/error-handling/), [Mongoose validation](https://mongoosejs.com/docs/validation.html), [Render deployment](https://render.com/docs/deploy-node-express-app).
