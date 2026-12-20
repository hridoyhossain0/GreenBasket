# GreenBasket — API Error Code Reference

**Applies to:** `/api/v1/*` domain endpoints handled by Express.  
**Contract:** Matches `docs/openapi.yaml` and `docs/api.md`.

## 1. Response envelope

All domain API errors use the same JSON envelope:

```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Requested quantity is no longer available.",
    "details": {
      "productId": "...",
      "availableQuantity": 2
    },
    "requestId": "..."
  }
}
```

- `code` is stable and safe for client logic.
- `message` is a human-readable safe message; never expose stack traces, raw database errors, secrets or internal payloads.
- `details` is optional and must contain only safe field-level or business context.
- `requestId` is optional and matches the request correlation ID (`X-Request-Id` when present).
- HTTP status codes follow `docs/api.md` §11.

## 2. General error codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `VALIDATION_ERROR` | 400 | Request body, query, params or headers failed validation. | Invalid/missing fields, malformed ObjectId, wrong enum, invalid pagination. Show field errors from `details`. |
| `INVALID_JSON` | 400 | Request body is not valid JSON. | Send valid JSON with `Content-Type: application/json`. |
| `UNAUTHENTICATED` | 401 | Missing, malformed, expired or invalid bearer JWT/session. | Re-authenticate or renew token through Better Auth, then retry once. |
| `FORBIDDEN` | 403 | Authenticated actor lacks the required role. | Hide/disable the action; do not retry without a permitted role. |
| `ACCOUNT_INACTIVE` | 403 | Account status is `INACTIVE` or `SUSPENDED` (`SUSPENDED` is an internal/admin extension; activate/deactivate remains supported as required). | Log out/clear local auth state and show account-disabled message. |
| `NO_STORE_ASSIGNED` | 403 | Store Manager has no assigned active store for a store-scoped action. | Show “No store assigned” state; contact admin. |
| `RESOURCE_NOT_FOUND` | 404 | Resource does not exist or is outside the actor's authorized scope. | Show not-found/empty state. Cross-store/private resources return this code rather than leaking existence. |
| `METHOD_NOT_ALLOWED` | 405 | HTTP method is not supported for the route. | Fix client request. |
| `CONFLICT` | 409 | Generic state/duplicate conflict not covered by a specific code. | Refresh resource state before retrying. |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests for this actor/IP. | Respect `Retry-After`; show retry message. |
| `PAYLOAD_TOO_LARGE` | 413 | Request body exceeds configured size limit. | Reduce payload size. |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | Content-Type is not supported for the endpoint. | Send the documented Content-Type. |
| `INTERNAL_ERROR` | 500 | Unexpected server error. | Show generic error with retry; log requestId for support. |
| `DATABASE_UNAVAILABLE` | 503 | MongoDB is unreachable or timed out. | Retry later; show service-unavailable state. |
| `SERVICE_UNAVAILABLE` | 503 | Required dependency/feature is temporarily unavailable. | Retry later; show service-unavailable state. |

## 3. Auth, profile and admin codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `PROFILE_UPDATE_FAILED` | 400 | Profile update was rejected. | Show field-level validation details. |
| `STORE_VALIDATION_FAILED` | 400 | Store create/update payload is invalid. | Fix fields; slug/name conflicts use `STORE_ALREADY_EXISTS`. |
| `STORE_ALREADY_EXISTS` | 409 | Store slug/name already exists. | Choose another slug/name. |
| `MANAGER_ALREADY_ASSIGNED` | 409 | Manager is already assigned to another store. | Unassign/reassign the manager first. |
| `STORE_ALREADY_HAS_MANAGER` | 409 | Store already has a different assigned manager. | Clear/reassign the existing manager first. |
| `MANAGER_NOT_FOUND` | 404 | Requested manager user does not exist or is not a Store Manager. | Refresh manager list. |
| `STORE_STATUS_INVALID` | 409 | Operation is invalid for the store's current status. | Refresh store state before retrying. |

> Better Auth endpoints under `/api/auth/*` use Better Auth's own response format and error semantics for the installed version. The Next.js client maps those responses to user-facing messages and uses `/api/v1/users/me`/JWTs for domain API errors above.

