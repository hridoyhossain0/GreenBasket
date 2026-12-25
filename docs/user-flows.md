# GreenBasket — User Flows

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Authentication and route restoration (Better Auth)
Better Auth is served by Express at `/api/auth/*`; Next.js uses its official client. Better Auth handles credential sign-up/sign-in, Google OAuth, sessions and sign-out. The JWT plugin exposes a signed token and JWKS for the Express domain API. The browser obtains a token after authentication and attaches it as a Bearer token to `/api/v1/*` requests. Express verifies it with JWKS and enforces current account/role/store authorization. The JWT is not a replacement for Better Auth's session lifecycle.

### Registration

1. Visitor opens Register from the navbar or the Register link on the Login page.
2. Enters name, email, photo URL, password and role (Customer or Store Manager).
3. Client validates required fields and password rules (uppercase, lowercase, minimum six characters).
4. Server validates again, checks email uniqueness, hashes password and creates account.
5. Success toast; redirect to Login.
6. Failure displays a toast notification with a field-safe error message; no account is created.

Role clarification: the role selector applies to email/password registration. Google sign-up/sign-in never uses the role selector and always creates a Customer account; Store Manager registration must use the email/password role-selection path.

The Register page includes an explicit Login link that returns existing users to the Login page.

### Login
The Login page includes an explicit Register link that navigates to the Registration page.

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
1. Visitor/customer opens Shop from the navbar, a hero Shop Now button (unfiltered `/shop`) or a Special Offers Shop Now button (`/shop?discounted=true`).
2. Frontend requests products with search, category, filter, sort and pagination query.
3. Authenticated user opens product details; logged-out users are redirected to Login and returned to the product after authentication.
4. Add to Cart is a Customer-only mutation from Home/Shop featured cards, offer cards and the product details page. Logged-out users must not mutate or create a cart.
5. If a logged-out user clicks Add to Cart, preserve a safe return destination (the originating product detail route, or the originating Shop/Home route with the add intent) and redirect to Login; after successful login, return to the preserved destination and complete the add action.
6. If the authenticated user is not a Customer, the Add to Cart action is hidden or disabled with a role-appropriate message.
7. Authenticated Customer selects quantity and uses the single primary Add to Cart action on the product details page.
8. Server validates product active status, store status and available stock.
9. Cart state updates and navbar count refreshes.
10. If stock changed, return current availability and show a useful message.

## 3. Cart and checkout
All cart and checkout actions are Customer-only. The navbar cart icon follows the same rule:
- Customer: icon is visible with a dynamic item count and opens My Cart (`/cart`).
- Logged-out visitor: icon is visible with a `0` count and no guest cart is created. Clicking it redirects to Login with validated `returnTo=/cart`; after successful login, Customers continue to My Cart and Store Managers/Admins go to their role dashboard.
- Authenticated Store Manager/Admin: icon and count are hidden in the authenticated navbar and mobile menu. Direct navigation to `/cart` or `/checkout` redirects to the role-appropriate dashboard with a role-appropriate message.

The API denies all `/cart/*` and `/checkout/*` requests for non-Customer roles.

1. Customer opens My Cart (UI/menu label normalized from PDF “MY Cart”).
2. Increase/decrease quantity or remove a line.
3. UI recalculates a preview; server recalculates authoritative amounts at checkout.
4. Customer clicks Proceed to Checkout. This navigates to the Checkout page only; it does not create an order or start a payment.
5. The Checkout page presents three ordered areas: Delivery Address Form, Order Summary and Payment Method. The customer first completes and submits the delivery address form (name, contact number and delivery address) with inline validation.
6. After the delivery address is valid, the customer reviews the server-calculated subtotal, discount, delivery charge and final payable amount, then selects COD or SSLCommerz.
7. The customer clicks Place Order. The server validates delivery details, current product prices, stock, discounts and delivery fee, then creates the order/payment. Place Order remains disabled or blocked until the delivery address is valid and a payment method is selected.

Assignment wording is interpreted as: delivery details must be completed within Checkout before an order can be placed; the Cart “Proceed to Checkout” action only opens the Checkout page.

### COD
1. Server creates order with payment method COD and unpaid/collect-on-delivery state.
2. Inventory is reserved/decremented according to the chosen stock policy.
3. Order is routed to the relevant store manager(s).
4. Cart is cleared only after successful order creation.
5. Customer sees confirmation and can track order.

