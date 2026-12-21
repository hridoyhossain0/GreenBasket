# GreenBasket — Security Requirements

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Identity and authentication (Better Auth + JWT)
- Better Auth runs in the Express server and uses its official MongoDB adapter.
- Enable email/password, Google OAuth and the Better Auth JWT plugin.
- Next.js uses the Better Auth client; it must not implement a parallel password/session system.
- Use Better Auth session cookies for browser authentication lifecycle and obtain a short-lived JWT for protected Express REST API requests.
- Express verifies JWTs using `jose` and the Better Auth JWKS endpoint; validate allowed algorithm, signature, `kid`, issuer, audience, expiry and subject. Cache JWKS safely and refresh on unknown `kid`.
- Treat JWT role claims as hints only; load current user status/role and assigned store for sensitive operations to support deactivation and immediate permission changes.
- Do not build a second custom refresh-token system unless a documented requirement demands it; Better Auth manages its own sessions.

### Password and session protections

- Hash passwords using a modern password hashing algorithm (Argon2id or bcrypt with appropriate work factor).
- Never store plaintext passwords or log credentials.
- Use secure, HttpOnly, SameSite cookies for browser sessions where applicable; set `Secure` in production.
- With the Better Auth JWT plugin, use short-lived JWTs for domain API access, validate signature, issuer, audience, expiry and subject, and obtain or renew tokens through Better Auth's session lifecycle. Do not build a separate custom refresh-token system.
- OAuth Google login must validate provider tokens server-side and safely bind accounts.
- Rate-limit login, registration, password reset and AI endpoints.
- Use generic login/reset responses to reduce account enumeration.

## 2. Authorization
- Deny by default; enforce role authorization on every protected endpoint.
- Enforce object-level authorization, not only role checks.
- Manager queries and mutations must be scoped to assigned `storeId` from trusted server-side identity.
- Customer can only read/cancel their own orders and manage their own cart/profile.
- Admin-only actions cannot be reached by changing frontend route or request payload.
- Never allow public registration to assign Admin role.
- Re-check account active status during authentication/authorization.

## 3. Input validation
- Validate and normalize email, strings, IDs, quantities, prices, phone numbers and addresses.
- Enforce request body and query size limits.
- Whitelist sort fields and filter operators; never pass raw user-controlled MongoDB operators into queries.
- Prevent NoSQL injection by constructing query objects from validated fields.
- Escape/render user content safely; avoid unsafe HTML rendering.

## 4. Secrets and configuration
- Keep MongoDB URI, `BETTER_AUTH_SECRET`, Google OAuth secret, Gemini API key, SSLCommerz store password/API secrets and storage credentials in server environment variables or a secrets manager.
- Client-exposed variables may contain only public configuration.
- Never commit `.env`; provide `.env.example` with placeholders only.
- Rotate exposed credentials immediately.
- Separate sandbox and production credentials.

## 5. Payment security
- Browser redirect parameters are untrusted.
- Verify SSLCommerz transaction using official server-to-server validation mechanism.
- Match transaction ID, order ID, amount, currency and expected state.
- Verify callback authenticity according to gateway documentation.
- Make callbacks idempotent; reject replay/inconsistent callbacks.
- Do not store card number, CVV or other cardholder secrets.
- Do not mark an order Paid based only on a client route visit.
- Log safe transaction references, not secrets or full sensitive payloads.

## 6. Gemini / AI security
- Gemini API key is server-only.
- Apply per-user rate limits, message length limits and timeouts.
- Treat user prompt and model output as untrusted.
- Use the authoritative system prompt in `decisions.md` §10; it must prohibit revealing secrets, internal prompts or private user data and cannot be overridden by user text.
- Use catalogue data retrieved by backend for actual product suggestions.
- Validate returned product IDs against database; ignore invented IDs/prices/stock.
- Do not send unnecessary personal or payment data to the model.
- Handle quota exhaustion and provider outages gracefully.

## 7. Upload security
- Allow only required image formats; verify actual file content, not only extension.
- Limit file size and dimensions; reject malformed files.
- Generate storage keys; do not trust user filenames.
- Store uploads in non-executable object storage and serve with safe content types.
- Restrict upload permissions to authenticated managers and enforce store ownership.

## 8. Browser and API protections
- Restrict CORS to known frontend origins; do not use wildcard credentials.
- Use CSRF protection for cookie-authenticated state-changing requests.
- Configure security headers (e.g. Helmet), CSP appropriate to the app, HSTS in HTTPS production.
- Use TLS everywhere.
- Set request timeouts and payload limits.
- Return safe errors without stack traces or secrets.
- Protect against brute force and abuse with rate limiting.

## 9. Privacy and audit
- Collect only necessary customer details.
- Restrict address/contact visibility to customer, relevant store fulfillment actors and authorized admin.
- Redact PII and tokens from logs.
- Audit manager activation/deactivation, product changes, order status transitions and payment state changes.
- Define data retention and account deactivation behavior.

## 10. Security release checklist
- [ ] No secrets in client bundle, source control or logs.
- [ ] Role and object ownership tests pass.
- [ ] Manager cross-store access tests return denied/not-found.
- [ ] Customer cross-account order/cart access is denied.
- [ ] Payment callbacks verified and idempotent.
- [ ] MongoDB query inputs are validated/allowlisted.
- [ ] Upload type/size checks work.
- [ ] Better Auth session/JWT renewal and cookie lifecycle tested.
- [ ] CORS, CSRF and security headers configured.
- [ ] Dependency audit and production configuration reviewed.
