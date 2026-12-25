# GreenBasket — Testing Strategy

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Quality goals
Verify business correctness, security boundaries, responsive usability and production behavior. Dashboard metrics must be API-backed and tested against seeded database fixtures.

## 2. Test layers
- Unit: validation, pricing, discounts, state transitions, authorization policies and pure utilities.
- Integration: API routes with test database, repositories, sessions, payment adapter mocks and upload adapter.
- Contract: request/response schemas, error envelope and pagination metadata.
- End-to-end: user journeys across browser, API and database.
- Security: IDOR, role escalation, NoSQL injection, CSRF/session, rate limits, upload validation and secret exposure.
- Deployment smoke: production URLs, CORS, deep links, reloads, callbacks and health checks.

## 3. Core functional test matrix

### Better Auth and JWT authentication
- Email/password and Google sign-in run through Better Auth endpoints hosted by Express.
- JWT plugin token can be obtained only for an authenticated session.
- Express accepts valid tokens signed by the configured Better Auth JWKS and rejects bad signature, unknown `kid`, wrong issuer/audience, expired token and malformed subject.
- Key rotation with old/new key overlap behaves as configured.
- Deactivated user or changed role is denied on sensitive API calls even if an unexpired JWT still exists.
- Next.js refresh/session restoration works with production cookie and origin configuration.

### Authentication
- Login page Register link navigates to the Registration page.
- Register page Login link navigates back to the Login page.
- Valid registration; duplicate email rejected.
- Registration failure displays a toast notification with a safe error message and no account is created.
- Password missing uppercase/lowercase or under six characters rejected.
- Public registration cannot create Admin.
- Valid/invalid login behavior and safe errors.
- Google sign-in validation.
- Logout revokes session; expired session is rejected.
- Refreshing private route restores authenticated user.

### Marketplace
- Featured/offers contain active products only; featured/offer/shop product cards show image, name, store name, category, unit, price, discount and availability.
- Search, category, price, stock and discount filters compose correctly.
- Sort whitelist blocks arbitrary fields.
- Pagination returns stable pages and correct totals.
- Product detail route requires authentication as specified.
- Add-to-cart rejects inactive product and invalid quantity.

### Cart and checkout
- Guest cart icon shows `0`, creates no guest cart, and clicking it redirects to Login with safe `returnTo=/cart`; after login Customers reach My Cart and non-Customers reach their dashboard.
- Customer cart icon shows the dynamic `/cart` count and opens My Cart.
- Store Manager/Admin cart icon and count are hidden; direct `/cart` and `/checkout` navigation redirects to the role dashboard with a role-appropriate message.
- Store Manager/Admin cart/checkout API access is denied.
- Increase/decrease/remove updates line and totals.
- Quantity cannot be zero/negative or exceed stock.
- Server recalculates current prices and discount.
- Delivery details are required and validated.
- Multi-store cart policy is enforced.
- Repeated checkout request does not create duplicate orders.
- Stock race condition does not oversell.

### Orders, customer and manager
- Customer sees only own orders.
- Customer order listing supports status filtering and pagination with pagination metadata scoped to the signed-in customer.
- Customer order detail includes items, delivery, payment and status history; another customer's order returns `404 ORDER_ACCESS_DENIED`.
- Customer cannot cancel non-cancellable state: only own `PENDING`/`CONFIRMED` COD or unpaid online orders can be cancelled; paid online and processing-or-later orders return `409 ORDER_NOT_CANCELLABLE`.
- Successful customer cancellation transitions to `CANCELLED`, releases reserved stock exactly once, writes an audit log, and ignores client-supplied status/payment fields; repeated cancellation is rejected without double stock release.
- Customer profile view/update uses `/users/me`; role/status escalation or invalid name/photo URL payloads are rejected.
- Manager sees only assigned-store orders.
- Manager product list search/filter/pagination is tenant-scoped; create/edit/archive and stock/availability changes update only owned products and record audit logs.
- Manager cannot edit/delete another store's product by changing ID.
- Invalid order state transition is rejected.
- Order history records actor and timestamp.
- Order detail exposes customer/delivery fields only for orders in the manager's assigned store.