### SSLCommerz
1. Server creates a pending payment/order record and starts gateway session.
2. Browser is redirected to gateway-hosted checkout.
3. Gateway returns the browser to the Express success/fail/cancel callback endpoints and may also send an IPN to the server-to-server IPN endpoint.
4. Server verifies callback/IPN with gateway using server credentials and transaction/order identifiers.
5. Only verified success marks payment Paid; failure/cancel remains unpaid/failed/cancelled as appropriate.
6. Idempotent callback handling prevents duplicate state changes.
7. Express redirects the browser to the exact client result route `/success`, `/fail` or `/cancel`, passing only non-sensitive order/payment identifiers. Those pages query authoritative status and never update payment state themselves.
8. Clear cart after successful order placement according to the order-creation contract; do not rely solely on the browser redirect.
9. Customer sees the final result and order tracking link.

## 4. Order lifecycle
Locked normalized lifecycle, mapping assignment labels (`decisions.md` §6):
- `PENDING`: newly submitted; assignment “pending”.
- `CONFIRMED`: accepted by store; assignment “confirm”.
- `PROCESSING`: store preparing items; assignment “Processing”.
- `READY_FOR_DELIVERY`: prepared; assignment “Ready for Delivery”.
- `OUT_FOR_DELIVERY`: courier/driver has order; assignment “Out for Delivery”.
- `DELIVERED`: completed.
- `CANCELLED`: cancelled by permitted actor.
- `REJECTED`: store cannot fulfil (optional operational state).

UI status label mapping (use the friendly UI label in badges, tables and action buttons; keep the stored enum in API/database payloads):

| PDF label / term | Stored enum | UI display label | Who can set it / source |
|---|---|---|---|
| pending | `PENDING` | Pending | System on successful order creation; not manually selected by customer or manager. |
| confirm | `CONFIRMED` | Confirmed | Assigned Store Manager or Admin for an authorized store. |
| Processing | `PROCESSING` | Processing | Assigned Store Manager or Admin. |
| Ready for Delivery | `READY_FOR_DELIVERY` | Ready for Delivery | Assigned Store Manager or Admin. |
| Out for Delivery | `OUT_FOR_DELIVERY` | Out for Delivery | Assigned Store Manager or Admin; Admin has audited override capability. |
| cancel | `CANCELLED` | Cancelled | Customer for own eligible `PENDING`/`CONFIRMED` COD or unpaid online orders; assigned Store Manager/Admin where the locked lifecycle allows; system on payment failure, cancel callback or unpaid timeout. |
| Delivered (dashboard requirement) | `DELIVERED` | Delivered | Assigned Store Manager or Admin; for COD, delivery also records payment as `PAID`. |
| Not explicit in PDF; operational extension | `REJECTED` | Rejected | Assigned Store Manager or Admin where the locked lifecycle allows. |

Allowed transitions, actor rules, customer cancellation cutoff, COD payment transition and refund handling are locked in `decisions.md` §6 and must be enforced server-side. Store Manager can transition only orders belonging to assigned store. Dashboard definitions for pending/completed/cancelled counts, total sales and revenue are in `database.md` §6.

## 5. Customer workflows
### Dashboard and My Orders
- The Customer dashboard loads `/customer/overview` for total, pending, completed and cancelled counts plus the five most recent orders.
- Dashboard metrics, quick actions and recent order rows link to `/customer/orders`, `/customer/orders/:orderId` and `/customer/profile`.
- My Orders loads `GET /orders/me` with server pagination (`page`, `limit`) and an optional `status` filter from the OrderStatus whitelist. Only orders owned by the signed-in Customer are returned.
- Loading skeletons, retryable error cards, and tailored empty states (no orders vs no orders matching the selected status) are shown responsively.

### Order details, tracking and cancellation
- Order details load `GET /orders/:orderId`, verifying Customer ownership on the server before returning products, quantities, delivery information, payment information and status history.
- Tracking renders the current backend order status against the locked lifecycle stages (`PENDING` → `CONFIRMED` → `PROCESSING` → `READY_FOR_DELIVERY` → `OUT_FOR_DELIVERY` → `DELIVERED`) with timestamps from status history; cancelled/rejected orders show a terminal banner and history instead of active tracking.
- Cancellation is offered only when the order is own `PENDING`/`CONFIRMED` and COD or unpaid online (`UNPAID`/`PENDING`). Destructive confirmation is required. The UI calls `POST /orders/:orderId/cancel` and replaces its order state with the authoritative server response; it never derives or submits order/payment status fields.
- Paid online orders, processing-or-later orders, and terminal orders explain why self-cancellation is unavailable.

