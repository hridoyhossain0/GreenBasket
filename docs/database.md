# GreenBasket — Database Design (MongoDB)

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Data modeling principles
- Use MongoDB ObjectId identifiers unless an established alternative is chosen.
- Store money as integer minor units (BDT paisa) consistently; never binary floating-point for financial arithmetic.
- Store timestamps in UTC.
- Use explicit enums and schema validation.
- Index fields used for ownership, lookup, filtering and sorting.
- Keep product images in object storage; store URL/key and metadata in MongoDB.
- Never trust prices copied from the browser; snapshot price/name/unit into order items.

## 2. Database access policy
Use MongoDB Atlas and the official `mongodb` Node.js driver directly for all GreenBasket domain collections. Create a shared `MongoClient` connection pool and inject typed `Db`/`Collection` access into repositories. Use native `find`, `aggregate`, `bulkWrite`, `updateOne` with conditional filters, and sessions/transactions where required. Do not introduce Prisma, Mongoose, Drizzle, TypeORM or any other ORM/ODM.

Better Auth is the only exception in the sense that it uses its own official MongoDB adapter to manage its auth schema. This is a Better Auth adapter, not an application ORM. Keep auth-owned collections/schema under Better Auth's documented ownership and do not manually rewrite their internals.

## 3. Collections

### Better Auth user records (extended for GreenBasket)
Better Auth owns the user collection and core identity fields (including email, name, image and timestamps according to its installed schema). Extend the Better Auth user model using its supported additional-fields configuration for GreenBasket fields; do not create a duplicate user/password table. Conceptual application fields:
```js
{
  role: "CUSTOMER" | "STORE_MANAGER" | "ADMIN",
  status: "ACTIVE" | "INACTIVE" | "SUSPENDED",
  assignedStoreId: ObjectId | null
}
```
`SUSPENDED` is an internal/admin extension for exceptional enforcement; the assignment-required activate/deactivate behavior (`ACTIVE` / `INACTIVE`) remains supported. Better Auth owns password/account credentials and OAuth account linkage. Never add a second `passwordHash` field or independently verify passwords. Ensure unique email and role/status/store indexes are created on the actual Better Auth user collection using the configured collection name.

### `stores`
```js
{
  _id, name, slug, description, address, contactNumber,
  managerId: ObjectId, status: "ACTIVE" | "INACTIVE",
  createdAt, updatedAt
}
```
Indexes: unique `slug`; `{ managerId, status }`.

### `categories`
```js
{ _id, name, slug, description, imageUrl, isActive, createdAt, updatedAt }
```
Indexes: unique `slug`; `{ isActive, name }`.

### `products`
```js
{
  _id, storeId, categoryId, name, normalizedName, description,
  image: { url, storageKey, altText },
  unit: "kg" | "g" | "piece" | "pack" | "liter" | "ml" | "dozen" | "custom",
  regularPriceMinor, discountedPriceMinor: number | null,
  stockQuantity, lowStockThreshold, isActive, isFeatured,
  createdAt, updatedAt
}
```
Indexes: `{ storeId, isActive }`; `{ categoryId, isActive }`; `{ isActive, createdAt }`; text/search indexes or Atlas Search according to deployment; optional compound indexes matching common filters. Validate discounted price is positive and less than regular price. Product deletion is a soft archive (`isActive: false`); products referenced by orders are not hard-deleted, and order items retain their price/name snapshots.

### `carts`
```js
{
  _id, customerId,
  items: [{ itemId, productId, quantity, addedAt }],
  updatedAt
}
```
Unique index on `customerId`. Each cart line has a stable `itemId` used by `/cart/items/:itemId` endpoints; a product appears at most once per cart. Cart price is computed at read/quote time from current product data.

### `orders`
```js
{
  _id, orderNumber, checkoutGroupId: string | null,
  customerId, storeId,
  items: [{
    productId, productName, imageUrl, unit,
    quantity, unitPriceMinor, lineSubtotalMinor,
    discountMinor, lineTotalMinor
  }],
  delivery: { customerName, contactNumber, address },
  subtotalMinor, discountMinor, deliveryFeeMinor, totalMinor,
  paymentMethod: "COD" | "SSLCOMMERZ",
  paymentStatus: "UNPAID" | "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED",
  status: "PENDING" | "CONFIRMED" | "PROCESSING" |
          "READY_FOR_DELIVERY" | "OUT_FOR_DELIVERY" |
          "DELIVERED" | "CANCELLED" | "REJECTED",
  statusHistory: [{ status, changedBy, changedAt, note }],
  createdAt, updatedAt, cancelledAt
}
```
Indexes: unique `orderNumber`; `{ customerId, createdAt: -1 }`; `{ storeId, status, createdAt: -1 }`; `{ paymentStatus, createdAt }`; `{ checkoutGroupId }`.

Internal field `stockReleasedAt: Date | null` (never returned in API `Order` responses) marks idempotent stock release for cancelled/rejected/failed orders.

### `payments`
```js
{
  _id, orderId, customerId, gateway: "SSLCOMMERZ",
  transactionId, gatewaySessionKey,
  amountMinor, currency: "BDT",
  status: "INITIATED" | "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "REFUNDED",
  verifiedAt, gatewayPayloadReference,
  callbackEvents: [{ eventType, receivedAt, verificationResult }],
  createdAt, updatedAt
}
```
Indexes: unique `transactionId` where present; unique `orderId` (one payment attempt per order); `{ customerId, createdAt: -1 }`; `{ status, createdAt }`. Do not store card data or unnecessary sensitive gateway payloads.

