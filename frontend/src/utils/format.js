/**
 * src/utils/format.js – small helpers that turn data into text for the screen.
 *
 * WHAT: formatDate (dates for people) and applyServerErrors (server field errors → form).
 * WHY:  The same formatting is needed on many pages. One helper = one look everywhere.
 * USED BY: auth pages and the profile page; formatPrice/discountPercent/thumb: catalog, cart
 *          and order pages (13–15); paymentLabel: checkout and order pages (15).
 *          Branch 17: downloadCsv (admin sales report export), categoryOptionLabel.
 */

// "2026-11-17T10:00:00.000Z" → "17 Nov 2026" (and "17 Nov 2026, 15:00" with time)
export function formatDate(date, withTime = false) {
  if (!date) return ''; // nothing to show (e.g. a field the server did not send)
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  if (withTime) Object.assign(options, { hour: '2-digit', minute: '2-digit' });
  // 'en-GB' gives day-month-year order, which matches how dates are read in Pakistan
  return new Date(date).toLocaleString('en-GB', options);
}

/**
 * Shows server validation errors under the matching form inputs.
 *
 * The API answers a bad request with: { message, errors: [{ field: 'email', message: '…' }] }
 * (our axios interceptor keeps `errors`). React Hook Form's setError() puts each message
 * under the input with the same name, exactly like a client-side Zod error.
 * Example: the server says "Email already registered" → shown under the Email field.
 */
export function applyServerErrors(err, setError) {
  (err?.errors || []).forEach(({ field, message }) => {
    // `type: 'server'` lets us tell server errors apart from Zod errors if we ever need to
    if (field) setError(field, { type: 'server', message });
  });
}

// ----- Catalog (branch 13) -----
// Used by PriceTag, ProductCard and ProductDetailPage.

// Business rule BR-01: prices are WHOLE rupees, shown as "Rs 1,200".
// toLocaleString('en-PK') adds the thousands separators the way they are written in Pakistan.
// `Number(amount || 0)` turns undefined/null into 0, so a missing price never shows "Rs NaN".
export const formatPrice = (amount) => `Rs ${Number(amount || 0).toLocaleString('en-PK')}`;

// How many percent cheaper than the "compare at" (old) price? 3000 → 2400 = 20.
// Returns 0 when there is no old price or it is not higher, so callers can write `off > 0 && …`.
export const discountPercent = (price, compareAtPrice) =>
  compareAtPrice && compareAtPrice > price
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

/**
 * A smaller copy of a Cloudinary image, for cards and thumbnails.
 *
 * Cloudinary can resize an image ON THE FLY when we put instructions in its URL:
 *   …/upload/shoe.jpg  →  …/upload/w_400,h_400,c_fill,f_auto,q_auto/shoe.jpg
 * (width/height 400, crop to fill, best format and quality for this browser). A card then
 * downloads ~30 kB instead of a 2 MB original. Any other URL is returned unchanged.
 */
export const thumb = (url, size = 400) => {
  if (!url || !url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/w_${size},h_${size},c_fill,f_auto,q_auto/`);
};

// ----- Checkout + orders (branch 15) -----

// "COD" → "Cash on Delivery", "CARD" → "Card (Stripe)": what people read instead of codes
export const paymentLabel = (method) => (method === 'CARD' ? 'Card (Stripe)' : 'Cash on Delivery');

/**
 * Builds a CSV file IN THE BROWSER and downloads it (used by the admin sales report).
 *
 * HOW: 1) every cell is wrapped in quotes and inner quotes are doubled (CSV escaping),
 *      2) a Blob is an in-memory file; URL.createObjectURL gives it a temporary "blob:" URL,
 *      3) clicking a hidden <a download> link with that URL saves the file,
 *      4) revokeObjectURL frees the memory again.
 * rows: an array of arrays, e.g. [['Period', 'Revenue'], ['2026-11-01', 1200]]
 */
export function downloadCsv(filename, rows) {
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`; // null/undefined → empty cell
  const csv = rows.map((row) => row.map(escape).join(',')).join('\n'); // one line per row
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  link.download = filename; // the `download` attribute = "save the file, do not open it"
  link.click();
  URL.revokeObjectURL(link.href);
}

// "— Mugs" for a sub-category, so the two category levels are visible inside a <select>
export const categoryOptionLabel = (c) => (c.parent ? `— ${c.name}` : c.name);
