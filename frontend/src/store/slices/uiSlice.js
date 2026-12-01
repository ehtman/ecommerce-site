/**
 * src/store/slices/uiSlice.js – global "screen" state that is not business data.
 *
 * WHAT: Whether the mobile menu drawer is open.
 * WHY IN REDUX? Several components must agree: the burger button opens it, any link inside
 *       closes it, and (later) a route change can close it. Local useState would only live
 *       inside ONE component. Rule of thumb: keep state local unless others need it too.
 * USED BY: components/layout/Navbar.jsx. Branch 13 adds `filterDrawerOpen` for the shop page.
 */
import { createSlice } from '@reduxjs/toolkit';

const uiSlice = createSlice({
  name: 'ui',
  initialState: { mobileMenuOpen: false },
  reducers: {
    // setMobileMenu(true) opens the drawer, setMobileMenu(false) closes it
    setMobileMenu(state, action) {
      state.mobileMenuOpen = Boolean(action.payload);
    },
  },
});

export const { setMobileMenu } = uiSlice.actions;

export const selectMobileMenuOpen = (state) => state.ui.mobileMenuOpen;

export default uiSlice.reducer;
