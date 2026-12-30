/**
 * src/store/index.js – creates the Redux STORE: the one object that holds all global state.
 *
 * WHAT: configureStore() combines our slices into one state tree:
 *         { auth, ui, category (13), cart, wishlist (14), checkout (15) }
 *       It also adds the thunk middleware (for async actions) and Redux DevTools support.
 * WHY A FUNCTION (setupStore)? Tests create a FRESH store for every test, optionally with a
 *       ready-made state ("preloadedState"), so tests never leak into each other.
 *       The app itself uses the single default `store` exported at the bottom.
 * USED BY: main.jsx (wraps the app in <Provider store={store}>) and tests/helpers.
 * SEE: docs/concepts/05-redux-toolkit-state.md
 */
import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import uiReducer from './slices/uiSlice';
import categoryReducer from './slices/categorySlice';
import cartReducer from './slices/cartSlice'; // branch 14
import wishlistReducer from './slices/wishlistSlice'; // branch 14
import checkoutReducer, { CHECKOUT_STORAGE_KEY } from './slices/checkoutSlice';
import { clearToken, saveToken } from '../utils/storage';

const GUEST_CART_KEY = 'shopease_guest_cart';

/**
 * Keeps localStorage in sync with state.auth.token.
 *
 * store.subscribe(fn) runs `fn` after EVERY dispatched action. We only touch localStorage
 * when the token actually CHANGED (cheap comparison), not on every action.
 * Slices themselves must stay "pure" (no side effects like storage), so this lives here.
 */
export function persistToken(store) {
  let lastToken = store.getState().auth.token;
  return store.subscribe(() => {
    const { token } = store.getState().auth;
    if (token === lastToken) return; // nothing changed → nothing to save
    lastToken = token;
    if (token) saveToken(token);
    else clearToken(); // logged out (or the token was rejected) → forget it
  });
}

/**
 * Keeps sessionStorage in sync with state.checkout (branch 15), so a page refresh in the
 * middle of checkout keeps the chosen step, address, payment method, note and coupon.
 * Same idea as persistToken: compare first, write only when the wizard really changed.
 * Redux never changes state in place, so `!==` is enough to detect a change.
 */
export function persistCheckout(store) {
  let last = store.getState().checkout;
  return store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout === last) return; // another slice changed → nothing to save
    last = checkout;
    try {
      sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify(checkout));
    } catch {
      // storage blocked (privacy mode): checkout still works, it just won't survive a refresh
    }
  });
}

export function persistGuestCart(store) {
  let lastCart = store.getState().cart;
  return store.subscribe(() => {
    const { cart, auth } = store.getState();
    if (cart === lastCart) return;
    lastCart = cart;
    try {
      if (auth.user) {
        localStorage.removeItem(GUEST_CART_KEY);
      } else {
        const { items, itemCount, subtotal, shipping, total, hasIssues } = cart;
        localStorage.setItem(
          GUEST_CART_KEY,
          JSON.stringify({ items, itemCount, subtotal, shipping, total, hasIssues }),
        );
      }
    } catch {
      // Guest cart remains usable in memory when browser storage is unavailable.
    }
  });
}

// Builds a new store. Later branches add their reducers here (cart, wishlist, category…).
export function setupStore(preloadedState) {
  const store = configureStore({
    reducer: {
      auth: authReducer,
      ui: uiReducer,
      category: categoryReducer, // branch 13: { list, status } – shared product categories
      cart: cartReducer, // branch 14: the server's cart (items + totals)
      wishlist: wishlistReducer, // branch 14: saved product ids + cards
      checkout: checkoutReducer, // the 3-step checkout wizard (branch 15)
    },
    preloadedState, // undefined → each slice uses its own initial state
  });
  persistToken(store);
  persistCheckout(store);
  persistGuestCart(store);
  return store;
}

// The app's one and only store
const store = setupStore();

export default store;
