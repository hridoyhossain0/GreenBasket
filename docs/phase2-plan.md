# GreenBasket — Phase 2 Implementation Plan (READ-ONLY)

> **Status:** Planning document only. No code, dependency, or database changes were made.  
> **Source of truth:** `docs/prd.md`, `docs/api.md`, `docs/openapi.yaml`, `docs/database.md`, `docs/architecture.md`, `docs/security.md`, `docs/decisions.md`, `docs/testing.md`.  
> **Phase 1 (completed):** Better Auth 1.7.31 + JWT/JWKS bridge; all auth suites pass; `pnpm typecheck` passes.

## 1. Executive summary

Phase 2 delivers the remaining **mandatory backend endpoints** from the OpenAPI contract that are not yet implemented:

1. `GET /api/v1/customer/overview`
2. `GET /api/v1/manager/overview`
3. `GET /api/v1/admin/overview`
4. `GET /api/v1/admin/store-managers`
5. `PATCH /api/v1/admin/store-managers/:userId/status`
6. `GET /api/v1/admin/transactions`
7. `POST /api/v1/uploads/product-image`
8. `POST /api/v1/ai/grocery-assistant`

**Implementation posture:** read-only planning; reuse existing services (`stores.service`, `products.service`, `orders.service`, `payments.service`, `users.service`, `carts.service`); do not rewrite payment/checkout/idempotency logic; follow the existing module pattern (`*.routes.ts`, `*.controller.ts`, `*.service.ts`, `*.validation.ts`, `*.model.ts`); add only new files; mount new routers in `route/index.ts`; register new index creators in `server.ts`.

## 2. Missing endpoint matrix

| # | Endpoint | Auth | Role | Status | Reuse |
|---|---|---|---|---|---|
| 1 | `GET /customer/overview` | JWT | Customer | Missing | orders.service, users.service |
| 2 | `GET /manager/overview` | JWT | Store Manager | Missing | products, orders, stores services |
| 3 | `GET /admin/overview` | JWT | Admin | Missing | users, stores, products, orders, payments |
| 4 | `GET /admin/store-managers` | JWT | Admin | Missing | users.service (BA collection) |
| 5 | `PATCH /admin/store-managers/:userId/status` | JWT | Admin | Missing | users.service |
| 6 | `GET /admin/transactions` | JWT | Admin | Missing | payments.service |
| 7 | `POST /uploads/product-image` | JWT | Store Manager | Missing | stores.service (ownership), new upload service |
| 8 | `POST /ai/grocery-assistant` | JWT | Customer | Missing | products.service (catalogue), new gemini service |

## 3. Per-endpoint contract summary

### 3.1 GET /api/v1/customer/overview
- **Auth:** JWT; `requireAuth` + `requireRole('CUSTOMER')`
- **Response:** `CustomerOverview` — `totalOrders, pendingOrders, completedOrders, cancelledOrders, recentOrders[]`
- **Collections:** `orders`
- **Reuse:** `orders.service` (own orders query, status counts), `users.service` (current user id)
- **Aggregation:** `$match { customerId }`, `$group` by status, `$sort createdAt desc`, `$limit 5` for recent

### 3.2 GET /api/v1/manager/overview
- **Auth:** JWT; `requireRole('STORE_MANAGER')`; manager must have `assignedStoreId`
- **Response:** `ManagerOverview` — `storeId, totalProducts, availableProducts, lowStockProducts, outOfStockProducts, totalOrders, pendingOrders, completedOrders, totalSalesMinor`
- **Collections:** `products`, `orders`, `stores`
- **Reuse:** `products.service`, `orders.service`, `stores.service`
- **Aggregation:** product counts by stock threshold; order counts by status; sales = sum `totalMinor` where status = `DELIVERED`

### 3.3 GET /api/v1/admin/overview
- **Auth:** JWT; `requireRole('ADMIN')`
- **Response:** `AdminOverview` — `totalCustomers, totalStoreManagers, totalStores, totalProducts, totalOrders, pendingOrders, deliveredOrders, revenueMinor`
- **Collections:** BA user collection, `stores`, `products`, `orders`, `payments`
- **Reuse:** all existing services
- **Aggregation:** count users by role/status; count stores/products/orders; revenue = sum `amountMinor` where payment status = `PAID`

### 3.4 GET /api/v1/admin/store-managers
- **Auth:** JWT; Admin
- **Response:** `User[]` (managers only)
- **Collections:** BA user collection
- **Reuse:** `users.service` (list by role `STORE_MANAGER`)

