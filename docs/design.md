# GreenBasket — UI/UX Design Specification

> **Locked implementation stack (applies to this document):** Client = Next.js App Router + TypeScript; API = Express.js + TypeScript; authentication = Better Auth hosted by Express + Better Auth JWT plugin; database = MongoDB Atlas + official MongoDB Node.js Native Driver; no ORM/ODM; online payment = SSLCommerz; AI = Google Gemini API. Keep `client/` and `server/` separate.


## 1. Design direction

Create a distinctive, modern grocery marketplace identity: fresh, trustworthy, clean and practical. Do not copy an existing assignment/module design. Use grocery photography with consistent crops, clear hierarchy and restrained motion.

## 2. Visual system

Suggested starting tokens (final values may be tuned during implementation):
- Primary: deep leafy green `#176B45`
- Primary hover: `#125638`
- Accent: fresh lime `#B7D96B`
- Warm background: `#F7F8F3`
- Surface: `#FFFFFF`
- Main text: `#18231D`
- Muted text: `#65736A`
- Border: `#E3E9E2`
- Success: `#238653`; warning: `#B7791F`; danger: `#C2413B`
- Use semantic CSS variables; do not hardcode unrelated colors throughout components.

Typography:
- Use a highly legible sans-serif family with Bengali/Latin glyph support if localization is added.
- Establish a type scale for display, page title, section title, card title, body, caption and labels.
- Maintain consistent heading style across sections and pages.

Spacing and layout:
- Use an 8px-oriented spacing scale.
- Main content max-width around 1200–1280px, fluid gutters.
- Use consistent card radius, border, shadow and button height.
- Product cards must have equal dimensions within a grid; images use a fixed aspect ratio and `object-fit: cover`.
- Avoid dense dashboard tables on small screens; allow horizontal table scrolling or responsive row cards.

## 3. Components

### Authentication
- Login page shows a visible Register link that navigates to the Registration page.
- Register page shows a visible Login link for existing users that navigates back to the Login page.
- Register page shows role selection for email/password registration: Customer or Store Manager. UI copy uses “Customer” consistently; the PDF term “Normal User” refers to the same role and is not shown as a separate option.
- Registration failure is shown in a toast notification with a safe, human-readable error message; invalid input also remains visible in the form.
- Google social sign-up always creates a Customer account and must not present or imply role selection; helper text should make this clear.

### Global
- Public navbar, authenticated navbar, mobile navigation drawer, footer.
- Cart icon state is role-specific: Customers see the icon with a dynamic count and it opens `/cart`; logged-out visitors see the icon with a `0` count, no guest cart is created, and clicking it opens Login with safe `returnTo=/cart`; authenticated Store Managers/Admins do not see the icon or count in the authenticated navbar/mobile menu, and direct `/cart` navigation redirects to their dashboard with a role-appropriate message.
- Primary/secondary/tertiary buttons, icon button, form field, select, checkbox, toast, modal, confirmation dialog.
- Skeleton blocks, spinner, empty state, error state, pagination.
- Product card inventory for featured/offer/shop grids: image, name, store name, category, unit, price, original/discounted price, discount badge, availability/stock indicator and Add to Cart where permitted.
- Add to Cart on featured/offer/shop cards is Customer-only: logged-out clicks redirect to Login with a safe return destination and complete the add after login; Store Manager/Admin see the action hidden or disabled with a role-appropriate message.
- Avatar/profile menu, role-aware dashboard sidebar.

### Home
- Hero carousel with three slides and accessible previous/next controls. Each hero Shop Now button opens `/shop` with no preset filter.
- Featured product grid, offers grid, benefit cards, How It Works section, additional editorial/category section.
- Special Offers Shop Now button opens `/shop` with the discount filter applied (for example `/shop?discounted=true`).
- Ensure CTA labels are descriptive and clickable targets are accessible.

### Shop and product details
- Search input with clear action.
- Filter panel: category, availability, price range, discount/sort options as supported.
- Active-filter chips and clear-all.
- Product grid and pagination controls. Shop product cards use the shared inventory above, including store name.
- Shop shows a “No search results” empty state when search/filters return no products, with a clear-filters or browse-all action.
- Details gallery, store summary, stock status, unit/price, quantity control and exactly one primary Add to Cart action.

