# GreenBasket

**GreenBasket – Smart Grocery Marketplace & Delivery System**

A documentation-first project based on `Assignment-10_CAT_0007.pdf`. GreenBasket connects grocery customers with stores and provides product discovery, cart, checkout, payments, order tracking, store operations, admin oversight and a Google Gemini grocery assistant.

## Locked technology stack
- **Client:** Next.js App Router + TypeScript (`client/`)
- **Server:** Express.js + Node.js + TypeScript (`server/`)
- **Authentication:** Better Auth + MongoDB adapter + JWT plugin
- **Database:** MongoDB Atlas + official MongoDB Node.js Native Driver
- **ORM/ODM:** None. No Prisma, Mongoose, Drizzle, TypeORM or equivalent. Better Auth's own MongoDB adapter is used only for Better Auth-managed auth data.
- **Payment:** SSLCommerz only (plus Cash on Delivery)
- **AI:** Google Gemini API
- **Motion:** Framer Motion / Motion

## PDF deviation/selection
The assignment PDF mentions “SSLCommerz/STRIPE”. Stripe is not implemented; SSLCommerz is selected as the single online payment gateway per the locked stack, with Cash on Delivery also supported.

## Current repository state
- `client/` — intentionally empty; no frontend application code yet.
- `server/` — intentionally empty; no backend application code yet.
- `docs/` — full project requirements and implementation specifications.

## Key planned features
- Customer, Store Manager and Admin experiences.
- Product catalogue, search, filters and pagination.
- Cart, delivery checkout, COD and SSLCommerz.
- Store-scoped inventory and order management.
- MongoDB aggregation-powered dashboards.
- Better Auth authentication with JWT-protected Express APIs.
- Google Gemini grocery shopping assistant.
- Responsive UI, loading/empty/error states and secure deployment.

## Documentation
- [PRD](docs/prd.md)
- [Decisions](docs/decisions.md)
- [Design](docs/design.md)
- [User flows](docs/user-flows.md)
- [Architecture](docs/architecture.md)
- [API contract](docs/api.md)
- [OpenAPI contract](docs/openapi.yaml)
- [Error codes](docs/error-codes.md)
- [Database](docs/database.md)
- [Security](docs/security.md)
- [Setup](docs/setup.md)
- [Testing](docs/testing.md)
- [Deployment](docs/deployment.md)

## Environment files
Use `server/.env` for all secrets and database credentials, including Google OAuth client credentials. `client/.env.local` may contain only public frontend configuration such as the API/auth base URL. Never expose MongoDB URI, `BETTER_AUTH_SECRET`, Google OAuth client secret, Gemini key or SSLCommerz store password to the browser.

## Live URL
TODO: replace with the verified deployed site URL before submission.

## npm packages used
At submission, replace this section with the actual dependency lists from `client/package.json` and `server/package.json`, including exact versions where practical.

Planned core packages (documentation-stage reference only): `next`, `react`, `better-auth`, the Better Auth MongoDB adapter package, `mongodb`, `express`, `jose`, `typescript` and `framer-motion`. No ORM/ODM packages will be used.

## Official integration references
- Better Auth installation: https://better-auth.com/docs/installation
- Better Auth MongoDB adapter: https://better-auth.com/docs/adapters/mongo
- Better Auth Express integration: https://better-auth.com/docs/integrations/express
- Better Auth Next.js integration: https://better-auth.com/docs/integrations/next
- Better Auth JWT plugin: https://better-auth.com/docs/plugins/jwt
- SSLCommerz developer documentation: https://developer.sslcommerz.com/doc/v4/

## Submission readiness
Before submission, verify this README contains the project name, purpose, verified live URL, key features and actual npm packages used. Also update the repository state section if `client/` and `server/` are no longer empty.

Required links to add here and include in the submission form:
- Live site: TODO
- Server GitHub repository: TODO
- Client GitHub repository: TODO

Credentials required by the assignment (Admin and Store Manager email/password) must not be placed in this README, source code, `.env` files or Git history. Share them only through the assignment submission form or another secure channel. See `docs/deployment.md` §11.

### Commit history requirement
The PDF requires at least **20 meaningful client-side commits** and **12 meaningful server-side commits** with descriptive commit messages. Current status: **not met**. The repository has 3 documentation-stage commits total and no tracked client/server implementation history. This cannot be satisfied by documentation edits or empty/artificial commits; it must be achieved through normal feature-by-feature implementation in the separate client and server repositories. Update this status with verified counts before submission.

## Source assignment
`Assignment-10_CAT_0007.pdf` (13 pages), supplied with this project request.