## 4. Product, cart and checkout codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `PRODUCT_UNAVAILABLE` | 409 | Product is inactive, its store is inactive, or it cannot be purchased. | Remove item from cart/refresh product list. |
| `CART_STORE_CONFLICT` | 409 | Cart already contains products from another store. | Keep one store per cart; clear cart or checkout existing store first. |
| `CART_EMPTY` | 409 | Checkout/quote requested with an empty cart. | Show empty-cart state. |
| `INSUFFICIENT_STOCK` | 409 | Requested quantity exceeds current stock. | Update cart quantity using `details.availableQuantity`; show stock message. |
| `STOCK_CONFLICT` | 409 | Concurrent stock change prevented checkout commit. | Refresh cart/product availability and retry. |
| `INVALID_QUANTITY` | 400 | Quantity is not a positive integer within allowed bounds. | Correct quantity. |
| `DELIVERY_DETAILS_INVALID` | 400 | Delivery name/contact/address failed validation. | Show field errors. |
| `IDEMPOTENCY_KEY_REQUIRED` | 400 | Required `Idempotency-Key` header is missing for checkout/payment initiation. | Generate and send a unique key per logical action. |
| `IDEMPOTENCY_KEY_INVALID` | 400 | `Idempotency-Key` format/length is invalid. | Use a supported ID/key format. |
| `IDEMPOTENCY_CONFLICT` | 409 | Same idempotency key was reused with a different payload. | Use a new key for a new request. |
| `CHECKOUT_FAILED` | 409 | Checkout transaction could not be committed safely. | Refresh cart/stock state and retry; no order should be created. |

## 5. Order lifecycle codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `ORDER_NOT_CANCELLABLE` | 409 | Order is in a state where the customer cannot cancel it. | Refresh order state; show cutoff/policy message. |
| `ORDER_NOT_PAYABLE` | 409 | Order is cancelled, expired, already paid or otherwise not payable. | Refresh order/payment status; do not retry payment. |
| `INVALID_ORDER_TRANSITION` | 409 | Requested status transition is not allowed by the locked lifecycle. | Refresh order and offer only valid next actions. |
| `ORDER_ACCESS_DENIED` | 404 | Order belongs to another customer/store or is not visible to the actor. | Treated as not found for private data. |
| `ORDER_STATUS_CONFLICT` | 409 | Concurrent status update occurred; transition no longer valid. | Refresh order before retrying. |

## 6. Payment codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `PAYMENT_ALREADY_INITIATED` | 409 | Payment attempt already exists for this order (one attempt per order). | Refresh payment/order status; do not start another attempt. |
| `PAYMENT_GATEWAY_UNAVAILABLE` | 503 | SSLCommerz session/API is unreachable or timed out. | Retry initiation only with the same idempotency key; show retry message. |
| `PAYMENT_INITIATION_FAILED` | 502 | Gateway rejected session creation. | Show safe failure message; do not mark order paid. |
| `PAYMENT_VERIFICATION_FAILED` | 400 | Callback/IPN parameters or gateway verification failed. | Do not update state; show verification-pending/failure state. |
| `PAYMENT_AMOUNT_MISMATCH` | 409 | Verified amount/currency/order mapping does not match the order. | Reject callback; flag for admin review. |
| `PAYMENT_STATE_CONFLICT` | 409 | Callback/state transition conflicts with current payment state. | Treat idempotently where safe; refresh authoritative status. |
| `PAYMENT_NOT_FOUND` | 404 | Payment record does not exist or is not visible to the actor. | Show not-found state. |

## 7. Upload codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `UPLOAD_FILE_REQUIRED` | 400 | Multipart `file` field is missing. | Select and upload an image file. |
| `UNSUPPORTED_FILE_TYPE` | 400 | File content/signature is not JPEG, PNG or WebP. | Choose a supported image; do not rely on file extension. |
| `INVALID_IMAGE_DIMENSIONS` | 400 | Image exceeds 4096×4096 or is malformed. | Resize/choose another image. |
| `FILE_TOO_LARGE` | 413 | File exceeds the 5 MB upload limit. | Compress/resize image. |
| `UPLOAD_FAILED` | 503 | Object storage/upload failed. | Retry later; show upload failure. |

## 8. AI assistant codes

| Code | HTTP | Meaning | Typical trigger / client action |
|---|---:|---|---|
| `AI_MESSAGE_TOO_LONG` | 400 | Message exceeds 1000 characters. | Shorten message. |
| `AI_RATE_LIMIT_EXCEEDED` | 429 | Per-user AI request limit reached (20/hour + burst limit). | Respect `Retry-After`; show usage-limit message. |
| `AI_PROVIDER_QUOTA_EXCEEDED` | 503 | Gemini API quota is exhausted. | Show fallback message; do not auto-retry loop. |
| `AI_PROVIDER_UNAVAILABLE` | 503 | Gemini API is unreachable or timed out. | Show retry action. |
| `AI_INVALID_RESPONSE` | 502 | Provider returned unusable/invalid structured output. | Show safe fallback; log requestId. |

## 9. Rate-limit headers and retry guidance

Rate-limited responses should include:

- `Retry-After` (seconds)
- Optional `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`

Clients should retry only safe/idempotent requests, or requests carrying the same `Idempotency-Key`. Never retry payment initiation blindly with a new key for the same order.