### 3.5 PATCH /api/v1/admin/store-managers/:userId/status
- **Auth:** JWT; Admin
- **Body:** `{ status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' }`
- **Response:** `User`
- **Collections:** BA user collection
- **Reuse:** `users.service` (status update, validation, audit)

### 3.6 GET /api/v1/admin/transactions
- **Auth:** JWT; Admin
- **Query:** `status?, from?, to?, page, limit`
- **Response:** `Transaction[]` + pagination meta
- **Collections:** `payments` (with order/customer joins)
- **Reuse:** `payments.service` (list with filters)

### 3.7 POST /api/v1/uploads/product-image
- **Auth:** JWT; Store Manager with assigned active store
- **Body:** multipart `file` (JPEG/PNG/WebP, ≤5MB, ≤4096×4096)
- **Response:** `UploadResult` — `{ url, storageKey, mimeType, sizeBytes, width?, height? }`
- **Validation:** magic bytes, dimensions, size, reject SVG/HTML/executables
- **Storage:** `UPLOAD_PROVIDER=local|r2`; local → `server/.uploads` served via Express media route; R2 → S3-compatible
- **New:** `uploads` module (service, controller, routes, validation, model for storage adapter)

### 3.8 POST /api/v1/ai/grocery-assistant
- **Auth:** JWT; Customer
- **Body:** `{ message (1-1000), conversationId? }`
- **Response:** `{ answer, recommendations: [{ productId, reason, product? }] }`
- **External:** Google Gemini (server-only `GEMINI_API_KEY`, `GEMINI_MODEL`)
- **Rate limit:** 20 req/hour per user + small burst; 15s timeout; no retry on quota
- **Grounding:** retrieve active catalogue products first; send minimal anonymous context; validate returned product IDs/prices/stock against DB
- **New:** `ai` module (service, controller, routes, validation, gemini client, rate limiter)

## 4. Dependency analysis

```
customer/overview ──► orders (exists)
manager/overview ──► products, orders, stores (exist)
admin/overview ──► users (BA), stores, products, orders, payments (exist)
admin/store-managers ──► users (BA) (exists)
admin/store-managers/:id/status ──► users (BA) (exists)
admin/transactions ──► payments (exists)
uploads/product-image ──► stores (ownership), new upload adapter
ai/grocery-assistant ──► products (catalogue), new gemini client, rate limiter
```

No new database collections required for overview endpoints (aggregations over existing collections). Upload and AI require new service modules but no new domain collections (AI has no server-side chat history per decisions.md).

## 5. Recommended Phase 2 sub-phases

### Sub-phase 2.1 — Overview endpoints (lowest risk, pure aggregation)
- Customer overview
- Manager overview
- Admin overview
- **Rationale:** Reuse existing services; no new dependencies; establishes aggregation patterns

### Sub-phase 2.2 — Admin store-manager management
- List store managers
- Update status (activate/deactivate/suspend)
- **Rationale:** Extends users.service; depends on BA collection access patterns already established

### Sub-phase 2.3 — Admin transactions
- List/filter payments with pagination
- **Rationale:** Extends payments.service; reuses existing payment model

### Sub-phase 2.4 — Product image upload
- Upload service (local + R2 adapter)
- Validation (magic bytes, dimensions, size)
- Express media route for local serving
- **Rationale:** New external dependency (multer or native multipart parser); storage adapter pattern

### Sub-phase 2.5 — AI grocery assistant
- Gemini client (server-only)
- Rate limiter (per-user, in-memory or Mongo-backed)
- Catalogue grounding + validation
- **Rationale:** External API dependency; highest complexity; last to avoid blocking other work

## 6. Exact file structure proposed

```
server/src/
├── modules/
│   ├── customer/
│   │   ├── customer.routes.ts          (NEW)
│   │   ├── customer.controller.ts      (NEW)
│   │   └── customer.service.ts         (NEW)
│   ├── manager/
│   │   ├── manager.routes.ts           (NEW)
│   │   ├── manager.controller.ts       (NEW)
│   │   └── manager.service.ts          (NEW)
│   ├── admin/
│   │   ├── admin.routes.ts             (NEW)
│   │   ├── admin.controller.ts         (NEW)
│   │   └── admin.service.ts            (NEW)
│   ├── uploads/
│   │   ├── uploads.routes.ts           (NEW)
│   │   ├── uploads.controller.ts       (NEW)
│   │   ├── uploads.service.ts          (NEW)
│   │   ├── uploads.validation.ts       (NEW)
│   │   └── storage.adapter.ts          (NEW)  # local + R2
│   └── ai/
│       ├── ai.routes.ts                (NEW)
│       ├── ai.controller.ts            (NEW)
│       ├── ai.service.ts               (NEW)
│       ├── ai.validation.ts             (NEW)
│       ├── gemini.client.ts            (NEW)
│       └── rateLimiter.ts              (NEW)
├── route/index.ts                      (MODIFY: mount new routers)
└── server.ts                           (MODIFY: register new index creators if any)
```

