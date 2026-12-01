/**
 * tests/msw/fixtures/cart.js – fake products, carts and wishlists for branch 14 tests.
 *
 * WHAT: Products shaped like the real API's cards, and `cartView()`, a copy of the server's
 *       getCartWithTotals() (reference server: modules/cart/cart.service.js), so the mock API
 *       answers with exactly the shape and numbers the real server would send.
 * WHY HERE? The CLIENT never calculates totals; only the (mock) SERVER does. Tests then check
 *       that the page shows whatever the server answered.
 */

// Business rules of the server (BR-02 shipping, BR-04 quantity limit)
export const SHIPPING_FEE = 250;
export const FREE_SHIPPING_MIN = 5000;
export const MAX_CART_QTY = 10;

// A normal product: plenty of stock
export const phone = {
  _id: '66a000000000000000000001',
  name: 'Galaxy Phone',
  slug: 'galaxy-phone',
  brand: 'Samsung',
  price: 2000,
  compareAtPrice: 2500,
  images: [{ url: 'https://res.cloudinary.com/demo/image/upload/phone.jpg', publicId: 'phone' }],
  stock: 20,
  ratingAverage: 4.5,
  ratingCount: 12,
  isActive: true,
  description: 'A great phone.',
};

// Only 3 in stock: the quantity selector must stop at 3, not at 10
export const headphones = {
  _id: '66a000000000000000000002',
  name: 'Wireless Headphones',
  slug: 'wireless-headphones',
  brand: 'Sony',
  price: 1500,
  compareAtPrice: null,
  images: [{ url: 'https://res.cloudinary.com/demo/image/upload/hp.jpg', publicId: 'hp' }],
  stock: 3,
  ratingAverage: 4,
  ratingCount: 3,
  isActive: true,
  description: 'Quiet and comfy.',
};

// Sold out: cannot be added or moved to the cart
export const soldOut = {
  _id: '66a000000000000000000003',
  name: 'Smart Watch',
  slug: 'smart-watch',
  brand: 'Apple',
  price: 9000,
  compareAtPrice: null,
  images: [{ url: 'https://res.cloudinary.com/demo/image/upload/watch.jpg', publicId: 'watch' }],
  stock: 0,
  ratingAverage: 0,
  ratingCount: 0,
  isActive: true,
  description: 'Tells the time.',
};

export const products = [phone, headphones, soldOut];
export const findProduct = (id) => products.find((p) => p._id === id);

/**
 * The server's cart calculation, line by line (same rules as cart.service.js):
 *  - a line with an `issue` (inactive, out of stock, not enough stock) does NOT count
 *  - shipping is Rs 250 below Rs 5,000, free from Rs 5,000, and 0 for an empty cart
 * @param lines [{ product, quantity }] where `product` is a full product object
 */
export function cartView(lines) {
  let subtotal = 0;
  let itemCount = 0;
  const items = lines.map(({ product: p, quantity }) => {
    let issue = null;
    if (!p.isActive) issue = 'This product is no longer available';
    else if (p.stock === 0) issue = 'Out of stock';
    else if (p.stock < quantity) issue = `Only ${p.stock} left in stock`;
    const lineTotal = p.price * quantity;
    if (!issue) {
      subtotal += lineTotal;
      itemCount += quantity;
    }
    return {
      product: {
        _id: p._id,
        name: p.name,
        slug: p.slug,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        image: p.images[0]?.url,
        stock: p.stock,
        isActive: p.isActive,
      },
      quantity,
      lineTotal,
      issue,
    };
  });
  let shipping = 0;
  if (subtotal > 0) shipping = subtotal >= FREE_SHIPPING_MIN ? 0 : SHIPPING_FEE;
  return {
    items,
    itemCount,
    subtotal,
    shipping,
    total: subtotal + shipping,
    hasIssues: items.some((i) => i.issue),
    freeShippingMin: FREE_SHIPPING_MIN,
  };
}

// The wishlist answer: { productIds, items } (inactive products are hidden by the server)
export const wishlistView = (list) => ({
  productIds: list.map((p) => p._id),
  items: list.filter((p) => p.isActive),
});

// Ready-made answers for tests that override a handler
export const emptyCart = cartView([]);
// 2 phones (4,000) + 1 headphones (1,500) = 5,500 → free shipping
export const fullCart = cartView([
  { product: phone, quantity: 2 },
  { product: headphones, quantity: 1 },
]);
