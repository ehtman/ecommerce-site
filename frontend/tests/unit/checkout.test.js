/**
 * Unit tests for branch 15's non-UI code: checkoutSlice (reducers, lazy sessionStorage
 * loading, logout reset), the persistCheckout store subscriber, couponCodeSchema,
 * paymentLabel/formatPrice and redirectToPayment.
 */
import checkoutReducer, {
  CHECKOUT_STORAGE_KEY,
  initialCheckoutState,
  loadCheckout,
  resetCheckout,
  selectCheckout,
  setAddress,
  setCouponCode,
  setNote,
  setPaymentMethod,
  setStep,
} from '../../src/store/slices/checkoutSlice';
import { logout } from '../../src/store/slices/authSlice';
import { setupStore } from '../../src/store';
import { couponCodeSchema } from '../../src/utils/validators';
import { formatPrice, paymentLabel } from '../../src/utils/format';
import { redirectToPayment } from '../../src/utils/redirect';

beforeEach(() => sessionStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('checkoutSlice', () => {
  it('starts at step 1 with cash on delivery', () => {
    expect(checkoutReducer(undefined, { type: '@@init' })).toEqual(initialCheckoutState);
    expect(initialCheckoutState).toEqual({
      step: 1,
      addressId: null,
      paymentMethod: 'COD',
      note: '',
      couponCode: '',
    });
  });

  it('stores each choice', () => {
    let state = checkoutReducer(undefined, setStep(2));
    state = checkoutReducer(state, setAddress('a1'));
    state = checkoutReducer(state, setPaymentMethod('CARD'));
    state = checkoutReducer(state, setNote('Call me'));
    state = checkoutReducer(state, setCouponCode('WELCOME10'));
    expect(state).toEqual({
      step: 2,
      addressId: 'a1',
      paymentMethod: 'CARD',
      note: 'Call me',
      couponCode: 'WELCOME10',
    });
    expect(selectCheckout({ checkout: state })).toBe(state);
  });

  it('resetCheckout and logout forget everything', () => {
    const busy = { ...initialCheckoutState, step: 3, addressId: 'a1', couponCode: 'X' };
    expect(checkoutReducer(busy, resetCheckout())).toEqual(initialCheckoutState);
    expect(checkoutReducer(busy, logout())).toEqual(initialCheckoutState);
  });

  it('loads a saved wizard from sessionStorage (missing fields get defaults)', () => {
    sessionStorage.setItem(CHECKOUT_STORAGE_KEY, JSON.stringify({ step: 2, addressId: 'a9' }));
    expect(loadCheckout()).toEqual({ ...initialCheckoutState, step: 2, addressId: 'a9' });
    // the lazy initialState means a NEW store reads it too
    expect(setupStore().getState().checkout.addressId).toBe('a9');
  });

  it('starts fresh when the saved value is broken JSON', () => {
    sessionStorage.setItem(CHECKOUT_STORAGE_KEY, '{not json');
    expect(loadCheckout()).toEqual(initialCheckoutState);
  });
});

describe('persistCheckout (store/index.js)', () => {
  it('writes the wizard to sessionStorage only when it changes', () => {
    const store = setupStore();
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    store.dispatch({ type: 'something/else' }); // checkout unchanged → no write
    expect(spy).not.toHaveBeenCalled();
    store.dispatch(setStep(2));
    expect(JSON.parse(sessionStorage.getItem(CHECKOUT_STORAGE_KEY)).step).toBe(2);
  });

  it('keeps working when storage is blocked', () => {
    const store = setupStore();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => store.dispatch(setStep(3))).not.toThrow();
    expect(store.getState().checkout.step).toBe(3);
  });
});

describe('couponCodeSchema', () => {
  it('trims and upper-cases a valid code', () => {
    expect(couponCodeSchema.parse('  welcome10 ')).toBe('WELCOME10');
  });

  it.each([
    ['', 'Enter a coupon code'],
    ['ab', 'Coupon code must be 3–20 letters or digits'],
    ['WELCOME-10', 'Coupon code must be 3–20 letters or digits'],
    ['A'.repeat(21), 'Coupon code must be 3–20 letters or digits'],
  ])('rejects %j', (code, message) => {
    const result = couponCodeSchema.safeParse(code);
    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe(message);
  });
});

describe('format helpers', () => {
  it('paymentLabel turns codes into words', () => {
    expect(paymentLabel('COD')).toBe('Cash on Delivery');
    expect(paymentLabel('CARD')).toBe('Card (Stripe)');
  });

  it('formatPrice shows whole rupees', () => {
    expect(formatPrice(4250)).toBe('Rs 4,250');
    expect(formatPrice(undefined)).toBe('Rs 0');
  });
});

describe('redirectToPayment', () => {
  it('leaves the app for an https URL', () => {
    const assign = vi.fn();
    vi.stubGlobal('location', { assign });
    expect(redirectToPayment('https://checkout.stripe.com/c/pay/cs_1')).toBe(true);
    expect(assign).toHaveBeenCalledWith('https://checkout.stripe.com/c/pay/cs_1');
  });

  it.each(['http://checkout.stripe.com/x', 'javascript:alert(1)', 'not a url', undefined])(
    'refuses %j',
    (target) => {
      const assign = vi.fn();
      vi.stubGlobal('location', { assign });
      expect(redirectToPayment(target)).toBe(false);
      expect(assign).not.toHaveBeenCalled();
    },
  );
});