**No changes to existing module files** except route registration and index registration.

## 7. Security considerations

- **Authorization:** Every new endpoint uses `requireAuth` + `requireRole(...)`; tenant isolation enforced at service layer (manager → assigned store only; customer → own orders only)
- **Input validation:** All params/body/query validated with existing validation patterns; reject unknown fields
- **No client-supplied prices/roles/ownership:** All monetary/role/store fields derived server-side
- **Upload security:** magic-byte verification, size/dimension limits, reject SVG/HTML, server-generated storage keys, no client filenames trusted
- **AI security:** system prompt server-side only; never expose in responses; treat user input and model output as untrusted; no secrets/PII to Gemini; rate limiting per user
- **Admin status changes:** audit log entry for every status transition; prevent self-deactivation; prevent demoting last admin
- **Transactions endpoint:** pagination capped at 50; date range validated; no PII leakage beyond documented contract
- **CORS:** existing trusted-origins policy applies; no new origins needed

## 8. Testing strategy

### Unit tests
- Aggregation result mapping for each overview
- Stock threshold classification (available/low/out)
- Revenue calculation (only PAID payments)
- Upload validation (magic bytes, dimensions, size, type rejection)
- AI message validation (length, empty)
- Rate limiter (per-user, burst, window)

### Integration tests (replica set)
- Customer overview returns correct counts + recent orders (scoped)
- Manager overview scoped to assigned store; denied for other store
- Admin overview counts match fixtures
- Admin store-manager list + status update (activate/deactivate/suspend)
- Admin transactions filter by status/date/pagination
- Upload: valid image accepted; invalid type/size/dimensions rejected; unauthorized roles denied
- AI: grocery question returns answer + validated recommendations; non-grocery declined; rate limit enforced; quota error handled; product IDs validated against DB

### Security tests
- IDOR: manager accessing another store's overview denied
- Role escalation: customer/admin calling manager endpoints denied
- Upload: SVG/HTML/executable rejected; oversized rejected; unauthenticated rejected
- AI: prompt injection cannot reveal system prompt; API key not in response

### Contract tests
- Response schemas match OpenAPI (CustomerOverview, ManagerOverview, AdminOverview, UploadResult, AIResponse)
- Error envelope consistency
- Pagination metadata

## 9. Risks and blockers

| Risk | Mitigation |
|---|---|
| Upload adapter (multer vs native) dependency choice | Use `multer` (standard Express multipart) — already common; or native `busboy`; decide at implementation time per existing patterns |
| R2 SDK dependency (`@aws-sdk/client-s3`) | Optional; local adapter sufficient for dev/test; R2 for production |
| Gemini model availability/version | Verify stable Gemini Flash model at implementation start per decisions.md |
| Rate limiter storage (in-memory vs Mongo) | In-memory with TTL for simplicity; Mongo-backed for multi-instance production |
| Admin status audit logging | Reuse existing audit log pattern if present; otherwise add minimal audit entry |
| No new collections needed | Confirmed — all aggregations over existing collections |

## 10. Recommended first implementation task

**Sub-phase 2.1 — Overview endpoints**, starting with `GET /api/v1/customer/overview`.

Rationale:
- Lowest risk (pure read aggregation over existing `orders` collection)
- No new dependencies or external services
- Establishes the aggregation pattern reused by manager/admin overviews
- Directly testable with existing auth test utilities and replica-set fixtures
- Unblocks frontend dashboard work (out of scope for this plan but enables future Phase 3)

### First task specifics
1. Create `server/src/modules/customer/customer.routes.ts`, `customer.controller.ts`, `customer.service.ts`
2. Implement `getCustomerOverview(userId)` aggregation
3. Mount router in `route/index.ts`
4. Add `requireAuth` + `requireRole('CUSTOMER')`
5. Write integration test with seeded orders (status counts + recent orders)
6. Verify typecheck + tests pass

---

**End of Phase 2 plan. No code changes were made.**