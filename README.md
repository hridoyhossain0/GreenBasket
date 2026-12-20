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
- [Design](docs/design.md)
- [User flows](docs/user-flows.md)
- [Architecture](docs/architecture.md)
- [API contract](docs/api.md)
- [Database](docs/database.md)
- [Security](docs/security.md)
- [Setup](docs/setup.md)
- [Testing](docs/testing.md)
- [Deployment](docs/deployment.md)

## Environment files
Use `server/.env` for all secrets and database credentials. `client/.env.local` may contain only public frontend configuration such as the API/auth base URL and public Google OAuth client ID. Never expose MongoDB URI, `BETTER_AUTH_SECRET`, Gemini key or SSLCommerz store password to the browser.

## Live URL
Not deployed yet.

## npm packages
Implementation packages are not installed yet. Planned core packages include `next`, `react`, `better-auth`, the Better Auth MongoDB adapter package, `mongodb`, `express`, `jose`, `typescript` and `framer-motion`. Confirm exact package names and versions against current official documentation when implementation begins. No ORM/ODM packages will be used.

## Official integration references
- Better Auth installation: https://better-auth.com/docs/installation
- Better Auth MongoDB adapter: https://better-auth.com/docs/adapters/mongo
- Better Auth Express integration: https://better-auth.com/docs/integrations/express
- Better Auth Next.js integration: https://better-auth.com/docs/integrations/next
- Better Auth JWT plugin: https://better-auth.com/docs/plugins/jwt
- SSLCommerz developer documentation: https://developer.sslcommerz.com/doc/v4/

## Source assignment
`Assignment-10_CAT_0007.pdf` (13 pages), supplied with this project request.
