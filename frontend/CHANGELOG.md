# Changelog

All notable changes, one section per learning branch. Format inspired by [Keep a Changelog](https://keepachangelog.com/).

## [17] Admin panel – branch `17-admin`

### Added

- Admin dashboard with KPI cards, revenue line chart and orders-by-status donut (recharts), recent orders and top products
- Products: searchable/filterable table, create/edit form with image upload (multipart, progress, drag & drop) and specifications, delete
- Categories (two-level tree), Inventory (stock adjust with reason + history), Orders (status tabs, filters) and Order detail (only valid next statuses, tracking number, cancel reason)
- Customers + detail (activate/deactivate), Reviews moderation (hide/show/delete), Coupons CRUD, Sales report with CSV export
- Every admin page lazy-loaded behind AdminRoute; full admin sidebar
- `useRequest` hook, `DataTable`/`StatCard`/`PageHeader`/`LoadError`, `ImageUploader`
- `recharts` dependency (dashboard and report charts); `vite.config.js` pre-bundles it for Vitest (`test.deps.optimizer`) so lazy admin pages load fast in tests.
- `ORDER_TRANSITIONS` (utils/constants.js) and coupon colours in `StatusBadge`.
- Tests: 144 new (589 total), coverage ~99% lines. Docs: module 17 guide, mind map 17, concepts 18 (code splitting and lazy loading) and 19 (data tables, admin UX and charts).

### Changed – UI on shadcn/ui

- Admin `DataTable` on the shadcn `Table` inside a `Card`; `StatCard`, `LoadError`, order/customer details, product form sections and charts on shadcn `Card`; admin filters on shadcn Input and NativeSelect; row actions as shadcn ghost icon buttons. Charts stay Recharts. Tests: the jsdom `ResizeObserver` stand-in reports a size so Recharts can draw.

### Differences from the reference client

- Race-safe `useRequest` loading (derived loading, ignores outdated answers, `reload()`) instead of `useEffect` + `setLoading(true)`.
- Inline load errors with "Try again" (`LoadError`); the product edit form does not send `stock` (stock changes only through Inventory, with history).
- React Hook Form + Zod for the stock dialog; `couponSchema` also checks "expiry on or after start"; extra accessible names (per-row buttons, table captions, labelled charts).
- The branch 11 placeholder `AdminDashboardPage` is replaced by the real `DashboardPage` (the `OtherPages` dashboard test now checks the real greeting and a KPI label).
- Stacked on 12–16: the scaffold copies were dropped in favour of the real `useDebounce`, `Pagination`, `RatingStars`, `OrderParts`, `StatusBadge`, `Select`/`Textarea`/`Checkbox`, `formatPrice`/`thumb`, `ORDER_STATUSES`; the admin mock's shared `GET /orders/:id` and `DELETE /reviews/:id` answer only for the admin token.

## [16] Reviews – branch `16-reviews`

### Added

- Product reviews on the product page (`ReviewSection`): average + count summary, newest-first list with pagination (5 per page).
- Eligibility-driven side box: guests get a login link (back to the product), admins a note, customers ask `GET /products/:id/reviews/eligibility` and see the write form, the server's reason, or their own review with Edit / Delete (with confirmation).
- `RatingStars` input mode: a keyboard-accessible radio group (arrows, Home/End, one Tab stop, `aria-invalid`/`aria-describedby`).
- `reviewApi` (list, eligibility, create, update, remove), `reviewSchema`, `REVIEW_LIMITS`, `REVIEWS_PER_PAGE`, `RATING_LABELS`.
- The summary updates after create/edit/delete (the page reloads the product).
- 29 new tests (445 total; MSW in-memory review API); docs: module 16, mind map 16, concept 17.

### Changed – UI on shadcn/ui

- Review form, review items and the side notes on shadcn `Card`; RatingStars input mode keeps its keyboard radio buttons (restyled only); toasts via Sonner.

### Differences from the reference

- Reference ReviewSection has no edit/delete of one's own review, no 409 refresh, no error/loading states; added here.
- Reference RatingStars input mode is five plain buttons; here it is an ARIA radio group with keyboard support.
- Admins see "Only customers can review products." (reference shows nothing).
- Stacked on 13–15: `ReviewSection` replaces branch 13's reviews placeholder inside `ProductDetails`; the page's `reloadProduct()` re-reads the product without the loading skeleton; `RatingStars` keeps 13's display mode and adds the input mode; the review mock is listed before 13's catalog mock (its `/products/:slug` falls through for other slugs).

## [15] Checkout + orders – branch `15-checkout-orders`

### Added

- **Checkout wizard** (`/checkout`): address → payment → review, with a progress stepper (`aria-current="step"`), default address pre-selected, "Add new address" modal, step validation, order note, server-side coupon preview (apply/remove, format checked with Zod first), "Place order".
- **Payments**: cash on delivery, and card via Stripe Checkout when `VITE_PAYMENT_CARD_ENABLED=true` (`paymentApi.createCheckoutSession` → https-only `redirectToPayment`). Requests carry choices only, never prices.
- **Error handling**: 403 unverified email → notice with "Resend verification email" + yellow banner; 409 out of stock → list of items + "Go to cart"; failed Stripe session → order page with "Pay now".
- **Wizard state**: `checkoutSlice` (`step`, `addressId`, `paymentMethod`, `note`, `couponCode`) with a lazy initial state from `sessionStorage` and `persistCheckout()`; reset after ordering and on logout.
- **Order success page** (`/order-success/:id`): thank you for COD; for card orders polls the order every 3 s (max 10) until Stripe's webhook marks it paid; "not confirmed yet" and "payment failed" states.
- **My orders** (`/account/orders`): status filter and pagination stored in the URL, skeletons, empty states. **Order detail** (`/account/orders/:id`): items, status timeline, totals, payment, tracking number, address, note, cancel with confirmation and optional reason, "Pay now" for unpaid card orders.
- **Components**: `OrderTimeline`, `OrderItems`, `OrderTotals`, `AddressBlock` (`components/order/OrderParts.jsx`), `StatusBadge`.
- **Navigation**: "Orders" account tab, "My orders" in the account menu and the mobile drawer.
- **Tests**: 85 new tests (416 total), coverage ~99% lines.
- **Docs**: module guide 15, mind map 15, concepts 15 (multi-step forms and wizard state) and 16 (payments from the frontend), folder READMEs.

### Changed – UI on shadcn/ui

- `StatusBadge` on the shadcn Badge; checkout steps, order summary, order list and order detail on shadcn `Card`; coupon field on shadcn Label + Input; status filter on NativeSelect. Address and payment choices stay native radio inputs (styled tiles).

### Differences from the reference client

- Card redirect uses `redirectToPayment()` (https only, `window.location.assign`) instead of `window.location.href = url`.
- Checkout derives the visible step (no address → step 1) and sends the customer back to step 1 when a remembered address disappeared; a new address from the modal is selected immediately (the reference could re-select the default because the list reloaded later).
- A remembered coupon is re-validated once on mount (no `eslint-disable` effects); unknown/expired coupons show the reason under the field instead of a toast; Enter applies the coupon.
- A 403 on place order marks the stored user unverified, so the verify notice and the banner appear.
- Card order placement shows "Taking you to secure payment…" while leaving; Stripe session errors lead to the order page.
- Orders list keeps `status`/`page` in the URL (reference: component state) and ignores stale responses.
- Order success handles `paymentStatus: 'failed'` and cancelled card orders; the cancel dialog uses a labelled `Textarea` and a "Keep order" button.
- `OrderTimeline` uses `<ol aria-label>`, `aria-current` and a red ✕ icon for a cancelled current status.
- Stacked on 12–14: uses the real `addressApi`/`AddressForm`/`Select`/`Textarea` (12), `formatPrice`/`thumb`/`Pagination` (13) and `cartApi`/`cartSlice`/`CartPage` (14); `MAX_ADDRESSES` comes from branch 12. The checkout tests install the order mock's own `/addresses` + `/cart` copies (`checkoutStoreHandlers`) with `server.use()`.

## [14] Cart + wishlist – branch `14-cart-wishlist`

### Added

- Cart page (`/cart`): quantity 1–10 and ≤ stock with hints, remove, clear with confirmation, server-calculated subtotal/shipping/total, free-shipping progress, red line issues that block checkout, "Proceed to checkout" (→ `/checkout`, branch 15).
- Wishlist page (`/account/wishlist`, new account tab): move to cart, remove.
- `cartSlice` and `wishlistSlice` (async thunks), loaded after a customer logs in, reset on logout or a dead token.
- `cartApi` and `wishlistApi` in `api/shopApi.js`.
- Navbar cart and wishlist badges (hidden for admins).
- Add to cart and wishlist heart on product cards and the product page; guests are sent to login and back; admins get a toast.
- `hooks/useCustomerAction.js`.
- Tests: stateful MSW cart/wishlist mock, slice tests, cart/wishlist page tests, wiring tests (56 new, 331 total; coverage ~99% lines).
- Docs: module 14 guide, mind map, concept 14 (async thunks, server as the source of truth).

### Changed – UI on shadcn/ui

- Navbar cart/wishlist icons as shadcn ghost icon buttons with a shadcn `Badge` count; ProductCard heart and "Add to cart" on shadcn Button; cart lines, order summary and wishlist items on shadcn `Card`; toasts via Sonner.

### Differences from the reference

- `useCustomerAction` lives in `src/hooks/` (reference: exported from ProductCard.jsx).
- Cart slice keeps a fetch `error` (cart page shows "Could not load your cart" + Try again); both slices also reset on `fetchMe.rejected`.
- Wishlist slice has an `updating` flag; WishlistPage shows a spinner on first load.
- Navbar badge links carry the count in their accessible name ("Cart (3)").
- Cart line shows a hint when "+" is disabled ("Limit: 10 per product" / "Only N in stock").
- Stacked on 13: the product route is `/product/:slug`; the disabled branch-13 buttons became the real ones (two branch-13 tests now assert the enabled buttons / the disabled out-of-stock cart button); the cart mock's own `/products` reads are opt-in (`cartCatalogReads`) so branch 13's catalog mock stays the default.

## [13] Catalog – branch `13-catalog`

### Added

- Real home page: category tiles, featured products, new arrivals (loaded in parallel), benefits row; hero gets a "Shop now" button next to the existing role-based CTA.
- Shop page `/shop`: debounced search, filter sidebar (category tree incl. sub-categories, debounced price range, minimum rating, brand, in stock only), sort menu, pagination; every filter lives in the URL query string; phone filter drawer (Escape / backdrop / ✕ close).
- Product page `/product/:slug`: gallery with thumbnails, brand, rating, price with discount, stock status ("In stock" / "Only N left" / "Out of stock"), quantity selector limited to min(10, stock) (BR-04), description, specifications table, reviews placeholder, "You may also like".
- Loading skeletons, empty states (with "Clear filters"), error states (with "Try again") and a friendly "Product not found" (404).
- `productApi` (list, getBySlug, brands), `categoryApi` (list), `categorySlice` (load-once thunk with `condition`), `ui.filterDrawerOpen`.
- Components: `PriceTag`, `RatingStars` (display), `QuantitySelector`, `Pagination`, `ProductCard`, `ProductGrid`, `FilterSidebar`. Hooks: `useDebounce`, `useDebouncedParam`.
- "Shop" link in the Navbar (desktop + mobile drawer).
- Docs: module 13 guide, mind map 13, concepts 12 (URL as state, debouncing) and 13 (data fetching, UI states, pagination UX).
- 64 new tests (275 total), coverage ~99% lines.

### Changed – UI on shadcn/ui

- Pagination and QuantitySelector on shadcn buttons; ProductCard, product gallery and review placeholder on shadcn `Card` (Card gained `asChild`); FilterSidebar and ShopPage controls on shadcn Button, Input and NativeSelect; product specifications in a shadcn `Table`. The mobile filter drawer keeps its own markup (like Modal) with shadcn styles.

### Differences from the reference client

- `categoryApi` lives in `api/shopApi.js` (per the contract), not in `productApi.js`.
- `categorySlice` helpers are `topCategories(list)` / `childCategories(list, parentId)` plus `selectCategories` / `selectCategoryStatus` (reference: `selectTopCategories`, `selectChildren`).
- Categories are fetched by the pages that need them (HomePage, ShopPage) instead of `App.jsx`; the thunk's `condition` still makes it one request per visit.
- Debounced inputs use `useDebouncedParam` (in `hooks/useDebounce.js`) instead of `useEffect` + `eslint-disable` for syncing with the URL; the search box is on the shop page (reference: Navbar search form).
- Data fetching stores "which request this answer belongs to" (`key`) and derives `loading`, plus an `ignore` flag against late answers (react-hooks v7 lint forbids `setState` synchronously in effects).
- Product details render as `<ProductDetails key={product._id} />` so image/quantity reset on navigation.
- `ProductCard` has no cart button/wishlist heart yet (`Branch 14:` comments mark the spots). On the product page "Add to cart" and the wishlist button are rendered **disabled** with `Branch 14:` comments; reviews are a placeholder marked `Branch 16:`.
- Uses the existing `CardSkeleton` (reference: `ProductCardSkeleton`).
- The home page shows ONE skeleton row (4 cards) while loading and renders "New arrivals" only after loading, so the unchanged branch-11 test (exactly 4 `card-skeleton`) still passes.

## [12] Account – branch `12-account`

### Added

- **Profile page** (`/account/profile`): account summary + log out, "Profile details" form (name, optional phone; `PUT /api/users/profile`, Navbar updates at once, "Save changes" disabled until something changed), "Change password" form (`PUT /api/users/password`; the fresh token is stored in Redux and localStorage so the user stays logged in; a wrong current password shows under the field without a logout; Google accounts see a note).
- **Addresses page** (`/account/addresses`): saved addresses (default first), add/edit in a modal, delete with confirmation, "Set as default" as an optimistic update with rollback, max-5 limit message, loading/empty/error ("Try again") states.
- **API**: `userApi.updateProfile` (authApi.js) and the new `src/api/shopApi.js` with `addressApi` (list, create, update, remove, setDefault).
- **Utils**: `PROVINCES`, `ADDRESS_LABELS`, `MAX_ADDRESSES`, `PHONE_HINT`; Zod `profileSchema`, `changePasswordSchema`, `addressSchema` (server rules and messages).
- **Components**: `Select`, `Textarea`, `Checkbox` in `common/Input.jsx`; `checkout/AddressForm.jsx` (reused by checkout in branch 15).
- **Routing/layout**: `/account/addresses` behind `ProtectedRoute`; Addresses tab in `AccountLayout`.
- **Tests**: 61 new (211 total): schemas, form fields, AddressForm, both pages, account routes; stateful MSW address mock (`tests/msw/handlers/account.js`). Coverage ~99.6% lines.
- **Docs**: module guide 12, mind map 12, concept 11 (form state and update strategies), folder READMEs.

### Changed – UI on shadcn/ui

- `Select`, `Textarea` and `Checkbox` (in `Input.jsx`) on shadcn NativeSelect, Textarea and Label; address cards and profile cards on shadcn `Card`; toasts via Sonner.

### Differences from the reference client

- `AddressBlock` is a local helper inside `AddressesPage.jsx` (the reference imports it from `components/order/OrderParts.jsx`, which arrives in branch 15).
- `AccountLayout` lists only Profile + Addresses; Orders and Wishlist tabs are added by the branches that add those routes (no tab leads to a 404).
- The Addresses page shows a load-error state with "Try again" (the reference spun forever), an accessible name on the list and per-address `aria-label`s on Edit/Delete/Set as default.
- "Set as default" is optimistic with rollback (the reference waited for the server).
- `AddressForm` sends only form fields (not `_id`, `user`, `country`, timestamps) when editing.
- The profile page keeps the branch-11 account summary and log out (the reference dropped them).

## [11] Foundation + auth – branch `main`

### Added

- **Project scaffold**: Vite 8 + React 19, `index.html`, favicon, `vercel.json` SPA rewrite, `.env.example`.
- **Tooling**: ESLint 10 flat config (react-hooks, react-refresh, jsx-a11y, prettier), Prettier (same rules as the backend), `.gitattributes` (LF), Husky + lint-staged pre-commit (lint-staged + `npm test`), GitHub Actions CI (lint, format check, coverage, build).
- **Styles**: Tailwind CSS v4 with design tokens (`primary`, `accent`, `success`, `warning`, `danger`) and shared classes (`container-page`, `card`, `input`, `label`, `link`).
- **API layer**: one shared Axios instance with a request interceptor (adds `Authorization: Bearer <token>`), a response interceptor (unwraps the body, turns errors into `{ status, message, errors }`, logs out on 401) and `authApi` / `userApi` for `/api/auth/*` and `/api/users/password`.
- **State**: Redux Toolkit store (`setupStore`) with `authSlice` (login, register, admin login, Google login, fetchMe, logout) and `uiSlice` (mobile menu); token persisted to `localStorage`.
- **Routing**: React Router 7 routes with `ProtectedRoute`, `AdminRoute`, `GuestRoute`; lazy-loaded admin pages; open-redirect-safe `?redirect=`.
- **Layouts**: `MainLayout` (Navbar, UnverifiedBanner, Footer), minimal `AccountLayout` and `AdminLayout` shells.
- **Components**: Button, Input, Spinner, Modal/ConfirmDialog, EmptyState, Badge, Skeleton; AuthCard, PasswordInput, GoogleButton (hidden without `VITE_GOOGLE_CLIENT_ID`).
- **Pages**: Login, Register, Admin login, Verify email, Forgot password, Reset password, 404, placeholder Home, placeholder Profile, placeholder Admin dashboard.
- **Tests**: 150 tests (Vitest + Testing Library + user-event + jsdom + MSW): unit tests for slices, validators, utils and the Axios interceptors; component tests; page tests for every page; guard and start-up tests. Coverage gate ≥ 85% lines (currently ~99%).
- **Docs**: README, start-here, 10 concept docs + glossary, mind maps, module guide, setup/branch-recipe/git guides, a README in every `src/` folder.

### Changed – UI on shadcn/ui

- Shared components (`Button`, `Input`, `Modal`, `Badge`, `Skeleton`, `EmptyState`, `AuthCard`, `PasswordInput`), Navbar (DropdownMenu + Sheet), layouts and pages rebuilt on **shadcn/ui** (`src/components/ui`, Radix underneath) with the same props as before. Toasts now use **Sonner** instead of react-hot-toast. The `.card/.input/.label` CSS classes are gone; `@` import alias added.

### Differences from the reference client (`_reference/shop/client`)

- `AuthCard` and `PasswordInput` moved out of `LoginPage.jsx` into `src/components/auth/` (a `.jsx` file should only export components, so Fast Refresh keeps working). `GoogleButton` extracted the same way.
- `safeRedirect()` also blocks `//evil.example` (the reference accepted any value starting with `/`).
- The store is built by `setupStore()` (fresh store per test) and `authSlice` uses a lazy initial state; token persistence moved into `utils/storage.js` + `persistToken()`.
- The 401 handler lives in `src/api/sessionExpired.js` (testable) instead of inline in `main.jsx`.
- `fetchMe` runs when `status === 'checking'` (no `eslint-disable` for hook dependencies).
- `VerifyEmailPage` only marks the logged-in user verified when the verified account **is** that user; a link without a token shows its message without an effect.
- `/account` redirects to `/account/profile`; unknown `/admin/*` URLs show the 404 page.
- `Input` links its hint/error with `aria-describedby`; `Modal` is labelled by its title.
- `recharts` is not installed yet (it arrives with the admin reports in branch 17).
- ESLint 10 is used with an npm `overrides` entry, because `eslint-plugin-jsx-a11y` still declares ESLint ≤ 9 as its peer (it uses no removed APIs).
