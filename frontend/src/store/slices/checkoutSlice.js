/**
 * src/store/slices/checkoutSlice.js – the WIZARD STATE of the 3-step checkout.
 *
 * WHAT: Which step the customer is on (1 address → 2 payment → 3 review) and the choices
 *       made so far: { step, addressId, paymentMethod, note, couponCode }.
 * WHY REDUX (and not useState in CheckoutPage)? The choices must survive leaving the page:
 *       "Add new address" opens a modal, the customer may jump to the cart and come back, or
 *       press F5. Keeping the choices here (and in sessionStorage, see store/index.js) means
 *       they are not lost. useState would forget everything when the page unmounts.
 * WHAT IS NOT HERE: prices and totals. They belong to the SERVER (cart + coupon preview);
 *       storing a copy would let it go stale. We store only the customer's CHOICES.
 * USED BY: pages/customer/CheckoutPage.jsx, store/index.js (persistence).
 * SEE: docs/concepts/15-multi-step-forms-and-wizard-state.md
 */
import { createSlice } from '@reduxjs/toolkit';
import { logout } from './authSlice';
import { PAYMENT_METHODS } from '../../utils/constants';

// The key under which the wizard is saved in sessionStorage
export const CHECKOUT_STORAGE_KEY = 'checkout';

// A fresh checkout: step 1, nothing chosen, cash on delivery
export const initialCheckoutState = {
  step: 1,
  addressId: null,
  paymentMethod: PAYMENT_METHODS.COD,
  note: '',
  couponCode: '',
};

/**
 * Reads the saved wizard from sessionStorage (or a fresh one).
 *
 * WHY sessionStorage (not localStorage)? It lives only as long as the browser TAB: a refresh
 * keeps the progress, but a new tab or tomorrow's visit starts a clean checkout.
 * try/catch: storage can be blocked (privacy mode) or hold broken JSON; then we start fresh.
 */
export function loadCheckout() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(CHECKOUT_STORAGE_KEY));
    // Spread over the defaults so a value missing from an older save still has a default
    return saved ? { ...initialCheckoutState, ...saved } : initialCheckoutState;
  } catch {
    return initialCheckoutState;
  }
}

const checkoutSlice = createSlice({
  name: 'checkout',
  // A FUNCTION as initialState = a "lazy initializer": Redux Toolkit calls it each time a new
  // store is created, so every store (and every test) reads sessionStorage freshly.
  initialState: loadCheckout,
  reducers: {
    // Go to step 1, 2 or 3 (CheckoutPage decides whether the step is allowed)
    setStep(state, action) {
      state.step = action.payload;
    },
    setAddress(state, action) {
      state.addressId = action.payload;
    },
    setPaymentMethod(state, action) {
      state.paymentMethod = action.payload;
    },
    setNote(state, action) {
      state.note = action.payload;
    },
    // Only the CODE is kept. The discount is asked from the server each time (it may change).
    setCouponCode(state, action) {
      state.couponCode = action.payload;
    },
    // After an order is placed: forget everything, the next checkout starts at step 1
    resetCheckout: () => initialCheckoutState,
  },
  extraReducers: (builder) => {
    // Logging out must not leave one customer's choices for the next person on this computer
    builder.addCase(logout, () => initialCheckoutState);
  },
});

export const { setStep, setAddress, setPaymentMethod, setNote, setCouponCode, resetCheckout } =
  checkoutSlice.actions;

// Selector: components read the wizard with useSelector(selectCheckout)
export const selectCheckout = (state) => state.checkout;

export default checkoutSlice.reducer;