### Dashboards
- Shared shell with sidebar, topbar, profile control, responsive navigation.
- Add Product form displays “Store Name” as a read-only, pre-filled field from the manager's assigned store; it is informational context, not an editable or client-authoritative input.
- Metric cards sourced from API.
- Charts with labels, legends and accessible tabular alternatives.
- Data tables with loading, empty, error and pagination states.
- Order-status badges and manager action buttons use the friendly UI labels from the mapping table in `user-flows.md` §4 (Pending, Confirmed, Processing, Ready for Delivery, Out for Delivery, Cancelled, Delivered); API/database values remain normalized enums.
- Confirmation before destructive actions and explicit success/failure feedback.

### Customer checkout
- UI/menu label is “My Cart” (sentence case); the PDF label “MY Cart” is normalized for consistency. The dashboard route/menu entry must clearly read “My Cart”.
- My Cart and Checkout are Customer-only; logged-out users are redirected to Login with a safe return destination, while Store Manager/Admin see a role-appropriate message and are redirected to their dashboard.
- My Cart “Proceed to Checkout” opens the Checkout page only; it must not create an order or start payment.
- Checkout page ordering: Delivery Address Form first, then Order Summary, then Payment Method and Place Order.
- Delivery information form with inline validation; the address must be valid before Place Order is enabled.
- Order summary showing subtotal, discount, delivery fee and payable total.
- Payment method selection: COD / SSLCommerz; a method must be selected before Place Order is enabled.
- Clear order confirmation and payment result pages. The payment result aliases are the exact browser routes `/success`, `/fail` and `/cancel`; they display authoritative status and provide order-tracking or retry navigation.

### AI assistant
- Floating launcher or dedicated assistant page.
- Chat bubbles, suggested prompts, typing/loading state, retry state and product recommendation cards.
- Explain when a recommendation is general advice versus a live catalogue result.

## 4. Responsive behavior

- Mobile: single-column product grid, compact navbar/drawer, stacked checkout, dashboard sidebar becomes drawer, tables become cards or scroll containers.
- Tablet: two-column product grid where space allows; dashboard cards in two columns.
- Desktop: 3–4 product columns depending on width; dashboard sidebar and multi-column metrics.
- Test at narrow mobile, standard mobile, tablet, laptop and wide desktop widths.

## 5. Motion and accessibility

- Use Framer Motion / Motion for subtle section reveal and hover transitions.
- Keep animation short and purposeful; avoid layout shifts and excessive movement.
- Respect `prefers-reduced-motion`.
- Full keyboard navigation, visible focus rings, semantic landmarks, form labels, sufficient contrast, alt text and accessible dialog behavior.
- Do not rely on color alone to communicate stock/payment/order status.

## 6. Page inventory

| Area | Pages / views |
|---|---|
| Public | Home, Shop, Product Details (auth-gated; redirects to Login), Login, Register, Forgot Password |
| Shared | 404, Error, Loading, Payment Result (`/success`, `/fail`, `/cancel`) |
| Customer | Overview, My Cart (normalized from PDF “MY Cart”), Delivery/Checkout, My Orders, Profile, AI Assistant |
| Store Manager | Overview, My Store/Products, Add Product, Edit Product, Manage Orders, Profile |
| Admin | Overview, Store Managers, Transactions, Profile |

Admin page inventory follows the detailed Admin Dashboard requirements. No separate Stores, Categories or generic User Management page is mandatory; store management is an API/seed prerequisite and category management is out of mandatory scope.

## 7. Content and states
Every data-driven view must define initial loading, skeleton loading, success, empty, API error, permission denied and stale-session behavior. Use clear human language; never expose stack traces or raw database errors.


## 8. Next.js implementation notes
- Use the Next.js App Router for public pages, role dashboards and route-level loading/error/not-found UI.
- Keep reusable UI and design tokens in the client application; never import server-only secrets or MongoDB code into client components.
- Use the Better Auth React client for sign-in/sign-up/session UI. Auth API origin is the Express server.
- Protect sensitive data on the Express API even when Next.js middleware/server components also gate navigation; client-side route guards are not authorization.
