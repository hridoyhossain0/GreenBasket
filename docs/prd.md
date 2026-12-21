# GreenBasket — Product Requirements Document (PRD)

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


**Project:** GreenBasket – Smart Grocery Marketplace & Delivery System  
**Source:** Assignment-10_CAT_0007.pdf  
**Status:** Product baseline for implementation  
**Scope:** Mandatory assignment requirements plus explicitly identified engineering decisions.

## 1. Product vision

GreenBasket is an online grocery marketplace connecting customers with grocery stores. Customers discover stores and grocery products, manage a cart, submit delivery details, pay using Cash on Delivery (COD) or SSLCommerz, and track orders. Store Managers manage their assigned store's products, inventory and orders. Administrators oversee platform users, stores, transactions and operational activity.

## 2. Goals

- Make grocery discovery, ordering and delivery convenient.
- Give store managers tools for product, inventory and order operations.
- Give administrators platform-wide oversight.
- Provide grocery-specific AI shopping assistance using Google Gemini.
- Deliver a responsive, accessible, reliable application suitable for production deployment.

## 3. User roles and permissions

| Role | Primary capabilities |
|---|---|
| Customer | Browse and search products, view product details, cart, checkout, pay, view/cancel eligible orders, track status, manage profile, use AI assistant. This is the UI label for the PDF's “Normal User” role. |
| Store Manager | Manage only the assigned store; manage products/inventory, incoming orders and own profile |
| Admin | Platform-wide overview, manage store managers (activate/deactivate), view transactions, manage own profile; platform administration |

**Role label convention:** UI copy uses “Customer” consistently. “Normal User” is only the PDF term mapped to the Customer role; it is not a separate role or selectable option.

**Critical authorization rule:** A Store Manager must only access and modify resources belonging to their assigned store. Role selection at registration offers Customer or Store Manager, but privileged Admin creation must be controlled outside public registration (seeded/admin-provisioned).

## 4. Functional requirements

### 4.1 Public website and navigation
- Brand navbar with GreenBasket logo/name.
- Logged out: Home, Shop, Login, Register.
- Logged in: Home, Shop, role-appropriate Dashboard, profile dropdown with Logout.
- Cart icon is visible in the public navbar and for authenticated Customers. For Customers it displays the dynamic cart item count and opens My Cart (`/cart`). For logged-out visitors it shows a count of `0`, does not create a guest cart, and clicking it routes to Login with safe `returnTo=/cart`; after login, Customers continue to My Cart while Store Managers/Admins go to their role dashboard. For authenticated Store Managers/Admins the cart icon is hidden from the authenticated navbar and mobile menu, no count is shown, and direct navigation to `/cart` redirects to the role-appropriate dashboard with a role-appropriate message.
- Responsive footer on public-facing pages.

### 4.2 Home page
- Three grocery-themed hero slides; each has heading, description, Shop Now CTA and smooth transition. All hero Shop Now buttons navigate to the Shop page with no preset filter (`/shop`).
- Dynamic featured products showing image, name, store, category, unit, price, discount, availability and Add to Cart.
- Special Offers section for active discounts, original/discounted price, discount information and Shop Now. The Special Offers Shop Now button navigates to the Shop page with the discount filter applied (for example `/shop?discounted=true`).
- Benefits: fresh and quality products, affordable prices, fast home delivery, secure payment.
- At least two additional meaningful sections (recommended: How It Works; Popular Categories; Customer Trust/Delivery Coverage).
- Motion/Framer Motion animations for viewport entry and subtle hover; respect reduced-motion preferences.

### 4.3 Shop and product details
- Shop loads available products dynamically from the API.
- Category filter, advanced search/filter challenge, pagination challenge.
- Cards show image, name, store name, category, unit, price, discount and availability; View Details opens details route.
- Product detail shows full image, name, category, description, unit, regular/discounted price, stock and store information.
- The product details page has exactly one primary Add to Cart action, placed with the quantity control. Card-level Add to Cart buttons remain only on Home/Shop product cards; the PDF's plural wording is treated as wording noise, not a requirement for multiple detail-page buttons.
- Assignment says unauthenticated visitors are redirected to Login before product details; after login, return to the intended product details route. Implement this literally unless product owner/assessor clarifies otherwise.
- Add to Cart updates persistent cart state and navbar count. Cart mutations are Customer-only; logged-out users are redirected to Login with a safe return destination and complete the add after login, while Store Manager/Admin see the action hidden or disabled.

