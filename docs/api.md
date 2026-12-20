# GreenBasket — API Contract

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


**Base path suggestion:** `/api/v1`  
**Format:** JSON unless multipart upload or gateway protocol requires otherwise.  
**Note:** This is a proposed API contract derived from the assignment; exact route naming may be adjusted consistently.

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

Registration body: `name`, `email`, `photoUrl`, `password`, `role`. Server allowlist: `CUSTOMER`, `STORE_MANAGER`; public input cannot create `ADMIN`.

## 3. Public marketplace

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/stores` | Public | List active stores |
| GET | `/categories` | Public | List categories |
| GET | `/products` | Public | Search/filter/sort/paginate active products |
| GET | `/products/:productId` | Per assignment: authenticated | Product details |
| GET | `/products/featured` | Public | Featured products |
| GET | `/products/offers` | Public | Active discounted products |

Suggested product query parameters: `q`, `categoryId`, `storeId`, `minPrice`, `maxPrice`, `inStock`, `discounted`, `sort`, `page`, `limit`. Whitelist sort fields and cap `limit`.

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

Checkout request includes delivery `customerName`, `contactNumber`, `address`, and payment method `COD` or `SSLCOMMERZ`. The server calculates all monetary fields and returns order identifiers and payment next-step data.

## 5. Orders

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/orders/me` | Customer | Own order history |
| GET | `/orders/:orderId` | Owner / assigned manager / admin | Authorized order detail |
| POST | `/orders/:orderId/cancel` | Customer, eligible state | Cancel own eligible order |
| GET | `/manager/orders` | Store Manager | Assigned-store orders |
| PATCH | `/manager/orders/:orderId/status` | Assigned Store Manager | Transition order status |

Status update body: `{ "status": "CONFIRMED" }`. Server enforces state transition and store ownership.

## 6. Store Manager

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/manager/overview` | Store Manager | Aggregated store metrics |
| GET | `/manager/store` | Store Manager | Assigned store details |
| GET | `/manager/products` | Store Manager | Assigned-store products |
| POST | `/manager/products` | Store Manager | Create product |
| PATCH | `/manager/products/:productId` | Store Manager | Update owned product |
| DELETE | `/manager/products/:productId` | Store Manager | Delete/archive owned product |
| POST | `/uploads/product-image` | Store Manager | Upload validated product image |

Product create/update fields: category, name, description, unit, regularPrice, optional discountedPrice, stockQuantity, image reference. Store ownership comes from authenticated manager assignment, not request body.

## 7. Admin

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/admin/overview` | Admin | Platform aggregation |
| GET | `/admin/store-managers` | Admin | List managers |
| PATCH | `/admin/store-managers/:userId/status` | Admin | Activate/deactivate manager |
| GET | `/admin/transactions` | Admin | Transaction list/filter |
| GET | `/admin/profile` | Admin | Admin profile |
| PATCH | `/admin/profile` | Admin | Update admin profile |

Transactions query: `status`, `page`, `limit`, optional date range. Store creation/assignment endpoints may be added because store assignment is a prerequisite, though the PDF does not prescribe their exact interface.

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

## 9. AI assistant

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | `/ai/grocery-assistant` | Customer | Grocery Q&A and catalogue-aware suggestions |

Request: `{ "message": "...", "conversationId": "optional" }`. Response may include `{ "answer": "...", "recommendations": [{ "productId": "...", "reason": "..." }] }`. Backend verifies each product ID and returns current product data. Apply per-user rate limits and message-size limits.

## 10. Analytics
- `GET /admin/overview`
- `GET /manager/overview`
- `GET /customer/overview`

All endpoints use MongoDB aggregation and actor scoping. Revenue must include only successful/verified payments, with documented treatment of refunds if implemented.

## 11. Status and error semantics
Use appropriate HTTP codes: 400 invalid input, 401 unauthenticated, 403 unauthorized, 404 absent/not visible resource, 409 conflict/stock or state conflict, 422 semantic validation, 429 rate limit, 500 unexpected server error, 503 dependency unavailable. Avoid leaking whether a protected resource exists when that would expose sensitive data.


### SSLCommerz implementation contract
- Express creates the payment session server-to-server using SSLCommerz credentials and returns only the hosted `GatewayPageURL` to the client.
- Configure success, fail, cancel and IPN listener URLs on the server.
- On callback/IPN, call SSLCommerz Transaction Validation API from Express; compare `val_id`, `tran_id`, expected amount, currency and order/payment mapping. Accept `VALID` (and handle `VALIDATED` as an already-validated duplicate) according to the official gateway contract. Never trust a browser redirect alone.
- Persist callback attempts and make state transitions idempotent. Use IPN as the durable notification path because the customer may not return to the site.
- Sandbox and live API base URLs/credentials must be separate environment configurations.