### `checkoutIdempotencyKeys`
```js
{
  _id, customerId, key, scope: "CHECKOUT_ORDER" | "PAYMENT_INITIATE",
  payloadHash, result, createdAt, expiresAt
}
```
Unique index on `{ customerId, scope, key }`; TTL index on `expiresAt` with `expireAfterSeconds: 0` (expiry set to 48 hours to retain keys for at least 24 hours). Repeating the same key for the same customer, scope and payload returns the stored `result`; reuse with a different payload returns `409 IDEMPOTENCY_CONFLICT`.

### Better Auth-managed auth collections
Better Auth's MongoDB adapter owns its auth collections (including user, session, account, verification, JWKS and any reset/verification token records according to the installed version) and their indexes/TTL behavior. Do not duplicate or manually redefine these schemas. Extend the Better Auth `user` model only through its supported additional-fields configuration for GreenBasket fields (`role`, `status`, `assignedStoreId`) and add required indexes on the actual configured collection name. Authorization must still check current user status and session/JWT validity for sensitive operations.

### `auditLogs`
```js
{
  _id, actorId, actorRole, action, targetType, targetId,
  safeMetadata, createdAt
}
```
Append-only. Record manager activation/deactivation, product changes, order status transitions and payment state changes. Never store secrets, tokens or unnecessary PII. Indexes: `{ targetType, targetId, createdAt: -1 }`; `{ actorId, createdAt: -1 }`; `{ createdAt: -1 }`.

### Optional collections
- `wishlists`: customerId and product IDs (bonus).
- `coupons`: code, discount rules, expiry, usage limits (bonus).
- `reviews`: productId, customerId, orderId, rating, comment; unique policy to enforce purchase/review rule (bonus).

## 4. Relationships and ownership
- One Store Manager manages at most one store, and one store has at most one manager. `stores.managerId` is canonical; `user.assignedStoreId` is an atomically maintained lookup mirror, and both must agree for sensitive authorization (`decisions.md` §3).
- Product belongs to exactly one store and category.
- Cart belongs to one customer and is restricted to one store.
- Order belongs to customer and one store; `checkoutGroupId` remains `null` in mandatory scope because one checkout creates one order.
- Payment belongs to an order and customer; one payment attempt per order.
- Manager ownership is checked through authenticated user -> assigned store and verified against `stores.managerId`.

## 5. Financial invariants
- `regularPriceMinor > 0`.
- If discounted price exists: `0 < discountedPriceMinor < regularPriceMinor`.
- `quantity` is a positive integer and bounded.
- `unitPrice = discountedPrice ?? regularPrice`; `lineSubtotal = regularPrice × quantity` (pre-discount); `line.discount = (regularPrice - unitPrice) × quantity`; `lineTotal = lineSubtotal - line.discount = unitPrice × quantity`.
- `subtotal = Σ lineSubtotal`; `discount = Σ line.discount`; `deliveryFee = (subtotal - discount >= FREE_DELIVERY_THRESHOLD_MINOR) ? 0 : DELIVERY_FEE_MINOR`; `total = subtotal - discount + deliveryFee`.
- Discount, delivery fee and final amount are calculated on server; all arithmetic uses integer paisa (round half-up if a percentage bonus is added later).
- Payment amount must equal order payable amount and currency must match.

## 6. MongoDB aggregation use cases
### Admin overview
- `$match` relevant payment records for verified successful revenue.
- `$group` counts/sums by status where appropriate.
- `$facet` can combine counts and recent records efficiently.
- Count users by role, stores, products and orders.
- Avoid counting duplicate payment callback events as revenue.

### Manager overview
- Match products by assigned `storeId`.
- `$group` stock counts into available/low/out-of-stock categories using threshold rules.
- Match orders by assigned store; group counts by status and sum DELIVERED-order sales according to the metric definitions below.

### Customer overview
- Match orders by authenticated `customerId`.
- Group counts by order status and sort recent orders descending.

### Dashboard metric definitions
- Pending orders: orders with status `PENDING`.
- Completed/delivered orders: orders with status `DELIVERED`.
- Cancelled order count: orders with status `CANCELLED` or `REJECTED` (both terminal non-fulfilled outcomes).
- Admin revenue: sum of `amountMinor` for payments with status `PAID` after server-side verification; exclude failed, cancelled, pending and refunded payments.
- Manager total sales: sum of `totalMinor` for assigned-store orders with status `DELIVERED` (both COD and online orders); exclude cancelled, rejected and non-delivered orders.
- COD orders start with payment status `UNPAID`; when the manager marks the order `DELIVERED`, record payment status `PAID` atomically with an audit entry. Online orders become `PAID` only after verified SSLCommerz success.
- Refunds are outside the mandatory scope; if implemented later, exclude refunded amounts from revenue and sales.

Aggregation must begin with a restrictive `$match` derived from trusted identity context. Add indexes to support `$match` and `$sort`.

## 7. Transactions and consistency
MongoDB multi-document transactions require a replica set/sharded deployment. Per `decisions.md` §5 and §11, checkout/order/payment/stock changes run in transactions on a MongoDB Atlas replica set or local replica set; standalone MongoDB is not an acceptable test environment. Stock updates use atomic conditional updates to prevent overselling, and stock release is idempotent.

## 8. Retention and data lifecycle
- TTL session/reset-token records where appropriate.
- Do not TTL-delete financial/order records needed for audit.
- Prefer soft deactivation/archive for products/stores referenced by orders.
- Define privacy and retention policy for addresses, contact numbers and logs.
