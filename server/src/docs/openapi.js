/**
 * src/docs/openapi.js – the OpenAPI (Swagger) description of the whole API.
 *
 * OpenAPI is the industry-standard "contract" format for REST APIs: which URLs exist,
 * what they accept, what they return. Swagger UI turns it into an interactive page at
 * /api/docs, and Postman/Bruno can import /api/docs.json.
 *
 * Each module keeps its own part next to its code (e.g. modules/auth/auth.docs.js);
 * this file only merges them. A new module = one new import + one spread below.
 */
import { ADDRESS_LABELS, PROVINCES } from '../config/constants.js';
import authDocs from '../modules/auth/auth.docs.js';
import userDocs from '../modules/users/user.docs.js';
import addressDocs from '../modules/addresses/address.docs.js';
import categoryDocs from '../modules/categories/category.docs.js';
import productDocs from '../modules/products/product.docs.js';
import uploadDocs from '../modules/uploads/upload.docs.js';
import cartDocs from '../modules/cart/cart.docs.js';
import wishlistDocs from '../modules/wishlist/wishlist.docs.js';
import couponDocs from '../modules/coupons/coupon.docs.js';
import orderDocs from '../modules/orders/order.docs.js';
import paymentDocs from '../modules/payments/payment.docs.js';
import reviewDocs from '../modules/reviews/review.docs.js';
import adminDocs from '../modules/admin/admin.docs.js';

