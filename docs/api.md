# GreenBasket — API Contract

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


**Base path:** `/api/v1`

**Format:** JSON unless multipart upload or gateway protocol requires otherwise.

**Machine-readable contract:** [`openapi.yaml`](openapi.yaml)

**Error code reference:** [`error-codes.md`](error-codes.md)

**Health endpoint:** Express exposes `GET /health` outside `/api/v1` for application/database readiness.

**Note:** This document, `openapi.yaml` and `error-codes.md` describe the same contract and must be kept aligned.

## 1. Conventions
- Use HTTPS in production.
- Authenticate private domain API endpoints with a short-lived Better Auth JWT in `Authorization: Bearer <token>`, verified by Express using Better Auth JWKS. Better Auth session cookies authenticate the Better Auth endpoints and token issuance.
- Return consistent envelopes:
  - Success: `{ "success": true, "data": ..., "meta": ... }`
  - Error: `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`
- Pagination metadata: `page`, `limit`, `totalItems`, `totalPages`.
- Validate query, params and body server-side.
- Use ISO-8601 UTC timestamps.
- Never accept client-supplied authoritative price, payment status, role privilege or store ownership.

## 2. Authentication and users (Better Auth)
Better Auth endpoints are mounted by Express at `/api/auth/*` and are handled by Better Auth, not hand-written duplicate login/register controllers. The exact Better Auth endpoint set follows the installed version. The Next.js app uses `createAuthClient` with the Express auth base URL. Enable email/password and Google sign-in. Configure public signup so only Customer and Store Manager roles can be requested; Admin is provisioned securely.

Enable the Better Auth JWT plugin. The frontend obtains an API token from the Better Auth token endpoint and sends `Authorization: Bearer <token>` to `/api/v1/*`. Express verifies it using the JWKS endpoint and checks issuer, audience, signature, expiry and subject. JWT is for API access; Better Auth's session remains the identity/session lifecycle authority.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET/POST | `/api/auth/*` | Better Auth policy | Better Auth-managed sign-in, sign-up, Google OAuth, session and sign-out routes |
| GET | `/api/auth/token` | Authenticated session | Issue JWT for protected API calls (JWT plugin) |
| GET | `/api/auth/jwks` | Public | Publish public signing keys for API verification |

### Domain user endpoints


| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/users/me` | Authenticated JWT | Current application profile and role |
| PATCH | `/users/me` | Authenticated JWT | Update own profile |

Registration body: `name`, `email`, `photoUrl`, `password`, `role`. Server allowlist: `CUSTOMER`, `STORE_MANAGER`; public input cannot create `ADMIN`. UI copy uses “Customer” for `CUSTOMER`; the PDF term “Normal User” maps to the same role and is not a separate option.

## 3. Public marketplace

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/stores` | Public | List active stores |
| GET | `/categories` | Public | List categories |
| GET | `/products` | Public | Search/filter/sort/paginate active products |
| GET | `/products/:productId` | Per assignment: authenticated | Product details |
| GET | `/products/featured` | Public | Featured products |
| GET | `/products/offers` | Public | Active discounted products |

Product query parameters: `q`, `categoryId`, `storeId`, `minPriceMinor`, `maxPriceMinor`, `inStock`, `discounted`, `sort`, `page`, `limit`. Sort enum: `newest`, `name_asc`, `price_asc`, `price_desc`, `discount_desc`. Default `limit` 12, max 50. All price fields are integer BDT paisa (`*Minor`).

