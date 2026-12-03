/**
 * src/store/slices/wishlistSlice.js – the products a customer saved "for later" (the heart).
 *
 * WHAT: { productIds, items, status, updating } as the server last sent it.
 *       `productIds` answers "is this product saved?" quickly (product cards, product page);
 *       `items` are the full product cards for the wishlist page.
 * WHY GLOBAL? Every product card shows a filled or empty heart, and the Navbar shows a count.
 * WHERE: App.jsx loads it after login → a heart click dispatches toggleWishlist(id) →
 *        wishlistApi.add/remove → the server answers the NEW list → we replace ours.
 * SEE: docs/concepts/14-async-thunks-server-truth.md
 */
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { wishlistApi } from '../../api/shopApi';
import { fetchMe, logout } from './authSlice';

export const fetchWishlist = createAsyncThunk('wishlist/fetch', async (_, { rejectWithValue }) => {
  try {
    return (await wishlistApi.get()).data;
  } catch (err) {
    return rejectWithValue(err);
  }
});

/**
 * Adds the product when it is NOT saved yet, removes it when it is.
 * getState() lets a thunk READ the store before deciding what to do.
 * We also return `added`, so the caller can show "Saved" or "Removed".
 */
export const toggleWishlist = createAsyncThunk(
  'wishlist/toggle',
  async (productId, { getState, rejectWithValue }) => {
    try {
      const saved = getState().wishlist.productIds.includes(String(productId));
      const res = saved ? await wishlistApi.remove(productId) : await wishlistApi.add(productId);
      return { ...res.data, added: !saved };
    } catch (err) {
      return rejectWithValue(err);
    }
  },
);

export const initialWishlistState = { productIds: [], items: [], status: 'idle', updating: false };

// Replace our copy with the server's answer. Ids come from MongoDB as strings in JSON, but
// String() makes sure `includes(id)` comparisons never fail on a number/ObjectId mix-up.
const saveServerList = (state, action) => {
  state.productIds = action.payload.productIds.map(String);
  state.items = action.payload.items;
  state.status = 'idle';
  state.updating = false;
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: initialWishlistState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchWishlist.fulfilled, saveServerList)
      .addCase(fetchWishlist.rejected, (state) => {
        state.status = 'idle';
      })
      .addCase(toggleWishlist.pending, (state) => {
        state.updating = true;
      })
      .addCase(toggleWishlist.fulfilled, saveServerList)
      .addCase(toggleWishlist.rejected, (state) => {
        state.updating = false;
      })
      // Never show the previous user's saved products after logout
      .addCase(logout, () => initialWishlistState)
      .addCase(fetchMe.rejected, () => initialWishlistState);
  },
});

export const selectWishlist = (state) => state.wishlist;
export const selectWishlistCount = (state) => state.wishlist.productIds.length;
// A selector FACTORY: selectIsInWishlist(id) returns a selector for ONE product
export const selectIsInWishlist = (productId) => (state) =>
  state.wishlist.productIds.includes(String(productId));

export default wishlistSlice.reducer;
