/**
 * src/utils/constants.js – fixed values shared by the whole client.
 *
 * WHAT: Settings read from the environment (VITE_* variables) and app-wide constants.
 * WHY:  "Magic values" typed in many files are easy to mistype. Naming them once here
 *       makes the code readable and safe to change.
 * USED BY: api/axios.js, store/slices/authSlice.js, routes/guards.jsx, auth pages.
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