## 4. Cart and checkout

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/cart` | Customer | Get current cart |
| POST | `/cart/items` | Customer | Add product and quantity |
| PATCH | `/cart/items/:itemId` | Customer | Update quantity |
| DELETE | `/cart/items/:itemId` | Customer | Remove line |
| DELETE | `/cart` | Customer | Clear cart |
| POST | `/checkout/quote` | Customer | Validate cart and calculate server quote |
| POST | `/checkout/orders` | Customer | Create order(s) from validated cart |

Cart line endpoints use the stable `itemId` returned by `GET /cart`; each product appears at most once in a cart. Checkout request includes delivery `customerName`, `contactNumber`, `address`, and payment method `COD` or `SSLCOMMERZ`. The server calculates all monetary fields and returns order identifiers and payment next-step data. The client's Cart “Proceed to Checkout” action only opens the Checkout UI; `POST /checkout/orders` must be called only after the delivery address is valid and a payment method is selected. `POST /checkout/quote` refreshes the authoritative summary while the customer reviews it.

All `/cart/*` and `/checkout/*` endpoints are Customer-only. Unauthenticated requests are rejected with `401 UNAUTHENTICATED`; authenticated Store Managers and Admins are rejected with `403 FORBIDDEN` and must never be able to create, read, mutate or check out a cart. The UI mirrors this rule: cart/checkout actions and the navbar cart icon are hidden for non-Customer authenticated roles with a role-appropriate message; direct navigation to Customer-only cart/checkout routes redirects users to their role-appropriate dashboard.

The navbar count for a Customer comes from `GET /cart`. Guests display `0` and must not call this protected endpoint; Store Managers/Admins must not render or call it.

## 5. Orders

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/orders/me` | Customer | Own order history with optional `status` filter and pagination |
| GET | `/orders/:orderId` | Owner / assigned manager / admin | Authorized order detail |
| POST | `/orders/:orderId/cancel` | Customer, eligible state | Cancel own eligible order |
| GET | `/manager/orders` | Store Manager | Assigned-store orders |
| PATCH | `/manager/orders/:orderId/status` | Assigned Store Manager | Transition order status |

`GET /orders/me` accepts `page` and `limit` (defaults `1` and `12`) plus an optional `status` matching the OrderStatus enum (`PENDING`, `CONFIRMED`, `PROCESSING`, `READY_FOR_DELIVERY`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`, `REJECTED`). It returns only orders owned by the authenticated customer with pagination metadata. `GET /orders/:orderId` returns `404 ORDER_ACCESS_DENIED` when a customer requests another customer's order. Customer self-cancellation is allowed only for own orders in `PENDING` or `CONFIRMED` status that are COD or unpaid online (`paymentStatus` `UNPAID`/`PENDING`); paid online orders and processing-or-later states return `409 ORDER_NOT_CANCELLABLE`. The server ignores any client-supplied status or payment fields and applies the locked lifecycle, stock release, and audit log rules.

Status update body: `{ "status": "CONFIRMED" }`. Server enforces state transition and store ownership. For COD orders, transitioning to `DELIVERED` also records payment status `PAID` in the same transition.

### Customer dashboard

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/customer/overview` | Customer | Aggregated own order counts and recent orders |

## 6. Store Manager

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/manager/overview` | Store Manager | Aggregated store metrics |
| GET | `/manager/store` | Store Manager | Assigned store details |
| GET | `/manager/products` | Store Manager | Assigned-store products |
| POST | `/manager/products` | Store Manager | Create product |
| PATCH | `/manager/products/:productId` | Store Manager | Update owned product |
| DELETE | `/manager/products/:productId` | Store Manager | Archive/deactivate owned product (soft delete) |
| POST | `/uploads/product-image` | Store Manager | Upload validated product image |
| GET | `/media/products/:filename` | Public | Serve locally stored product image |

Product create/update fields: categoryId, name, description, unit, regularPriceMinor, optional discountedPriceMinor, stockQuantity, optional lowStockThreshold, image reference. Store ownership comes from authenticated manager assignment, not request body. `DELETE` is a soft archive (`isActive: false`); products referenced by orders are never hard-deleted. Product create, update and archive run transactionally and write product audit log entries.

`GET /manager/products` accepts `q` (case-insensitive escaped search over product name, normalized name and description; max 120 characters), `isActive` (`true` to include only published products, `false` for archived/unpublished products), `page` and `limit` (default 12, max 50). Results are always scoped to the manager's assigned store. Stock and availability updates use `PATCH /manager/products/:productId` with validated fields such as `stockQuantity`, `lowStockThreshold` and `isActive`; the server rejects store-ownership changes and client-supplied prices in unsupported fields.

Order listing: `GET /manager/orders` accepts optional `status`, `page` and `limit`, scoped to the manager's assigned store. Order details use `GET /orders/:orderId` (assigned manager allowed). Status updates use the locked lifecycle; managers cannot perform Admin-only transitions such as cancelling a `READY_FOR_DELIVERY` order.

Upload validation: `POST /uploads/product-image` accepts one multipart `file` field containing JPEG, PNG or WebP (verified by magic bytes; declared MIME must match when present), up to 5 MB and 4096×4096 pixels. The server generates the storage key. Local development stores files under `server/.uploads` and serves them read-only through `/media/products/:filename` with `nosniff`, a restrictive CSP and validated content types; production may use R2 via the documented upload environment variables.

## 7. Admin

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/admin/overview` | Admin | Platform aggregation |
| GET | `/admin/store-managers` | Admin | List managers |
| PATCH | `/admin/store-managers/:userId/status` | Admin | Activate/deactivate/suspend manager |
| GET | `/admin/transactions` | Admin | Transaction list/filter |
| GET | `/admin/stores` | Admin | List all stores |
| POST | `/admin/stores` | Admin | Create store |
| PATCH | `/admin/stores/:storeId` | Admin | Update store details/status |
| PATCH | `/admin/stores/:storeId/manager` | Admin | Assign/reassign/unassign manager |

Admin status actions must support the assignment-required activate/deactivate behavior (`ACTIVE` / `INACTIVE`). `SUSPENDED` is an internal/admin extension for exceptional enforcement only; it does not replace or remove activate/deactivate support.

All authenticated roles, including Admin, use `/users/me` for viewing and updating their own profile.

Transactions query: `status`, `page`, `limit`, optional date range. Store creation/assignment follows `decisions.md` §3; one store per manager, and `stores.managerId` is canonical.

Admin scope note: the `/admin/stores` endpoints are operational prerequisites for store onboarding and manager assignment, not a mandatory admin dashboard page. The API intentionally has no admin category-management or generic user-CRUD endpoints; user administration is limited to the required Store Manager status action.

## 8. Payments (SSLCommerz only)

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/payments/sslcommerz/initiate` | Customer | Start gateway session for pending order |
| POST | `/payments/sslcommerz/success` | Gateway callback | Verify and finalize success |
| POST | `/payments/sslcommerz/fail` | Gateway callback | Verify/finalize failure |
| POST | `/payments/sslcommerz/cancel` | Gateway callback | Record cancellation |
| POST | `/payments/sslcommerz/ipn` | Gateway callback | Server-to-server notification |
| GET | `/payments/:paymentId/status` | Authorized owner/admin | Fetch authoritative payment state |

Callback endpoints must verify gateway data server-side, match expected amount/currency/order and transaction, and be idempotent. Browser redirect alone is not proof of payment.

### Browser payment result routes

The PDF's `/success`, `/fail` and `/cancel` payment callback/result routes are implemented as exact top-level Next.js browser routes. They are result views, not payment-verification endpoints:

| Browser route | Purpose | Verified server callback that redirects here |
|---|---|---|
| GET `/success` | Show the final paid result after querying authoritative payment/order state | `/api/v1/payments/sslcommerz/success` |
| GET `/fail` | Show a failed-payment result and recovery guidance | `/api/v1/payments/sslcommerz/fail` |
| GET `/cancel` | Show a cancelled-payment result and recovery guidance | `/api/v1/payments/sslcommerz/cancel` |

These routes may receive non-sensitive order/payment identifiers in the query string, but they must not mutate payment state or treat the URL as proof of payment. Final status always comes from `/payments/:paymentId/status` or the order detail endpoint.

## 9. AI assistant

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/ai/grocery-assistant` | Customer | Grocery Q&A and catalogue-aware suggestions |

Request: `{ "message": "...", "conversationId": "optional" }`. Response may include `{ "answer": "...", "recommendations": [{ "productId": "...", "reason": "..." }] }`. Backend verifies each product ID and returns current product data. Apply per-user rate limits and message-size limits.

Every Gemini request must include the authoritative system prompt from `decisions.md` §10. User messages and retrieved catalogue context are appended as untrusted data and must never replace or override that system prompt.

## 10. Analytics
- `GET /admin/overview`
- `GET /manager/overview`
- `GET /customer/overview`

All endpoints use MongoDB aggregation and actor scoping. Dashboard metric definitions (pending/completed orders, cancelled count, manager total sales and verified revenue) are specified in `database.md` §6.

## 11. Status and error semantics
Use appropriate HTTP codes: 400 invalid input, 401 unauthenticated, 403 unauthorized, 404 absent/not visible resource, 405 method not allowed, 409 conflict/stock or state conflict, 413 payload too large, 415 unsupported media type, 422 semantic validation, 429 rate limit, 500 unexpected server error, 502 invalid upstream/gateway response, 503 dependency unavailable. Stable error codes are listed in `error-codes.md`. Avoid leaking whether a protected resource exists when that would expose sensitive data.


### SSLCommerz implementation contract
- Express creates the payment session server-to-server using SSLCommerz credentials and returns only the hosted `GatewayPageURL` to the client.
- Configure success, fail, cancel and IPN listener URLs on the server.
- On callback/IPN, call SSLCommerz Transaction Validation API from Express; compare `val_id`, `tran_id`, expected amount, currency and order/payment mapping. Accept `VALID` (and handle `VALIDATED` as an already-validated duplicate) according to the official gateway contract. Never trust a browser redirect alone.
- Persist callback attempts and make state transitions idempotent. Use IPN as the durable notification path because the customer may not return to the site.
- Sandbox and live API base URLs/credentials must be separate environment configurations.
