/**
 * tests/msw/fixtures/catalog.js – fake categories and products for the catalog tests (branch 13).
 *
 * WHAT: Shaped EXACTLY like the real server's answers:
 *       - GET /api/categories → category documents (parent = null or the parent's _id)
 *       - GET /api/products    → "card" fields of each product (no description/specifications)
 *       - GET /api/products/:slug → the full product, category populated { _id, name, slug, parent }
 * WHY:  Realistic data makes tests catch real mistakes (e.g. a missing `?.` on category).
 */

export const categories = [
  { _id: 'cat-men', name: 'Men', slug: 'men', description: '', parent: null, sortOrder: 1 },
  { _id: 'cat-women', name: 'Women', slug: 'women', description: '', parent: null, sortOrder: 2 },
  {
    _id: 'cat-men-shoes',
    name: 'Shoes',
    slug: 'men-shoes',
    description: '',
    parent: 'cat-men',
    sortOrder: 1,
  },
  {
    _id: 'cat-electronics',
    name: 'Electronics',
    slug: 'electronics',
    description: '',
    parent: null,
    sortOrder: 3,
  },
];

const IMG = 'https://res.cloudinary.com/demo/image/upload';

// Builds one product. `n` makes every _id, slug and SKU unique.
const product = (n, overrides = {}) => ({
  _id: `prod-${n}`,
  name: `Product ${n}`,
  slug: `product-${n}`,
  brand: 'Generic',
  sku: `SKU-${n}`,
  price: 1000 + n * 100,
  compareAtPrice: undefined,
  category: 'cat-women',
  images: [{ _id: `img-${n}`, url: `${IMG}/p${n}.jpg`, publicId: `p${n}` }],
  stock: 20,
  sold: n,
  ratingAverage: 3,
  ratingCount: 2,
  isFeatured: false,
  createdAt: `2026-0${(n % 9) + 1}-10T10:00:00.000Z`,
  ...overrides,
});

// 3 hand-made products that the tests talk about by name…
export const runningShoe = product(1, {
  name: 'Running Shoe',
  slug: 'running-shoe',
  brand: 'Nike',
  price: 2400,
  compareAtPrice: 3000, // on sale: -20%
  category: 'cat-men-shoes',
  images: [
    { _id: 'img-1a', url: `${IMG}/shoe-a.jpg`, publicId: 'shoe-a' },
    { _id: 'img-1b', url: `${IMG}/shoe-b.jpg`, publicId: 'shoe-b' },
  ],
  stock: 3, // low stock → "Only 3 left"
  ratingAverage: 4.5,
  ratingCount: 12,
  isFeatured: true,
  createdAt: '2026-10-01T10:00:00.000Z',
});

export const leatherBoot = product(2, {
  name: 'Leather Boot',
  slug: 'leather-boot',
  brand: 'Bata',
  price: 5500,
  category: 'cat-men-shoes',
  stock: 0, // out of stock
  ratingAverage: 4,
  ratingCount: 5,
  isFeatured: true,
  createdAt: '2026-09-01T10:00:00.000Z',
});

export const wirelessHeadphones = product(3, {
  name: 'Wireless Headphones',
  slug: 'wireless-headphones',
  brand: 'Sony',
  price: 9000,
  category: 'cat-electronics',
  stock: 50,
  ratingAverage: 2,
  ratingCount: 1,
  createdAt: '2026-11-01T10:00:00.000Z', // the newest
});

// …and 12 plain ones, so the shop has 15 products = 2 pages of 12
export const products = [
  runningShoe,
  leatherBoot,
  wirelessHeadphones,
  ...Array.from({ length: 12 }, (_, i) => product(i + 4)),
];

// The full product from GET /api/products/:slug: category populated, description, specs
export const productDetail = (p) => ({
  ...p,
  description: `${p.name} – a great product.\nMade to last.`,
  specifications: [
    { key: 'Material', value: 'Cotton' },
    { key: 'Weight', value: '300 g' },
  ],
  category: (() => {
    const c = categories.find((cat) => cat._id === p.category);
    return { _id: c._id, name: c.name, slug: c.slug, parent: c.parent };
  })(),
});

export const brands = ['Bata', 'Generic', 'Nike', 'Sony'];
