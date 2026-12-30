/**
 * src/store/slices/uiSlice.js – global "screen" state that is not business data.
 *
 * WHAT: Whether the mobile menu drawer is open, and (branch 13) whether the shop's filter
 *       drawer is open on small screens.
 * WHY IN REDUX? Several components must agree: the burger button opens it, any link inside
 *       closes it, and (later) a route change can close it. Local useState would only live
 *       inside ONE component. Rule of thumb: keep state local unless others need it too.
 * USED BY: components/layout/Navbar.jsx (mobileMenuOpen), pages/public/ShopPage.jsx (filterDrawerOpen).
 */
import { createSlice } from '@reduxjs/toolkit';
import { addGuestToCart, addToCart } from './cartSlice';

const uiSlice = createSlice({
  name: 'ui',
  initialState: { mobileMenuOpen: false, filterDrawerOpen: false, cartDrawerOpen: false },
  reducers: {
    // setMobileMenu(true) opens the drawer, setMobileMenu(false) closes it
    setMobileMenu(state, action) {
      state.mobileMenuOpen = Boolean(action.payload);
    },
    // setFilterDrawer(true) slides in the shop filters on phones; false closes them
    setFilterDrawer(state, action) {
      state.filterDrawerOpen = Boolean(action.payload);
    },
    setCartDrawerOpen(state, action) {
      state.cartDrawerOpen = Boolean(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(addToCart.fulfilled, (state) => {
        state.cartDrawerOpen = true;
      })
      .addCase(addGuestToCart.fulfilled, (state) => {
        state.cartDrawerOpen = true;
      });
  },
});

export const { setMobileMenu, setFilterDrawer, setCartDrawerOpen } = uiSlice.actions;

export const selectMobileMenuOpen = (state) => state.ui.mobileMenuOpen;
export const selectFilterDrawerOpen = (state) => state.ui.filterDrawerOpen;
export const selectCartDrawerOpen = (state) => state.ui.cartDrawerOpen;

export default uiSlice.reducer;