### Customer profile
- Profile view/update uses shared `GET/PATCH /users/me`, allowing display name and photo URL changes only.
- Email is read-only in the form; role, status and ownership fields remain server-managed and validation errors are shown clearly.

## 6. Store Manager workflows
### Product listing and inventory
- Manager product list is searchable (`q`), filterable by `isActive`, and paginated with live total metadata; results always belong to the assigned store.
- Stock quantity and low-stock threshold can be updated from the product actions; availability labels (`IN_STOCK`, `LOW_STOCK`, `OUT_OF_STOCK`) reflect server-computed state.
- Publish/unpublish toggles `isActive`; archive requires confirmation and is a soft delete.
- Unauthorized roles, missing store assignment and inactive stores show explicit states instead of an empty table; profile access remains available.

### Add product
1. Manager opens Add Product.
2. Uploads an image (JPEG/PNG/WebP, max 5 MB and 4096×4096; client validates dimensions and the server verifies file signature and metadata). Selects category; enters name, description, unit, regular price, optional discounted price and stock. The assigned store is shown read-only.
3. Server derives store ownership from authenticated manager assignment; do not trust a client-supplied store ID/name for authorization.
4. Server validates values and image metadata, stores image through configured storage provider, creates product and writes an audit entry.
5. UI shows toast and refreshes list.

### Edit/delete product
- Manager loads only assigned-store products.
- Edit submits validated changes; delete/archive uses confirmation.
- Delete is a soft archive (`isActive: false`) that hides the product from the marketplace while preserving order history snapshots and writes an audit entry.
- Server checks ownership on every request.
- List refreshes after successful mutation.

### Manage orders
- Manager sees only orders containing items from assigned store, with status filter and pagination.
- Manager opens order details to inspect customer/delivery information, line items, payment summary and status history.
- Manager updates only lifecycle transitions allowed for their role and current order state; paid online orders hide cancellation actions. Destructive actions require confirmation.
- Customer order view reflects updated status.
- Profile view/update uses the shared `/users/me` endpoint; role and store assignment remain server-managed.

## 7. Admin workflows
- Overview requests aggregated platform metrics.
- Manager list supports activation/deactivation with confirmation and immediate state refresh.
- Transactions list supports payment-status filtering and pagination.
- Profile can be viewed/updated through the shared `/users/me` endpoint.
- Store creation and manager assignment are operational prerequisites; the assignment does not define the exact UI, so define an admin store-management workflow before implementation if needed.

## 8. AI assistant workflow
1. Customer opens assistant and asks a grocery-related question.
2. Frontend sends message and minimal relevant context to backend.
3. Backend validates length/rate limits and retrieves relevant catalogue data when product recommendations are requested.
4. Backend calls Gemini using the server-side API key and the authoritative system prompt in `decisions.md` §10; user text and catalogue data are appended as untrusted input.
5. Response returns answer plus structured product references where available.
6. UI displays recommendations linked to real product pages.
7. On quota/network failure, show retry and fallback message; never fabricate product availability or price.

## 9. Empty, error and recovery paths
- No products, empty cart, no orders, no search results, no transactions: show tailored empty state.
- Network/server error: show retry and safe message.
- Session expired: preserve safe return route and re-authenticate.
- Payment pending/unknown: show “verification pending”; query server order/payment status rather than trusting URL query parameters.


## 10. Better Auth token lifecycle for API requests
1. User authenticates through Better Auth; its session cookie is maintained according to Better Auth cookie settings.
2. Client obtains an API JWT through the Better Auth JWT plugin token endpoint.
3. Client sends `Authorization: Bearer <JWT>` to Express domain API endpoints.
4. Express verifies token using cached JWKS and validates issuer, audience, expiry and subject.
5. For role-sensitive operations, Express fetches current user status, role and assigned store from MongoDB to avoid stale-claim privilege after deactivation/role changes.
6. On expiry or invalid session, client refreshes/re-authenticates through Better Auth rather than inventing a parallel custom refresh-token system.