const spec = {
  openapi: '3.0.3',
  info: {
    title: 'ShopEase API',
    version: '1.0.0',
    description:
      'Learning build of the ShopEase store API. Log in, copy the `token`, press **Authorize** and paste it to call protected routes.',
  },
  servers: [{ url: '/api', description: 'This server' }],
  components: {
    // "bearerAuth" = send `Authorization: Bearer <token>`
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      // "cronSecret" = send `x-cron-secret: <CRON_SECRET>` (scheduler-only routes)
      ...paymentDocs.securitySchemes,
    },
    // Reusable shapes referenced with $ref below and in module docs
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Validation failed' },
          errors: {
            type: 'array',
            items: {
              type: 'object',
              properties: { field: { type: 'string' }, message: { type: 'string' } },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1e8a0012345678' },
          name: { type: 'string', example: 'Ali Khan' },
          email: { type: 'string', example: 'ali@example.com' },
          phone: { type: 'string', example: '03001234567', description: 'Optional' },
          avatar: {
            type: 'object',
            description: 'Optional profile picture (Google photo or Cloudinary image)',
            properties: { url: { type: 'string' }, publicId: { type: 'string' } },
          },
          role: { type: 'string', enum: ['customer', 'admin'] },
          authProvider: { type: 'string', enum: ['local', 'google'] },
          isEmailVerified: { type: 'boolean' },
          isActive: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Address: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1e8a0012345679' },
          user: { type: 'string', description: 'Owner id (always the logged-in customer)' },
          label: { type: 'string', enum: [...ADDRESS_LABELS] },
          fullName: { type: 'string', example: 'Ali Khan' },
          phone: { type: 'string', example: '03001234567' },
          addressLine1: { type: 'string', example: 'House 12, Street 4, Gulberg III' },
          addressLine2: { type: 'string', example: 'Near Liberty Market' },
          city: { type: 'string', example: 'Lahore' },
          province: { type: 'string', enum: [...PROVINCES], example: 'Punjab' },
          postalCode: { type: 'string', example: '54000' },
          country: { type: 'string', example: 'Pakistan' },
          isDefault: { type: 'boolean' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      // A stored image (db/schemas/image.schema.js), used by categories and products.
      Image: {
        type: 'object',
        required: ['url', 'publicId'],
        properties: {
          _id: { type: 'string', description: 'Set by the server once saved in a product' },
          url: {
            type: 'string',
            example:
              'https://res.cloudinary.com/demo/image/upload/v1/shopease/categories/shoes.jpg',
            description: 'Must start with https://res.cloudinary.com/',
          },
          publicId: { type: 'string', example: 'shopease/categories/shoes' },
        },
      },
      Category: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1e8a0012345680' },
          name: { type: 'string', example: "Men's Shoes" },
          slug: { type: 'string', example: 'mens-shoes', description: 'Generated from the name' },
          description: { type: 'string', example: 'Sneakers, formal shoes and sandals' },
          parent: { type: 'string', nullable: true, description: 'null = top-level' },
          image: { $ref: '#/components/schemas/Image' },
          isActive: { type: 'boolean' },
          sortOrder: { type: 'integer', example: 0 },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      // Pagination info sent next to every paged list (utils/pagination.js)
      PageMeta: {
        type: 'object',
        properties: {
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 12 },
          total: { type: 'integer', example: 30 },
          pages: { type: 'integer', example: 3 },
        },
      },
      Product: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e9b1e8a0012345680' },
          name: { type: 'string', example: 'Blue Cotton Shirt' },
          slug: { type: 'string', example: 'blue-cotton-shirt' },
          description: { type: 'string' },
          brand: { type: 'string', example: 'Khaadi' },
          sku: { type: 'string', example: 'SHIRT-BLU-M' },
          price: { type: 'integer', example: 1999 },
          compareAtPrice: { type: 'integer', example: 2500 },
          discountPercent: { type: 'integer', example: 20, description: 'computed' },
          category: {
            description: 'Category id, or { _id, name, slug, parent } on the detail page',
            oneOf: [{ type: 'string' }, { type: 'object' }],
          },
          images: { type: 'array', items: { $ref: '#/components/schemas/Image' } },
          stock: { type: 'integer', example: 20 },
          inStock: { type: 'boolean', description: 'computed: stock > 0' },
          sold: { type: 'integer', example: 0 },
          specifications: {
            type: 'array',
            items: {
              type: 'object',
              properties: { key: { type: 'string' }, value: { type: 'string' } },
            },
          },
          ratingAverage: { type: 'number', example: 4.5 },
          ratingCount: { type: 'integer', example: 12 },
          sampleRatingAverage: {
            type: 'number',
            example: 4.3,
            description:
              'Preview-only rating from generated sample reviews; excluded from customer ratings',
          },
          sampleRatingCount: {
            type: 'integer',
            example: 4,
            description: 'Number of preview-only sample reviews',
          },
          isFeatured: { type: 'boolean' },
          isActive: { type: 'boolean' },
          createdBy: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      // Order, OrderItem, ShippingAddress, OrderSummary (branch 07)
      ...orderDocs.schemas,
      AuthResult: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              token: { type: 'string', description: 'JWT – send as Bearer token' },
              user: { $ref: '#/components/schemas/User' },
            },
          },
        },
      },
      ...couponDocs.schemas, // Coupon
      Message: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { nullable: true },
        },
      },
    },
    // Reusable error responses
    responses: {
      BadRequest: {
        description: 'Validation failed',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Unauthorized: {
        description: 'Missing, invalid or expired token / wrong credentials',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      Forbidden: {
        description: 'Logged in but not allowed',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      NotFound: {
        description: "Not found (or not yours: other customers' data is invisible)",
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
      TooMany: {
        description: 'Rate limit reached',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
      },
    },
  },
  tags: [
    { name: 'Health', description: 'Is the server up?' },
    ...authDocs.tags,
    ...userDocs.tags,
    ...addressDocs.tags,
    ...categoryDocs.tags,
    ...productDocs.tags,
    ...uploadDocs.tags,
    ...cartDocs.tags,
    ...wishlistDocs.tags,
    ...couponDocs.tags,
    ...orderDocs.tags,
    ...paymentDocs.tags,
    ...reviewDocs.tags,
    ...adminDocs.tags,
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: { 200: { description: 'Server and database status' } },
      },
    },
    ...authDocs.paths,
    ...userDocs.paths,
    ...addressDocs.paths,
    ...categoryDocs.paths,
    ...productDocs.paths,
    ...uploadDocs.paths,
    ...cartDocs.paths,
    ...wishlistDocs.paths,
    ...couponDocs.paths,
    ...orderDocs.paths,
    ...paymentDocs.paths,
    ...reviewDocs.paths,
    ...adminDocs.paths,
  },
};

export default spec;
