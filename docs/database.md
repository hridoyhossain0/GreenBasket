# GreenBasket — Database Design (MongoDB)

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Data modeling principles
- Use MongoDB ObjectId identifiers unless an established alternative is chosen.
- Store money as integer minor units (e.g. paisa) or Decimal128 consistently; never binary floating-point for financial arithmetic.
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
Better Auth owns password/account credentials and OAuth account linkage. Never add a second `passwordHash` field or independently verify passwords. Ensure unique email and role/status/store indexes are created on the actual Better Auth user collection using the configured collection name.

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
Indexes: `{ storeId, isActive }`; `{ categoryId, isActive }`; `{ isActive, createdAt }`; text/search indexes or Atlas Search according to deployment; optional compound indexes matching common filters. Validate discounted price is positive and less than regular price.

### `carts`
```js
{
  _id, customerId,
  items: [{ productId, quantity, addedAt }],
  updatedAt
}
```
Unique index on `customerId`. Cart price is computed at read/quote time from current product data.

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

### `payments`
```js
{
  _id, orderId, customerId, gateway: "SSLCOMMERZ",
  transactionId, gatewaySessionKey,
  amountMinor, currency: "BDT",
  status: "INITIATED" | "PENDING" | "PAID" | "FAILED" | "CANCELLED",
  verifiedAt, gatewayPayloadReference,
  callbackEvents: [{ eventType, receivedAt, verificationResult }],
  createdAt, updatedAt
}
```
Indexes: unique `transactionId` where present; `{ orderId }`; `{ customerId, createdAt: -1 }`; `{ status, createdAt }`. Do not store card data or unnecessary sensitive gateway payloads.

### `sessions` (Better Auth-managed collections)
```js
{
  _id, userId, tokenHash, expiresAt, revokedAt,
  userAgentSummary, createdAt, lastUsedAt
}
```
Indexes: `{ userId, revokedAt }`; TTL index on `expiresAt` (TTL cleanup is eventual; authorization must still check expiry).

### Optional collections
- `passwordResetTokens`: hashed one-time token, userId, expiry, consumedAt; TTL index.
- `wishlists`: customerId and product IDs (bonus).
- `coupons`: code, discount rules, expiry, usage limits (bonus).
- `reviews`: productId, customerId, orderId, rating, comment; unique policy to enforce purchase/review rule (bonus).
- `auditLogs`: actor, action, target, safe metadata, timestamp.

## 4. Relationships and ownership
- User may be assigned to one store manager relationship; store references manager.
- Product belongs to exactly one store and category.
- Cart belongs to one customer.
- Order belongs to customer and one store; checkout group can group split store orders.
- Payment belongs to an order and customer.
- Manager ownership is checked through authenticated user -> assignedStoreId and/or store.managerId.

## 5. Financial invariants
- `regularPriceMinor > 0`.
- If discounted price exists: `0 < discountedPriceMinor < regularPriceMinor`.
- `quantity` is a positive integer and bounded.
- `lineSubtotal = unitPrice × quantity`.
- Discount, delivery fee and final amount are calculated on server.
- `total = subtotal - discount + deliveryFee`, with explicit rounding policy.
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
- Match orders by assigned store; group counts by status and sum completed/eligible sales.

### Customer overview
- Match orders by authenticated `customerId`.
- Group counts by order status and sort recent orders descending.

Aggregation must begin with a restrictive `$match` derived from trusted identity context. Add indexes to support `$match` and `$sort`.

## 7. Transactions and consistency
MongoDB multi-document transactions require a replica set/sharded deployment. If transactions are unavailable, design compensating operations and idempotency carefully. For checkout involving order, payment and stock changes, choose a deployment that supports transactions or explicitly document a safe alternative. Atomic conditional stock updates should prevent overselling.

## 8. Retention and data lifecycle
- TTL session/reset-token records where appropriate.
- Do not TTL-delete financial/order records needed for audit.
- Prefer soft deactivation/archive for products/stores referenced by orders.
- Define privacy and retention policy for addresses, contact numbers and logs.
