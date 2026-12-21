# GreenBasket — Deployment and Release Plan

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Deployment objectives
- Live client and API load reliably.
- All API endpoints function in production.
- No CORS, 404 or 504 errors.
- Deep links reload correctly.
- Authenticated private routes preserve sessions on refresh.
- Payment callbacks/redirects use correct production URLs.
- Secrets remain server-side.

## 2. Environment topology
- Next.js client deployment from `client/`.
- Express API/auth deployment from `server/`.
- MongoDB Atlas managed database.
- Better Auth is hosted by Express; its base URL/issuer is the canonical public API/auth origin.
- SSLCommerz hosted checkout and IPN.

Recommended logical services:
- Client hosting: platform supporting the selected frontend framework and route rewrites.
- API hosting: Node.js-compatible service with health checks and sufficient request timeout.
- MongoDB: managed Atlas cluster or appropriately secured replica-set deployment.
- Image storage: object storage/CDN.
- External: SSLCommerz production account; Gemini API.

Exact vendors are implementation decisions; document selected plans, limits and costs before launch.

## 3. Production environment
Configure:
- `NODE_ENV=production`
- Production `CLIENT_ORIGIN` and `SERVER_PUBLIC_URL`
- Production MongoDB URI and database
- Strong `BETTER_AUTH_SECRET` (32+ high-entropy characters), Better Auth configuration and JWT issuer/audience settings
- Google OAuth production origin/callback
- Gemini API key (server only)
- SSLCommerz live credentials and live-mode flag
- Image storage credentials
- Logging/monitoring and error-reporting configuration

Never commit secrets or expose server environment values to the client.

## 4. Domain, CORS and routing
- Use HTTPS for client and API.
- Allow only exact production client origins in CORS.
- Configure credentials consistently with cookie auth.
- Configure frontend hosting fallback/rewrites so direct navigation and refresh work for all client routes.
- Ensure API routes are not swallowed by frontend fallback.
- Set reverse proxy/body limits/timeouts appropriately to avoid 504 errors.
- Verify trailing slash and base path behavior consistently.

## 5. Authentication deployment (Better Auth + JWT)
- Configure `BETTER_AUTH_URL` to the public Express auth origin and trusted origins to the exact Next.js production origin(s).
- Configure Google OAuth callback URLs against the Express Better Auth endpoint.
- Configure production cookie domain, Secure, HttpOnly and SameSite according to whether Next.js and Express are same-site or cross-site.
- Ensure Express mounts the Better Auth handler before body parsers in production too.
- Publish/reach Better Auth JWKS at `/api/auth/jwks`; configure Express verifier issuer/audience exactly to the Better Auth JWT configuration.
- Test JWT key rotation, unknown `kid` refresh, expiry and current-user status checks.
- Test session restoration after hard refresh on private dashboard routes.
- Confirm logout and session revocation across devices/tabs according to the chosen design.
- Prefer same-site reverse proxying for browser auth cookies; if cross-origin, test preflight, credentialed requests and browser cookie restrictions.

## 6. SSLCommerz payment deployment
- Register exact production gateway callback URLs with SSLCommerz: `${SERVER_PUBLIC_URL}/api/v1/payments/sslcommerz/success`, `/fail`, `/cancel` and `/ipn`.
- After verification, Express redirects the browser to the exact client result aliases `${CLIENT_ORIGIN}/success`, `/fail` and `/cancel`; these routes must work on direct load and hard reload.
- Use live credentials only in server environment.
- Verify server-to-server validation and callback reachability.
- Test success/fail/cancel and pending states in sandbox before enabling live mode.
- Confirm order/payment state in database after callback; do not infer from browser redirect.
- Ensure webhook/callback endpoints are publicly reachable over HTTPS and idempotent.

## 7. Database and release
- Apply indexes and validators before production traffic.
- Seed only required categories, stores and securely provisioned Admin.
- Back up before schema/data changes.
- Use backward-compatible deployments where possible.
- Verify database network access, TLS and least-privilege credentials.
- Test restore procedure, not just backup creation.

## 8. CI/CD pipeline
Suggested stages:
1. Install locked dependencies.
2. Lint and format check.
3. Typecheck.
4. Unit/integration tests.
5. Build client and server.
6. Dependency/security audit.
7. Deploy staging.
8. Run smoke/E2E tests.
9. Promote to production with rollback plan.

## 9. Observability and operations
- Structured application logs with request IDs.
- Monitor API availability, latency, 4xx/5xx, database connectivity, payment outcomes and Gemini errors/quotas.
- Alert on payment callback failures and abnormal order/payment state mismatches.
- Redact tokens, credentials, payment secrets and unnecessary PII.
- Document incident response and rollback.

## 10. Go-live checklist
- [ ] Client and server deployed and healthy.
- [ ] All production environment variables set correctly.
- [ ] MongoDB network/security/indexes verified.
- [ ] CORS allows only intended origin(s).
- [ ] Every route opens directly and survives reload.
- [ ] Authenticated routes restore session after refresh.
- [ ] Role and store-level access control verified.
- [ ] Product image uploads work.
- [ ] Search/filter/pagination work with production data.
- [ ] Dashboard metrics are live aggregation results.
- [ ] SSLCommerz callback/redirect flows verified.
- [ ] Gemini endpoint works and key remains server-side.
- [ ] Responsive layouts and empty/error/loading states verified.
- [ ] README contains verified live URL, purpose, key features and actual npm packages used.
- [ ] Git history meets 20 client / 12 server meaningful commit requirement.
- [ ] Rollback and backup procedures documented.

## 11. Submission details
Before submission, update `README.md` with verified values for project name, purpose, live URL, key features, actual npm packages used, and the client/server GitHub repository URLs. `README.md` may contain public links only.

Commit history status at the documentation stage: 3 total commits, with no tracked client/server implementation commits. The assignment requires 20 meaningful client-side commits and 12 meaningful server-side commits with descriptive messages. Do not create empty or artificial commits; build the history through normal implementation work and verify the counts in the final client and server repositories.

Keep a final submission record for:
- Admin email/password (share securely through the submission form or another secure channel, not in the public repository).
- Store Manager email/password (share securely through the submission form or another secure channel).
- Live site URL.
- Server GitHub repository URL.
- Client GitHub repository URL.
Do not publish credentials in README, source control, `.env` files or any client-exposed configuration.
