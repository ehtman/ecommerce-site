/**
 * src/utils/constants.js – fixed values shared by the whole client.
 *
 * WHAT: Settings read from the environment (VITE_* variables) and app-wide constants.
 * WHY:  "Magic values" typed in many files are easy to mistype. Naming them once here
 *       makes the code readable and safe to change.
 * USED BY: api/axios.js, store/slices/authSlice.js, routes/guards.jsx, auth pages, and the
 *          checkout/order pages (branch 15).
 *
 * ABOUT import.meta.env: Vite replaces `import.meta.env.VITE_SOMETHING` with the value from
 * `.env` WHEN IT BUILDS the app. Only names starting with VITE_ are exposed, and they end up
 * inside the public JavaScript bundle, so NEVER put a secret in a VITE_ variable.
 */

// Base URL of the REST API. Falls back to the learning backend's default port.
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Google sign-in is optional: an empty id hides the Google button everywhere.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

// Card payments (Stripe) must match the server setting. Used from branch 15 (checkout).
// Env values are always TEXT, so we compare with the string 'true'.
export const CARD_ENABLED = import.meta.env.VITE_PAYMENT_CARD_ENABLED === 'true';

// Who a user is. Same values as the server's ROLES constant.
export const ROLES = Object.freeze({ CUSTOMER: 'customer', ADMIN: 'admin' });

// The key under which the JWT is saved in localStorage (see utils/storage.js).
export const TOKEN_STORAGE_KEY = 'token';

// Abort a request that takes longer than this (milliseconds), so the UI never hangs forever.
export const REQUEST_TIMEOUT_MS = 15000;

// Shown under "new password" fields. Mirrors the server's password policy.
export const PASSWORD_HINT = '8–64 characters with a letter and a number';

// ----- Account (branch 12) -----

// The provinces/territories a delivery address may be in. EXACTLY the server's list
// (server/src/config/constants.js), so the dropdown can never offer a value the API rejects.
// Object.freeze makes the array read-only: nobody can accidentally push a new province.
export const PROVINCES = Object.freeze([
  'Punjab',
  'Sindh',
  'KPK',
  'Balochistan',
  'Islamabad',
  'GB',
  'AJK',
]);

// The small tag a customer puts on an address so they recognise it in a list
export const ADDRESS_LABELS = Object.freeze(['Home', 'Work', 'Other']);

// A customer may save at most this many addresses (server: LIMITS.MAX_ADDRESSES)
export const MAX_ADDRESSES = 5;

// Shown under phone fields: the format the server accepts (a Pakistani mobile number)
export const PHONE_HINT = '11 digits starting with 03, e.g. 03001234567';

// ----- Catalog (branch 13) -----
// Used by the shop, home and product pages and the catalog components.

// How many products one page of the shop shows. The server's default page size is 12 too
// (shopease-learning/server: utils/pagination.js), so URLs without ?limit look the same.
export const PRODUCTS_PER_PAGE = 12;

// How many products each home page row asks for ("Featured", "New arrivals")
export const HOME_SECTION_LIMIT = 8;

// Business rule BR-04: one cart line may hold at most 10 pieces (and never more than the stock).
// The quantity selector on the product page uses it now; the cart (branch 14) enforces it too.
export const MAX_CART_QTY = 10;

// "Only 3 left" is shown when the stock is at or below this number (same as the admin's low-stock list)
export const LOW_STOCK = 5;

// How long the search box waits after the LAST key press before searching (milliseconds).
// See hooks/useDebounce.js and docs/concepts/12-url-state-and-debouncing.md.
export const SEARCH_DEBOUNCE_MS = 400;

// The sort choices of the shop page. `value` is sent as ?sort= and must match a key of the
// server's SORTS whitelist (products/product.query.js); unknown values fall back to "newest".
export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'popular', label: 'Most popular' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Top rated' },
];

// The "minimum rating" radio buttons of the filter sidebar (4★ & up, 3★ & up, 2★ & up)
export const RATING_FILTERS = [4, 3, 2];

// ----- Checkout + orders (branch 15) -----

// Every status an order can have, in the order it normally moves through them.
// Same values as the server's ORDER_STATUS. Used for the "filter by status" dropdown.
export const ORDER_STATUSES = [
  'pending',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

// A CUSTOMER may cancel only before the shop starts packing (server: isCancellableByCustomer).
// The server checks this again; we only use it to hide the "Cancel order" button.
export const CUSTOMER_CANCELLABLE = ['pending', 'confirmed'];

// Which status may follow which (the server's transition table, ORDER_TRANSITIONS). The admin
// order page (branch 17) only offers these next steps; the server refuses any other jump.
export const ORDER_TRANSITIONS = Object.freeze({
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
});

// How an order is paid. The values are exactly what POST /orders expects.
export const PAYMENT_METHODS = Object.freeze({ COD: 'COD', CARD: 'CARD' });

// MAX_ADDRESSES (5) is defined in the Account block above (branch 12); checkout reuses it.

// Limits copied from the server's order validation (note on an order, reason for cancelling)
export const ORDER_NOTE_MAX = 300;
export const CANCEL_REASON_MAX = 200;

// After Stripe sends the customer back, the order becomes "paid" only when Stripe's WEBHOOK
// reaches our server (a few seconds later). The success page asks again every 3 s, 10 times.
export const PAYMENT_POLL_INTERVAL_MS = 3000;
export const PAYMENT_POLL_MAX_TRIES = 10;

// ---------- Reviews (branch 16) ----------
// Same limits as the server's review rules (server/src/modules/reviews/review.validation.js).
// Keeping them here lets the Zod schema, the form hints and the tests share ONE number.
export const REVIEW_LIMITS = Object.freeze({
  TITLE_MAX: 80, // the optional headline
  COMMENT_MIN: 10, // a review must say a little more than "good"
  COMMENT_MAX: 1000, // and stay readable
});

// Reviews shown per page under a product. The server's default is also 5 (max 20).
export const REVIEWS_PER_PAGE = 5;

// The words a screen reader says for each star, and the hint under the stars.
// Index 0 is unused so that RATING_LABELS[3] is the label for 3 stars.
export const RATING_LABELS = Object.freeze(['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']);

// ----- Admin panel (branch 17) -----

// Payment states an order can be in (filter on the admin Orders page). Same as the server.
export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

// Periods the dashboard can summarise. `value` is what GET /admin/dashboard/stats?range= expects.
export const DASHBOARD_RANGES = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '12m', label: 'Last 12 months' },
];

// Stock colours on the admin tables: red at LOW or less, amber at WARNING or less
export const STOCK_LEVELS = Object.freeze({ LOW: 5, WARNING: 15 });

// Image upload rules. They copy the server's upload middleware (multer: 2 MB, JPG/PNG/WEBP),
// so a wrong file is refused in the browser before we waste a slow upload.
export const IMAGE_UPLOAD = Object.freeze({
  TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  MAX_BYTES: 2 * 1024 * 1024,
  MAX_FILES: 5, // a product has at most 5 images
});