### 4.4 Authentication
- Email/password login, Forgot Password entry point, login submit and toast errors.
- Login page includes an explicit Register link that navigates to the Registration page.
- Google social login.
- Registration fields: name, email, photo URL, password, role (Store Manager or Customer; Customer is the PDF's “Normal User”).
- Registration page includes an explicit Login link for existing users.
- Password: minimum 6 characters, at least one uppercase and one lowercase letter; show inline validation and block invalid submission.
- Successful registration redirects to Login.
- Failed registration displays an error message using a toast notification; no account is created.
- Login redirects to intended route or role-appropriate dashboard.
- Password hashing and secure session handling are server-side requirements; see `security.md`.

### 4.5 Admin dashboard
Dynamic overview metrics:
- Total Customers, Store Managers, Stores, Products, Orders, Pending Orders, Delivered Orders, Revenue from successful payments.
- List registered Store Managers; activate/deactivate accounts. `SUSPENDED` may exist as an internal/admin extension, but the PDF-required activate/deactivate behavior remains supported.
- View transactions with transaction ID, order number, customer, amount, payment status; filter by payment status.
- View/update own profile.
- Metric definitions for pending/completed orders, total sales and verified revenue are specified in `database.md` §6.

**Admin management scope interpretation:** The PDF overview paragraph mentions that administrators can manage stores, categories, users and platform activities, but the detailed Admin Dashboard section defines the mandatory UI scope: overview, Store Manager activation/deactivation, transaction viewing/filtering and profile. Admin store creation/update/manager assignment remains an API/seed prerequisite (`decisions.md` §3), not a mandatory separate dashboard page. Category management and generic user CRUD are intentionally outside mandatory scope; initial categories are seeded, and user administration is limited to the required Store Manager status actions. If the assessor requires the broader overview wording literally, add these as documented extensions without displacing mandatory requirements.

### 4.6 Store Manager dashboard
Dynamic overview:
- Total, available, low-stock and out-of-stock products.
- Total, pending and completed orders.
- Total sales.
- My Store: list products; edit/delete; refresh list after mutation.
- Add Product: upload image, choose category, enter name, description, price, unit, optional discounted price and stock quantity. The PDF field “Store Name” is displayed as a read-only, pre-filled value from the authenticated manager's assigned store; it is informative only and is never accepted as client-authoritative input. Ownership is derived server-side from the authenticated manager account, not selected or overridden in the form.
- Manage incoming orders for assigned store; display order number, customer, date, total, payment status and order status.
- Support assignment statuses: pending, confirm, cancel, Ready for Delivery, Out for Delivery; the assignment also refers to Processing. Normalize the lifecycle in `user-flows.md` and document mapping.
- View/update own profile.

### 4.7 Customer dashboard
- Dynamic total, pending, completed and cancelled order counts; recent orders/status.
- Cart lines: image, product, store, price and quantity; increase/decrease/remove; total quantity and price; proceed to checkout. Use the UI/menu label “My Cart”; the PDF label “MY Cart” is normalized for consistency. Cart and checkout actions are Customer-only: logged-out users are redirected to Login with a safe return destination, while Store Manager/Admin see cart/checkout actions (including the navbar cart icon) hidden with a role-appropriate message and are redirected to their dashboards on direct navigation.
- Checkout UI flow: Cart “Proceed to Checkout” opens the Checkout page only; the page contains the Delivery Address Form (customer name, contact number, delivery address), Order Summary and Payment Method sections in that order. The customer completes the delivery address, reviews the totals, selects COD or SSLCommerz, then clicks Place Order; order creation happens only after valid address and payment selection.
- Checkout with COD or SSLCommerz (the assignment mentions SSLCommerz; use SSLCommerz as the primary Bangladesh-oriented assignment path unless a later decision changes it).
- Payment callbacks/routes: Express verifies gateway callbacks at `/api/v1/payments/sslcommerz/success`, `/fail` and `/cancel`, then redirects the browser to the exact client result routes `/success`, `/fail` and `/cancel`. IPN is handled server-to-server at `/api/v1/payments/sslcommerz/ipn`. Persist transaction ID, payment status (Paid/Unpaid) and time; update order/payment status; clear cart after successful order placement.
- My Orders: order number, store, date, amount, payment status and order status; cancel eligible orders.
- View/update profile.

### 4.8 AI Grocery Shopping Assistant (mandatory)
- Chat interface for grocery-related questions.
- Recommend catalogue products matching customer requirements.
- Suggest alternatives for unavailable items.
- Weekly shopping lists and meal-based grocery suggestions.
- Explain units and quantities; answer general grocery questions.
- Backend endpoint integrates Google Gemini; key is server-only and sends the authoritative system prompt from `decisions.md` §10 with every request.
- Loading indicators, API error and usage-limit handling.
- Ground catalogue-specific recommendations in current catalogue data; do not invent availability or prices.

### 4.9 System-wide UX requirements
- Professional initial loading page/state.
- Skeletons for products and dashboard data.
- Submission/checkout loading indicators and disabled duplicate-submit protection.
- Custom 404 and unexpected-error pages.
- Meaningful API failure messages and navigation recovery.
- Empty states for no products, empty cart, no orders, no search results and no transactions.
- Responsive mobile/tablet/desktop layouts.
- Consistent typography, heading hierarchy, spacing, buttons, card dimensions and image ratios.
- Dashboard full-width layout, charts/graphs and profile section.
- Use current X logo if social links include X.

## 5. Non-functional requirements
- Secure secrets via environment variables; never expose database credentials, Gemini key, payment secrets or private tokens in client bundle.
- Production API must avoid CORS, 404 and 504 configuration failures.
- Deep links and page reloads must work on every route.
- Authenticated users must remain authenticated after reload of private routes.
- Payment callbacks/redirects must work on deployed domains.
- Dashboard statistics must come from API/database aggregation, not hardcoded values.
- Robust validation, authorization, observability and error handling.
- Meaningful commit history: at least 20 client commits and 12 server commits, each descriptive.
- README includes project name, purpose, live URL, key features and npm packages.

## 6. Assignment challenge requirements
1. Authentication and role-based authorization using Better Auth with its JWT plugin; Express validates bearer JWTs using the published JWKS.
2. Advanced product search and filtering.
3. MongoDB aggregation pipelines for dashboard analytics.
4. Pagination on Shop page.

## 7. Optional bonus scope (not mandatory)
- Wishlist and add-to-cart from wishlist.
- Admin coupon creation; expiry and usage-limit validation; backend discount calculation.
- Product reviews/ratings; only customers who purchased the product may review; display average rating.

Optional features must not delay mandatory assignment functionality.

## 8. Acceptance criteria
- Each role sees only its permitted dashboard and actions.
- Manager cannot read/write another store's products or orders, including by changing IDs in requests.
- All required pages use live backend data.
- Cart totals and checkout totals are calculated/validated server-side.
- Payment callback authenticity is verified server-side before marking paid.
- Product search/filter/pagination return correct results and metadata.
- Dashboard analytics use MongoDB aggregation.
- Gemini API key is not present in client assets or network requests to the browser.
- Refreshing any deployed route works; authenticated private routes restore session.
- All specified empty/loading/error states are implemented.
- Responsive UI passes agreed viewport tests.
- README, deployment configuration and commit-count requirements are satisfied.

## 9. Assumptions and locked decisions
- Database: MongoDB is explicit in the assignment; this project fixes MongoDB Atlas + the official Native Driver, with no ORM/ODM.
- Payment: This project fixes SSLCommerz as the only online gateway; COD remains available. The PDF mentions SSLCommerz/Stripe, and this implementation selects SSLCommerz.
- Store onboarding/assignment, delivery charge, discount eligibility, low-stock threshold, cancellation/refund policy and service areas are locked in `decisions.md`.
- Product details authentication gate is unusual for a marketplace; requirement is preserved rather than silently changed.


## 10.1 Locked technical constraints
- Frontend: Next.js App Router + TypeScript in `client/`.
- Backend: Express.js + TypeScript in `server/`; Express owns `/api/v1/*` and Better Auth `/api/auth/*`.
- Authentication: Better Auth with MongoDB adapter and JWT plugin. Better Auth remains the source of identity/session lifecycle; its JWT plugin provides signed JWTs for API authorization.
- Database: MongoDB Atlas with the official `mongodb` Node.js driver for all domain repositories and aggregations. No Prisma, Mongoose, Drizzle, TypeORM or other ORM/ODM. The Better Auth MongoDB adapter is an auth-library database adapter, not an application ORM.
- Payment: SSLCommerz hosted checkout, transaction validation and IPN. COD remains available.
- Next.js must not connect directly to MongoDB.