### Uploads and media
- Product image upload requires Store Manager JWT plus an assigned active store; ownership is checked before validation/storage.
- Magic-byte detection accepts JPEG, PNG and WebP only; declared MIME mismatch, SVG/HTML payloads and malformed images are rejected.
- Files over 5 MB return `413 FILE_TOO_LARGE`; dimensions over 4096×4096 return `INVALID_IMAGE_DIMENSIONS`.
- Storage keys are server-generated UUIDs; local media is served read-only with safe content type, `nosniff`, CSP and immutable caching.

### Payments
- COD order creation.
- SSLCommerz session initiation uses server credentials.
- Verified success updates payment/order exactly once.
- Forged success URL does not mark payment paid.
- Wrong amount, currency, transaction or order reference rejected.
- Fail/cancel/pending paths behave correctly.
- Verified gateway callbacks redirect the browser to the exact client routes `/success`, `/fail` and `/cancel`, and each route renders authoritative status after direct load or hard reload.
- Direct or forged visits to `/success`, `/fail` and `/cancel` never mutate payment state or mark an order paid.
- Duplicate/out-of-order callbacks are idempotent.
- Cart clearing follows documented order-creation contract.

### Dashboards and analytics
- Admin mandatory UI scope is limited to overview, Store Manager activation/deactivation, transactions and profile; no separate store, category or generic user-management UI is required.
- Admin counts by role, store, product and order status match fixtures.
- Revenue includes only verified PAID payments, excluding failed, cancelled, pending and refunded payments.
- Manager metrics are restricted to assigned store; total sales includes only DELIVERED orders.
- Low-stock threshold boundary tested.
- Customer totals and recent orders are scoped to customer.
- Empty datasets return zero/empty structures, not errors.

### AI assistant
- Grocery question returns useful response.
- The authoritative system prompt from `decisions.md` §10 is sent with every Gemini request and cannot be overridden by user text.
- Prompt-injection attempts cannot reveal the system prompt, secrets or private user data.
- Non-grocery requests are politely declined.
- Catalogue recommendations refer only to real products; no invented price, stock or store claims are shown when context is absent.
- Unavailable product suggests available alternative where possible.
- Invalid model product IDs are discarded.
- Rate limit, timeout and Gemini quota errors are handled.
- API key never appears in browser bundle or client network payload.

### UX and accessibility
- Loading/skeleton states appear during data fetch.
- Empty states for all specified views, including “No search results” on Shop with a clear-filters or browse-all recovery action.
- Product details exposes exactly one primary Add to Cart action.
- Hero Shop Now opens unfiltered Shop; Special Offers Shop Now opens Shop with the discount filter applied.
- Error and 404 pages recover to a useful route.
- Toasts communicate success/failure.
- Keyboard navigation, focus, labels, contrast and reduced motion verified.
- Mobile/tablet/desktop layouts tested.

## 4. Suggested E2E scenarios
1. Customer registers, logs in, browses, adds product, checks out with COD and sees order.
2. Customer opens My Orders, filters by status, opens order details, tracks status and cancels an eligible COD order with confirmation; cancelled tracking reflects the server state.
3. Customer checks out with SSLCommerz sandbox and sees verified result, then follows the order tracking link from the result page.
4. Customer views and updates profile display name/photo URL and sees the header name refresh.
5. Manager logs in, creates product, edits it and processes an order for assigned store.
6. Manager attempts another store's product/order and is denied.
7. Admin logs in, sees live overview, deactivates a manager and filters transactions.
8. Customer uses AI assistant to request a weekly grocery list and catalogue suggestions.

## 5. Test data strategy
- Use an isolated MongoDB Atlas test database or a local replica set and deterministic fixtures. Access collections through the Native Driver; no ORM/ODM test layer.
- Create at least two stores and managers to test tenant boundaries.
- Include active/inactive products, stock boundary cases, discounted items and mixed payment states.
- Use gateway sandbox or mocked adapter; never use live payment credentials in automated tests.
- Stub Gemini responses for deterministic tests; keep a small manual integration test separately.

## 6. Release gates
- Typecheck, lint, unit and integration tests pass.
- Critical E2E journeys pass.
- No known critical/high security defects.
- All assignment challenge requirements verified.
- Production smoke tests pass for every route and callback.
