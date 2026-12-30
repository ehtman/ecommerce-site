import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export default function requireCustomerAccounts(_req, _res, next) {
  if (env.CUSTOMER_ACCOUNTS_ENABLED) return next();
  return next(new ApiError(503, 'Customer account features are temporarily unavailable'));
}
