/**
 * src/store/slices/cartSlice.js – the logged-in customer's shopping cart.
 *
 * WHAT: A copy of the cart EXACTLY as the server last sent it:
 *         { items, itemCount, subtotal, shipping, total, hasIssues, freeShippingMin }
 *       plus two UI flags: `status` (first load) and `updating` (a change is running).
 * WHY GLOBAL? The Navbar badge, the cart page, product cards, the product page and the
 *       wishlist ("Move to cart") all read or change the cart.
 * WHERE: App.jsx loads it after login → pages dispatch addToCart/updateCartItem/… →
 *        cartApi → server recalculates → the `fulfilled` reducer REPLACES our copy.
 * SEE: docs/concepts/14-async-thunks-server-truth.md
 *
 * THE ONE RULE OF THIS FILE: the client never calculates money. Prices, line totals,
 * shipping and the total all come from the server's answer. Why? Prices can change while the
 * cart sits in the browser, stock can run out, and anything computed in the browser can be
 * changed by the user. The server re-checks everything anyway when the order is placed
 * (branch 15), so showing ITS numbers means the customer never sees a surprise.
 */
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { cartApi } from '../../api/shopApi';
import { fetchMe, logout } from './authSlice';

/**
 * Same helper idea as in authSlice: call the API, return `data` (the full cart) or reject
 * with our simple { status, message, errors } error, so `.unwrap()` in a page can show it.
 */
const callApi =
  (apiFn) =>
  async (arg, { rejectWithValue }) => {
    try {
      const res = await apiFn(arg);
      return res.data; // the whole, freshly calculated cart
    } catch (err) {
      return rejectWithValue(err);
    }
  };

// ASYNC THUNKS: each one dispatches `cart/xxx/pending`, then `…/fulfilled` or `…/rejected`.
// A thunk receives ONE argument, so the two-value calls take an object { productId, quantity }.
export const fetchCart = createAsyncThunk('cart/fetch', callApi(cartApi.get));
export const addToCart = createAsyncThunk(
  'cart/add',
  callApi(({ productId, quantity = 1 }) => cartApi.add(productId, quantity)),
);
export const updateCartItem = createAsyncThunk(
  'cart/update',
  callApi(({ productId, quantity }) => cartApi.update(productId, quantity)),
);
export const removeCartItem = createAsyncThunk('cart/remove', callApi(cartApi.remove));
export const clearCart = createAsyncThunk('cart/clear', callApi(cartApi.clear));

// An empty cart. freeShippingMin is only a placeholder until the server tells us its value.
export const initialCartState = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  shipping: 0,
  total: 0,
  hasIssues: false,
  freeShippingMin: 5000,
  status: 'idle', // 'loading' while fetchCart runs
  error: null, // fetchCart's error message (the cart page shows it with a retry button)
  updating: false, // true while add/update/remove/clear runs → buttons are disabled
};

// Takes the server's cart and replaces ours with it (keeping only the fields we know)
const saveServerCart = (state, action) => {
  const { items, itemCount, subtotal, shipping, total, hasIssues, freeShippingMin } =
    action.payload;
  Object.assign(state, { items, itemCount, subtotal, shipping, total, hasIssues });
  if (freeShippingMin !== undefined) state.freeShippingMin = freeShippingMin;
  state.status = 'idle';
  state.error = null;
  state.updating = false;
};

const cartSlice = createSlice({
  name: 'cart',
  initialState: initialCartState,
  reducers: {
    // Start over with an empty cart (logout uses the same idea, see extraReducers)
    resetCart: () => initialCartState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.status = 'idle';
        state.error = action.payload?.message || 'Could not load your cart';
      })
      // Logging out (or a dead token at start-up) must never leave the old cart on screen
      .addCase(logout, () => initialCartState)
      .addCase(fetchMe.rejected, () => initialCartState);

    // EVERY cart endpoint answers with the full cart → one reducer for all five successes
    [fetchCart, addToCart, updateCartItem, removeCartItem, clearCart].forEach((thunk) => {
      builder.addCase(thunk.fulfilled, saveServerCart);
    });
    // The four CHANGES share the "updating" flag (fetchCart uses `status` instead)
    [addToCart, updateCartItem, removeCartItem, clearCart].forEach((thunk) => {
      builder
        .addCase(thunk.pending, (state) => {
          state.updating = true;
        })
        .addCase(thunk.rejected, (state) => {
          state.updating = false; // the page shows the server's message; the cart is unchanged
        });
    });
  },
});

export const { resetCart } = cartSlice.actions;

// Selectors: components read the cart through these, never through state.cart directly
export const selectCart = (state) => state.cart;
export const selectCartCount = (state) => state.cart.itemCount; // server-counted units
export const selectCartUpdating = (state) => state.cart.updating;

export default cartSlice.reducer;
