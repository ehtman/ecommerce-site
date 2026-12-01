/**
 * tests/msw/handlers/cart.js – the MOCK API for branch 14: cart + wishlist (+ optional
 * catalog reads for this file's own products, `cartCatalogReads`).
 *
 * WHAT: A tiny in-memory "database" (cartLines, wishlist) and handlers that behave like the
 *       real routes: same validation, same error messages, same response shapes.
 * WHY STATEFUL? A cart test clicks "+" and expects the NEXT answer to contain the new
 *       quantity, exactly like a real server. Call `resetCartMock()` in beforeEach so every
 *       test starts from an empty cart and wishlist, and `seedCart` / `seedWishlist` to start
 *       from a ready-made one.
 * WIRED IN: tests/msw/handlers.js spreads `cartHandlers` into the default handler list.
 * NOTE: `ok`/`fail` come from ../handlers (which imports THIS file). That circle is safe
 *       because they are only CALLED inside the callbacks, long after both files loaded.
 */
import { http } from 'msw';
import { API_URL } from '../../../src/utils/constants';
import { ok, fail } from '../handlers';
import { CUSTOMER_TOKEN } from '../fixtures';
import { MAX_CART_QTY, cartView, findProduct, products, wishlistView } from '../fixtures/cart';

const url = (path) => `${API_URL}${path}`;

// ----- the in-memory database -----
let cartLines = []; // [{ product, quantity }]
let wishlist = []; // [product]

export function resetCartMock() {
  cartLines = [];
  wishlist = [];
}
// seedCart([{ product: phone, quantity: 2 }])
export const seedCart = (lines) => {
  cartLines = lines.map((l) => ({ ...l }));
};
export const seedWishlist = (list) => {
  wishlist = [...list];
};

// Like `protect` + `authorize('customer')`: only the customer token may use these routes
function guard(request) {
  const header = request.headers.get('authorization');
  if (!header) return fail(401, 'Not authorized, no token');
  if (header !== `Bearer ${CUSTOMER_TOKEN}`)
    return fail(403, 'You do not have permission to do this');
  return null;
}

// Same checks as the server's checkQuantity() (BR-04 and stock)
function checkQuantity(product, quantity) {
  if (quantity > MAX_CART_QTY) return `You can buy at most ${MAX_CART_QTY} of one product`;
  if (product.stock === 0) return `${product.name} is out of stock`;
  if (quantity > product.stock) return `Only ${product.stock} of ${product.name} left in stock`;
  return null;
}

const validQty = (q) => Number.isInteger(q) && q >= 1 && q <= MAX_CART_QTY;

export const cartHandlers = [
  // ----- cart -----
  http.get(
    url('/cart'),
    ({ request }) => guard(request) || ok('Cart fetched', cartView(cartLines)),
  ),

  http.post(url('/cart/items'), async ({ request }) => {
    const denied = guard(request);
    if (denied) return denied;
    const { productId, quantity } = await request.json();
    if (!validQty(quantity))
      return fail(400, 'Validation failed', [
        { field: 'quantity', message: 'Quantity must be 1–10' },
      ]);
    const product = findProduct(productId);
    if (!product) return fail(404, 'Product not found');
    const line = cartLines.find((l) => l.product._id === productId);
    const newQty = (line?.quantity || 0) + quantity; // same product → quantities are added
    const problem = checkQuantity(product, newQty);
    if (problem) return fail(400, problem);
    if (line) line.quantity = newQty;
    else cartLines.push({ product, quantity });
    return ok('Added to cart', cartView(cartLines));
  }),

  http.put(url('/cart/items/:productId'), async ({ request, params }) => {
    const denied = guard(request);
    if (denied) return denied;
    const { quantity } = await request.json();
    if (!validQty(quantity))
      return fail(400, 'Validation failed', [
        { field: 'quantity', message: 'Quantity must be 1–10' },
      ]);
    const line = cartLines.find((l) => l.product._id === params.productId);
    if (!line) return fail(404, 'Item not in cart');
    const problem = checkQuantity(line.product, quantity);
    if (problem) return fail(400, problem);
    line.quantity = quantity;
    return ok('Cart updated', cartView(cartLines));
  }),

  http.delete(url('/cart/items/:productId'), ({ request, params }) => {
    const denied = guard(request);
    if (denied) return denied;
    cartLines = cartLines.filter((l) => l.product._id !== params.productId);
    return ok('Item removed', cartView(cartLines));
  }),

  http.delete(url('/cart'), ({ request }) => {
    const denied = guard(request);
    if (denied) return denied;
    cartLines = [];
    return ok('Cart cleared', cartView(cartLines));
  }),

  // ----- wishlist -----
  http.get(
    url('/wishlist'),
    ({ request }) => guard(request) || ok('Wishlist fetched', wishlistView(wishlist)),
  ),

  http.post(url('/wishlist/:productId'), ({ request, params }) => {
    const denied = guard(request);
    if (denied) return denied;
    const product = findProduct(params.productId);
    if (!product) return fail(404, 'Product not found');
    if (!wishlist.includes(product)) wishlist.push(product); // like $addToSet: no duplicates
    return ok('Added to wishlist', wishlistView(wishlist));
  }),

  http.delete(url('/wishlist/:productId'), ({ request, params }) => {
    const denied = guard(request);
    if (denied) return denied;
    wishlist = wishlist.filter((p) => p._id !== params.productId);
    return ok('Removed from wishlist', wishlistView(wishlist));
  }),
];

/*
 * Catalog reads that serve THIS file's products (phone, headphones, sold-out watch), so the
 * real shop/product pages show items whose ids the cart mock knows. NOT in the default list:
 * branch 13's catalog handlers own /products there. Tests that click cart buttons on those
 * pages switch them on with `server.use(...cartCatalogReads)`.
 */
export const cartCatalogReads = [
  http.get(url('/products'), () => ok('Products fetched', products)),
  http.get(url('/products/:slug'), ({ params }) => {
    const product = products.find((p) => p.slug === params.slug);
    return product ? ok('Product fetched', product) : fail(404, 'Product not found');
  }),
];
