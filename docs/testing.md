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
- Valid registration; duplicate email rejected.
- Password missing uppercase/lowercase or under six characters rejected.
- Public registration cannot create Admin.
- Valid/invalid login behavior and safe errors.
- Google sign-in validation.
- Logout revokes session; expired session is rejected.
- Refreshing private route restores authenticated user.

### Marketplace
- Featured/offers contain active products only.
- Search, category, price, stock and discount filters compose correctly.
- Sort whitelist blocks arbitrary fields.
- Pagination returns stable pages and correct totals.
- Product detail route requires authentication as specified.
- Add-to-cart rejects inactive product and invalid quantity.

### Cart and checkout
- Logged-out cart/checkout access redirects to Login with a safe return destination.
- Store Manager/Admin cart/checkout access is denied by the API and hidden/disabled in the UI with a role-appropriate message.
- Increase/decrease/remove updates line and totals.
- Quantity cannot be zero/negative or exceed stock.
- Server recalculates current prices and discount.
- Delivery details are required and validated.
- Multi-store cart policy is enforced.
- Repeated checkout request does not create duplicate orders.
- Stock race condition does not oversell.

### Orders and manager
- Customer sees only own orders.
- Customer cannot cancel non-cancellable state.
- Manager sees only assigned-store orders.
- Manager cannot edit/delete another store's product by changing ID.
- Invalid order state transition is rejected.
- Order history records actor and timestamp.

### Payments
- COD order creation.
- SSLCommerz session initiation uses server credentials.
- Verified success updates payment/order exactly once.
- Forged success URL does not mark payment paid.
- Wrong amount, currency, transaction or order reference rejected.
- Fail/cancel/pending paths behave correctly.
- Duplicate/out-of-order callbacks are idempotent.
- Cart clearing follows documented order-creation contract.

### Dashboards and analytics
- Admin counts by role, store, product and order status match fixtures.
- Revenue includes only verified PAID payments, excluding failed, cancelled, pending and refunded payments.
- Manager metrics are restricted to assigned store; total sales includes only DELIVERED orders.
- Low-stock threshold boundary tested.
- Customer totals and recent orders are scoped to customer.
- Empty datasets return zero/empty structures, not errors.

### AI assistant
- Grocery question returns useful response.
- Catalogue recommendations refer only to real products.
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
2. Customer checks out with SSLCommerz sandbox and sees verified result.
3. Manager logs in, creates product, edits it and processes an order for assigned store.
4. Manager attempts another store's product/order and is denied.
5. Admin logs in, sees live overview, deactivates a manager and filters transactions.
6. Customer uses AI assistant to request a weekly grocery list and catalogue suggestions.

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
