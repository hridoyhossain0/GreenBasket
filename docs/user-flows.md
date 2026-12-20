# GreenBasket — User Flows

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Authentication and route restoration (Better Auth)
Better Auth is served by Express at `/api/auth/*`; Next.js uses its official client. Better Auth handles credential sign-up/sign-in, Google OAuth, sessions and sign-out. The JWT plugin exposes a signed token and JWKS for the Express domain API. The browser obtains a token after authentication and attaches it as a Bearer token to `/api/v1/*` requests. Express verifies it with JWKS and enforces current account/role/store authorization. The JWT is not a replacement for Better Auth's session lifecycle.

### Registration

1. Visitor opens Register.
2. Enters name, email, photo URL, password and role (Customer or Store Manager).
3. Client validates required fields and password rules (uppercase, lowercase, minimum six characters).
4. Server validates again, checks email uniqueness, hashes password and creates account.
5. Success toast; redirect to Login.
6. Failure returns field-safe message; no account is created.

### Login
1. User submits email/password or Google sign-in through Better Auth.
2. Server verifies identity and issues secure session credentials.
3. Client retrieves current user and role.
4. Redirect to requested `returnTo` route if safe; otherwise role dashboard.
5. On refresh, session is restored without redirecting a valid user to Login.
6. Logout revokes session and clears client auth state.

### Protected product details
- Logged-in user: open requested product detail.
- Logged-out user: preserve product URL as validated return destination, redirect to Login, then return to product detail after successful login.

## 2. Browse and add to cart
1. Visitor/customer opens Shop.
2. Frontend requests products with search, category, filter, sort and pagination query.
3. User opens product details.
4. User selects quantity and adds product.
5. Server validates product active status, store status and available stock.
6. Cart state updates and navbar count refreshes.
7. If stock changed, return current availability and show a useful message.

## 3. Cart and checkout
1. Customer opens My Cart.
2. Increase/decrease quantity or remove a line.
3. UI recalculates a preview; server recalculates authoritative amounts at checkout.
4. Customer clicks Proceed to Checkout.
5. Customer enters name, contact number and delivery address.
6. Server validates delivery details, current product prices, stock, discounts and delivery fee.
7. Customer reviews subtotal, discount, delivery charge and final payable amount.
8. Customer chooses COD or SSLCommerz.

### COD
1. Server creates order with payment method COD and unpaid/collect-on-delivery state.
2. Inventory is reserved/decremented according to the chosen stock policy.
3. Order is routed to the relevant store manager(s).
4. Cart is cleared only after successful order creation.
5. Customer sees confirmation and can track order.

### SSLCommerz
1. Server creates a pending payment/order record and starts gateway session.
2. Browser is redirected to gateway-hosted checkout.
3. Gateway returns to success/fail/cancel endpoint.
4. Server verifies callback/IPN with gateway using server credentials and transaction/order identifiers.
5. Only verified success marks payment Paid; failure/cancel remains unpaid/failed/cancelled as appropriate.
6. Idempotent callback handling prevents duplicate state changes.
7. Clear cart after successful order placement according to the order-creation contract; do not rely solely on the browser redirect.
8. Customer sees final result and order tracking link.

## 4. Order lifecycle
Recommended normalized lifecycle, mapping assignment labels:
- `PENDING`: newly submitted; assignment “pending”.
- `CONFIRMED`: accepted by store; assignment “confirm”.
- `PROCESSING`: store preparing items; assignment “Processing”.
- `READY_FOR_DELIVERY`: prepared; assignment “Ready for Delivery”.
- `OUT_FOR_DELIVERY`: courier/driver has order; assignment “Out for Delivery”.
- `DELIVERED`: completed.
- `CANCELLED`: cancelled by permitted actor.
- `REJECTED`: store cannot fulfil (optional operational state).

Allowed transitions must be enforced server-side. Store Manager can transition only orders belonging to assigned store. Customer cancellation is allowed only while order is in an explicitly configured cancellable state (recommended: PENDING; optionally CONFIRMED before preparation). Admin may have audited override capability if implemented.

## 5. Store Manager workflows
### Add product
1. Manager opens Add Product.
2. Uploads image; selects category; enters product/store name, description, unit, regular price, optional discounted price and stock.
3. Server derives store ownership from authenticated manager assignment; do not trust a client-supplied store ID/name for authorization.
4. Server validates values and image metadata, stores image through configured storage provider, creates product.
5. UI shows toast and refreshes list.

### Edit/delete product
- Manager loads only assigned-store products.
- Edit submits validated changes; delete uses confirmation.
- Server checks ownership on every request.
- List refreshes after successful mutation.

### Manage orders
- Manager sees only orders containing items from assigned store.
- Manager updates allowed lifecycle state.
- Customer order view reflects updated status.

## 6. Admin workflows
- Overview requests aggregated platform metrics.
- Manager list supports activation/deactivation with confirmation and immediate state refresh.
- Transactions list supports payment-status filtering and pagination.
- Profile can be viewed/updated.
- Store creation and manager assignment are operational prerequisites; the assignment does not define the exact UI, so define an admin store-management workflow before implementation if needed.

## 7. AI assistant workflow
1. Customer opens assistant and asks a grocery-related question.
2. Frontend sends message and minimal relevant context to backend.
3. Backend validates length/rate limits and retrieves relevant catalogue data when product recommendations are requested.
4. Backend calls Gemini using server-side API key and constrained system instructions.
5. Response returns answer plus structured product references where available.
6. UI displays recommendations linked to real product pages.
7. On quota/network failure, show retry and fallback message; never fabricate product availability or price.

## 8. Empty, error and recovery paths
- No products, empty cart, no orders, no search results, no transactions: show tailored empty state.
- Network/server error: show retry and safe message.
- Session expired: preserve safe return route and re-authenticate.
- Payment pending/unknown: show “verification pending”; query server order/payment status rather than trusting URL query parameters.


## 9. Better Auth token lifecycle for API requests
1. User authenticates through Better Auth; its session cookie is maintained according to Better Auth cookie settings.
2. Client obtains an API JWT through the Better Auth JWT plugin token endpoint.
3. Client sends `Authorization: Bearer <JWT>` to Express domain API endpoints.
4. Express verifies token using cached JWKS and validates issuer, audience, expiry and subject.
5. For role-sensitive operations, Express fetches current user status, role and assigned store from MongoDB to avoid stale-claim privilege after deactivation/role changes.
6. On expiry or invalid session, client refreshes/re-authenticates through Better Auth rather than inventing a parallel custom refresh-token system.
