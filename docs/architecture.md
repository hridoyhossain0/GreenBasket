# GreenBasket — System Architecture

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Architecture goals
- Clear separation between client, API server, domain/business rules and persistence.
- Enforce role and store ownership at the server boundary.
- Keep payment and Gemini secrets server-side.
- Make order/payment state transitions auditable and idempotent.
- Support assignment requirements without introducing unnecessary infrastructure.

## 2. High-level topology

```text
Browser (Client)
  ├── Public marketplace pages
  ├── Customer / Manager / Admin dashboards
  ├── Auth state + cart UI
  └── AI chat UI
        |
        | HTTPS / JSON / multipart upload
        v
Application Server (API)
  ├── Authentication & session middleware
  ├── Role / resource authorization
  ├── Request validation
  ├── Product / Store / Cart / Order services
  ├── Payment orchestration (SSLCommerz)
  ├── Gemini assistant service
  ├── Analytics aggregation services
  └── Error handling / logging
        |
        +------ MongoDB
        |
        +------ Image/object storage (provider to be selected)
        |
        +------ SSLCommerz
        |
        +------ Google Gemini API
```

## 3. Fixed technology boundaries
- `client/`: Next.js App Router + TypeScript.
- `server/`: Express.js + TypeScript; owns business REST API and Better Auth endpoints.
- Authentication: Better Auth + official MongoDB adapter + JWT plugin.
- Persistence: MongoDB Atlas + `mongodb` Native Driver. No ORM/ODM for application data.
- Payment: SSLCommerz only.
- AI: Gemini API called only from Express.

Better Auth's adapter is required for Better Auth's own user/session/account/verification/JWKS persistence; it does not authorize adding Prisma, Mongoose or another ORM/ODM to the project. Domain repositories use `MongoClient`, `Db`, `Collection` and native aggregation pipelines directly.

## 3.1 Suggested supporting libraries
- `better-auth` and the currently documented Better Auth MongoDB adapter package.
- `mongodb` for application repositories.
- `jose` for Express-side JWT verification against JWKS.
- Express middleware for CORS, security headers, rate limiting, multipart uploads and validation as selected during implementation.

## 3.2 Suggested technology boundaries
The assignment explicitly requires MongoDB and Gemini, and allows Better Auth with the JWT plugin. Exact framework choices are implementation decisions. A practical implementation can use:
- Client: Next.js App Router with TypeScript.
- Server: Express.js on Node.js with TypeScript.
- Database: MongoDB Atlas using the official MongoDB Node.js Native Driver; no ORM or ODM.
- Authentication: Better Auth with the JWT plugin/session implementation.
- Validation: shared schema library or server-owned validation schemas.
- Motion: Framer Motion / Motion.
- Payment: SSLCommerz only.
- AI: Google Gemini API.
- Image storage: managed object storage; avoid storing large binary images directly in product documents.

Do not interpret this suggested stack as a requirement stated by the PDF.

## 4. Authentication deployment boundary
Better Auth is instantiated once in the Express server and uses the MongoDB adapter against the same MongoDB Atlas deployment. Mount the Better Auth catch-all handler at `/api/auth/*` in Express **before** `express.json()`/body-parsing middleware, following the current Better Auth Express integration instructions. Next.js uses the Better Auth client pointed at the Express auth origin.

Enable Better Auth email/password and Google social login, plus the JWT plugin. The browser signs in through Better Auth; when calling protected domain APIs it obtains a JWT from the Better Auth token endpoint and sends `Authorization: Bearer <token>`. Express verifies signature, `kid`, issuer, audience and expiry against Better Auth's JWKS using `jose`, then loads/validates the current user and account status as required for sensitive operations. Keep role and assigned-store authorization in Express; never trust role/store claims without checking that they remain current for privileged actions. JWTs do not replace Better Auth's session lifecycle or server-side revocation policy.

Use the official Better Auth MongoDB adapter package documented for the installed release (currently documented as `@better-auth/mongo-adapter`) for Better Auth-owned auth collections. Use the `mongodb` package directly for GreenBasket repositories. This is not an ORM/ODM architecture.

Recommended deployment: expose a same-site API/auth origin or reverse-proxy `/api/*` through the Next.js domain to Express. If cross-origin, configure exact trusted origins, CORS credentials/cookies, and SameSite/Secure settings deliberately.

## 5. Backend module boundaries
- `auth`: registration, login, OAuth callback, logout, session/current-user, password reset.
- `users`: profile and account status.
- `stores`: store records, manager assignment and store status.
- `categories`: category listing/administration.
- `products`: CRUD, availability, search, filters, pagination.
- `cart`: cart read/update/remove and price preview.
- `orders`: checkout, order history, cancellation and lifecycle transitions.
- `payments`: gateway session, callbacks/IPN, transaction history and verification.
- `analytics`: role-specific MongoDB aggregation.
- `ai-assistant`: Gemini prompt orchestration and catalogue grounding.
- `uploads`: image upload validation and storage integration.
- `health`: readiness/liveness checks.

Each module should own its route/controller, validation, service and repository/data-access concerns as appropriate. Avoid giant route files and business logic in controllers.

## 6. Data flow and trust boundaries
- Client input is untrusted, including role, store ID, prices, discount, payment status and order status.
- Server derives authenticated user and assigned store from verified session/database state.
- Product price, discount, delivery charge, stock and payable total are recomputed server-side.
- Payment success is accepted only after gateway verification.
- Gemini output is untrusted text; render safely and validate any structured product IDs against catalogue records.
- Uploaded files are untrusted; validate MIME/type, size and content and store outside executable web roots.

## 7. Multi-store order model
The PDF describes orders being received by the selected Store Manager but does not explicitly define whether one cart can contain products from multiple stores. Recommended simplest policy: restrict a cart/checkout to one store per order, or split a multi-store checkout into one child order per store under a checkout group. Decide before schema implementation. The API and database documents describe a model that can support store-scoped order items.

## 8. Inventory consistency
Choose a single stock policy:
- Reserve stock during order creation with atomic conditional updates; release on expiry/cancel/failure; or
- Decrement only when order is confirmed/paid, with clear oversell handling.

Use atomic conditional updates or transactions where supported. Prevent `availableStock` from going negative. Payment callbacks and order creation must be idempotent.

## 9. Analytics
Use MongoDB aggregation pipelines for admin, manager and customer dashboards:
- Admin: counts by role, stores, products, orders by status, successful payment revenue.
- Manager: assigned-store product stock bands, order counts and sales.
- Customer: own order counts by status and recent orders.
All pipelines must scope data to the authenticated actor before grouping.

## 10. Reliability and observability
- Central error handler with stable error codes and request correlation ID.
- Structured logs; redact credentials, tokens, payment secrets and personal data.
- Health/readiness endpoint checks application and database availability.
- Timeouts and bounded retries for external services; never blindly retry payment creation.
- Idempotency keys for checkout/payment initiation where appropriate.
- Metrics for API latency, error rates, payment outcomes and Gemini quota/errors.
- Backups and restore procedure for MongoDB.

## 11. Architecture decisions to record
Before coding, confirm: framework/runtime versions, auth choice, cookie/token model, MongoDB deployment/transactions, image storage provider, SSLCommerz sandbox/live credentials, multi-store cart policy, inventory reservation policy, delivery fee rules, low-stock threshold and store assignment workflow.
