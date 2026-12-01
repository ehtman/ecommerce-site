/**
 * src/store/slices/categorySlice.js – the list of product categories, loaded ONCE per visit.
 *
 * WHAT: { list: [category, …], status: 'idle' | 'loading' | 'loaded' } and the thunk
 *       fetchCategories() that fills it from GET /api/categories.
 * WHY IN REDUX? Categories are needed in several places at once (home page tiles, the shop's
 *       filter sidebar and page title, later the Navbar menu and the admin product form).
 *       They almost never change during a visit, so we load them once and share them.
 * USED BY: pages/public/HomePage.jsx, pages/public/ShopPage.jsx, components/product/FilterSidebar.jsx.
 * SEE: docs/concepts/05-redux-toolkit-state.md (slices, thunks) and
 *      docs/concepts/13-data-fetching-and-ui-states.md (when to cache data in Redux).
 */
import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { categoryApi } from '../../api/shopApi';

/**
 * Loads the categories – but only if nobody has loaded (or started loading) them yet.
 *
 * `condition` runs BEFORE the thunk. Returning false cancels it: no request, no actions.
 * So every page can simply `dispatch(fetchCategories())` when it mounts, and the API is
 * still called only once, however many pages ask. A failed load goes back to 'idle', which
 * lets the next page that mounts try again.
 */
export const fetchCategories = createAsyncThunk(
  'category/fetch',
  async () => (await categoryApi.list()).data, // the envelope's `data` = the array
  { condition: (_, { getState }) => getState().category.status === 'idle' },
);

const categorySlice = createSlice({
  name: 'category',
  initialState: { list: [], status: 'idle' },
  reducers: {},
  // extraReducers react to actions created OUTSIDE this slice (here: the thunk's 3 actions)
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategories.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchCategories.fulfilled, (state, action) => {
        state.list = action.payload;
        state.status = 'loaded';
      })
      .addCase(fetchCategories.rejected, (state) => {
        // Categories are "nice to have": the shop still works without them, so no toast.
        state.status = 'idle'; // 'idle' again = allowed to retry later
      });
  },
});

// ----- Selectors: small functions that read (and shape) a piece of state -----
export const selectCategories = (state) => state.category.list;
export const selectCategoryStatus = (state) => state.category.status;

// Categories form a tree with two levels. A top-level category has no parent.
// NOTE: .filter() returns a NEW array on every call, so a component should not pass this
// selector straight to useSelector (it would re-render on every store change). Read
// selectCategories with useSelector and call these helpers on the result instead.
export const topCategories = (list) => list.filter((c) => !c.parent);

// The children of one category. String() because ids may arrive as strings or ObjectIds.
export const childCategories = (list, parentId) =>
  list.filter((c) => c.parent && String(c.parent) === String(parentId));

export default categorySlice.reducer;
