/**
 * tests/msw/handlers/catalog.js – the MOCK catalog API (branch 13): categories and products.
 *
 * WHAT: Fake versions of GET /categories, /products, /products/brands and /products/:slug.
 *       The product list really filters, sorts and pages the fixtures like the server's
 *       product.query.js does, so tests can check "the URL changed → the right products".
 * HOW:  Spread into the main handler list by tests/msw/handlers.js. A test can still
 *       override one endpoint with server.use(http.get(url('/products'), …)).
 * WHY OWN HELPERS? tests/msw/handlers.js imports THIS file. If this file imported url/ok
 *       from handlers.js too, the two files would import each other in a circle and one of
 *       them would run before the other's helpers exist. So the tiny helpers are repeated here.
 */
import { http, HttpResponse } from 'msw';
import { API_URL } from '../../../src/utils/constants';
import { brands, categories, productDetail, products } from '../fixtures/catalog';

// Same helpers as tests/msw/handlers.js (same CORS origin: the jsdom page http://localhost:5173)
const CORS_HEADERS = { 'Access-Control-Allow-Origin': 'http://localhost:5173' };
const url = (path) => `${API_URL}${path}`;
// `meta` is added for paginated lists, exactly like the server's sendSuccess(res, 200, msg, data, meta)
const ok = (message, data, meta) =>
  HttpResponse.json(
    { success: true, message, data, ...(meta ? { meta } : {}) },
    { headers: CORS_HEADERS },
  );
const fail = (status, message) =>
  HttpResponse.json({ success: false, message }, { status, headers: CORS_HEADERS });

// Same sort keys as the server's SORTS whitelist (unknown → newest)
const SORTS = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  rating: (a, b) => b.ratingAverage - a.ratingAverage,
  popular: (a, b) => b.sold - a.sold,
};

// The category itself plus its children (the server does the same lookup)
const categoryIds = (slug) => {
  const category = categories.find((c) => c.slug === slug);
  if (!category) return [];
  return [category._id, ...categories.filter((c) => c.parent === category._id).map((c) => c._id)];
};

// GET /products: query string → { data, meta } (like products/product.service.js listProducts)
export function listProducts(searchParams) {
  const q = Object.fromEntries(searchParams);
  let list = [...products];
  if (q.keyword)
    list = list.filter((p) => p.name.toLowerCase().includes(q.keyword.trim().toLowerCase()));
  if (q.category) {
    const ids = categoryIds(q.category);
    list = list.filter((p) => ids.includes(p.category));
  }
  if (q.minPrice) list = list.filter((p) => p.price >= Number(q.minPrice));
  if (q.maxPrice) list = list.filter((p) => p.price <= Number(q.maxPrice));
  if (q.rating) list = list.filter((p) => p.ratingAverage >= Number(q.rating));
  if (q.inStock === 'true') list = list.filter((p) => p.stock > 0);
  if (q.isFeatured === 'true') list = list.filter((p) => p.isFeatured);
  if (q.brand) list = list.filter((p) => p.brand.toLowerCase() === q.brand.toLowerCase());
  list.sort(SORTS[q.sort] || SORTS.newest);

  const page = Math.max(1, parseInt(q.page, 10) || 1);
  const limit = Math.min(48, Math.max(1, parseInt(q.limit, 10) || 12));
  const total = list.length;
  const data = list.slice((page - 1) * limit, page * limit);
  return { data, meta: { page, limit, total, pages: Math.ceil(total / limit) || 1 } };
}

export const catalogHandlers = [
  http.get(url('/categories'), () => ok('Categories fetched', categories)),

  // Registered BEFORE /products/:slug, otherwise "brands" would be taken for a slug
  http.get(url('/products/brands'), () => ok('Brands fetched', brands)),

  http.get(url('/products'), ({ request }) => {
    const { data, meta } = listProducts(new URL(request.url).searchParams);
    return ok('Products fetched', data, meta);
  }),

  http.get(url('/products/:slug'), ({ params }) => {
    const found = products.find((p) => p.slug === params.slug);
    return found ? ok('Product fetched', productDetail(found)) : fail(404, 'Product not found');
  }),
];
