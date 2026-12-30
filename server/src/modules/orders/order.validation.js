/**
 * src/modules/orders/order.validation.js – input rules for the order routes.
 *
 * Run by middleware/validate.middleware.js before the controller (see order.routes.js).
 * NOTICE WHAT IS MISSING: there are no rules for prices, totals, items or the user.
 * The client never sends them. The server reads the cart, the products and the coupon
 * from the database and calculates every rupee itself ("never trust the client").
 */
import { body, query } from 'express-validator';
import {
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PROVINCES,
  REGEX,
  LIMITS,
} from '../../config/constants.js';

// POST /api/orders – place an order from the current cart
export const placeOrderRules = [
  // Which of MY saved addresses to deliver to (ownership is checked in the service)
  body('addressId').isMongoId().withMessage('Please choose a shipping address'),
  // COD or CARD. Optional: the service uses COD when nothing is sent.
  body('paymentMethod')
    .optional()
    .isIn(Object.values(PAYMENT_METHODS))
    .withMessage('Invalid payment method'),
  // "" or null = no coupon. The coupon itself is checked again in the service.
  body('couponCode')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Coupon code must be text')
    .bail()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Coupon code must be at most 20 characters'),
  // A free-text note for the courier ("call before coming")
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be text')
    .bail()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Note must be at most 300 characters'),
];

export const placeGuestOrderRules = [
  body('email')
    .isString()
    .withMessage('Email is required')
    .bail()
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage('Email is invalid'),
  body('shippingAddress.fullName')
    .isString()
    .withMessage('Full name is required')
    .bail()
    .trim()
    .isLength({ min: 2, max: 60 })
    .withMessage('Full name must be 2–60 characters'),
  body('shippingAddress.phone')
    .isString()
    .withMessage('Phone is required')
    .bail()
    .trim()
    .matches(REGEX.PK_PHONE)
    .withMessage('Phone must be 03XXXXXXXXX'),
  body('shippingAddress.addressLine1')
    .isString()
    .withMessage('Address line 1 is required')
    .bail()
    .trim()
    .isLength({ min: 5, max: 120 })
    .withMessage('Address line 1 must be 5–120 characters'),
  body('shippingAddress.addressLine2')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 120 })
    .withMessage('Address line 2 must be at most 120 characters'),
  body('shippingAddress.city')
    .isString()
    .withMessage('City is required')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be 2–50 characters'),
  body('shippingAddress.province').isIn(PROVINCES).withMessage('Invalid province'),
  body('shippingAddress.postalCode')
    .isString()
    .withMessage('Postal code is required')
    .bail()
    .trim()
    .matches(REGEX.POSTAL_CODE)
    .withMessage('Postal code must be 5 digits'),
  body('items').isArray({ min: 1, max: 50 }).withMessage('Add at least one product to your cart'),
  body('items.*.productId').isMongoId().withMessage('Product id is invalid'),
  body('items.*.quantity')
    .isInt({ min: 1, max: LIMITS.MAX_CART_QTY })
    .withMessage(`Quantity must be 1–${LIMITS.MAX_CART_QTY}`)
    .toInt(),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Note must be at most 300 characters'),
];

// PATCH /api/orders/:id/cancel – the reason is optional
export const cancelRules = [
  body('reason')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Reason must be text')
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Reason must be at most 200 characters'),
];

// PATCH /api/admin/orders/:id/status – the admin moves an order along the state machine
export const statusRules = [
  // Must be a known status. WHETHER the move is allowed is the model's job (changeStatus).
  body('status').isIn(Object.values(ORDER_STATUS)).withMessage('Invalid status'),
  body('note')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Note must be text')
    .bail()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Note must be at most 200 characters'),
  // Required for "shipped" (checked in the service, which knows the target status)
  body('trackingNumber')
    .optional({ values: 'falsy' })
    .isString()
    .withMessage('Tracking number must be text')
    .bail()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Tracking number must be at most 50 characters'),
];

// GET /api/orders/my and GET /api/admin/orders – optional filters. Unknown values are
// refused with 400 instead of being silently ignored, so typos are noticed early.
// Empty values (e.g. `?status=` from an "All" dropdown) simply mean "no filter".
export const listRules = [
  query('status')
    .optional({ values: 'falsy' })
    .isIn(Object.values(ORDER_STATUS))
    .withMessage('Invalid status filter'),
  query('paymentStatus')
    .optional({ values: 'falsy' })
    .isIn(Object.values(PAYMENT_STATUS))
    .withMessage('Invalid payment status filter'),
  query('from')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('from must be a date (YYYY-MM-DD)'),
  query('to')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('to must be a date (YYYY-MM-DD)'),
  query('search')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 50 })
    .withMessage('Search must be at most 50 characters'),
];
