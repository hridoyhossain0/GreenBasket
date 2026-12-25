# GreenBasket — Local Setup Guide

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


This document defines the setup contract. `client/` and `server/` are intentionally empty in this documentation-first delivery; no application code or package manifests are included yet.

## 1. Fixed stack and prerequisites
- Next.js App Router + TypeScript (`client/`).
- Express.js + TypeScript + ESM (`server/`).
- Better Auth with its MongoDB adapter and JWT plugin.
- MongoDB Atlas; official `mongodb` Node.js driver. No ORM/ODM.
- SSLCommerz sandbox merchant account; Google AI Studio Gemini API key.

Install Node.js 22 LTS, Git and npm (locked in `decisions.md`).

## 1.1 Prerequisites
Install supported versions of:
- Node.js 22 LTS and npm with committed `package-lock.json` files.
- Git.
- MongoDB local replica set or MongoDB Atlas project.
- Google AI Studio Gemini API key.
- SSLCommerz sandbox credentials for payment development.
- Image/object storage account or local development storage.
- Modern browser.

Record exact versions in the implementation README after stack selection.

## 2. Repository layout
```text
GreenBasket/
├── client/       # frontend implementation will be added later
├── server/       # backend implementation will be added later
├── docs/         # project specifications
└── README.md
```

## 3. Configuration plan

### Server environment
Create `server/.env` locally (never commit it). Expected variables, subject to selected framework:
```dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:3000
SERVER_PUBLIC_URL=http://localhost:5000
MONGODB_URI=mongodb+srv://<db-user>:<password>@<cluster-host>/greenbasket?retryWrites=true&w=majority
MONGODB_DATABASE=greenbasket
BETTER_AUTH_SECRET=replace-with-at-least-32-characters-of-high-entropy-secret
BETTER_AUTH_URL=http://localhost:5000
BETTER_AUTH_TRUSTED_ORIGINS=http://localhost:3000
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GEMINI_API_KEY=
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false
UPLOAD_PROVIDER=local
UPLOAD_DIR=.uploads
UPLOAD_BUCKET=
UPLOAD_ACCESS_KEY=
UPLOAD_SECRET_KEY=
UPLOAD_ENDPOINT=
UPLOAD_PUBLIC_BASE_URL=
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASSWORD=
EMAIL_FROM=
DELIVERY_FEE_MINOR=6000
FREE_DELIVERY_THRESHOLD_MINOR=100000
PAYMENT_PENDING_TIMEOUT_MINUTES=30
GEMINI_MODEL=
```
Do not copy real credentials into documentation, screenshots, client variables or Git.

### Client environment
Create `client/.env.local` only for public settings:
```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_AUTH_BASE_URL=http://localhost:5000
```
Only variables intentionally prefixed for browser exposure may be public. Never put Gemini, MongoDB, SSLCommerz password or auth signing secrets here.

## 4. MongoDB preparation
- Create a MongoDB Atlas cluster/database and least-privilege application user. Store the SRV connection string in the server environment only.
- Atlas replica sets support transactions; use a replica-set-capable Atlas deployment for checkout/payment/inventory transactions. A local standalone MongoDB instance is not an equivalent transaction test environment.
- Restrict Atlas network access to required deployment origins/IPs.
- Create collections and indexes from `database.md`.
- Seed categories, initial stores and an Admin account using a secure one-time seed procedure.
- Never seed a publicly known production password.

## 5. Third-party setup
- Google OAuth: configure authorized origins and callback URL for local and production.
- Gemini: generate API key in Google AI Studio; store only on server.
- SSLCommerz: configure sandbox store credentials and exact success/fail/cancel/IPN URLs; verify with official gateway documentation.
- Image storage: configure private write credentials and safe public/read delivery policy.

## 6. Recommended implementation order
1. Initialize manifests with pinned versions and npm per `decisions.md`.
2. Implement server configuration, database connection, health route and error handling.
3. Implement auth and role/resource authorization.
4. Implement stores/categories/products and seed data.
5. Implement shop search/filter/pagination.
6. Implement cart, quote, checkout and inventory consistency.
7. Implement orders and manager workflow.
8. Implement payment gateway and callback verification.
9. Implement dashboard aggregation and admin controls.
10. Implement Gemini assistant.
11. Build client design system, public pages, auth and role dashboards.
12. Integrate, test, deploy and verify all deep links/payment callbacks.

## 7. Run and verify (once code exists)
Use the scripts defined by the eventual package manifests, for example:
- install dependencies from repository root or each workspace as selected;
- start MongoDB;
- start API and client in development;
- run lint, typecheck and test suites;
- verify `/health`, Better Auth session/token endpoints under `/api/auth/*`, and `/api/v1/users/me` behavior.

Do not invent or rely on npm scripts until the actual package manifests have been created.

## 8. Git workflow
- Use descriptive, atomic commits.
- Assignment minimum: at least 20 meaningful client commits and 12 meaningful server commits.
- Keep client and server commit histories distinguishable if separate repositories are required by submission instructions.
- Never pad the history with empty or misleading commits.
