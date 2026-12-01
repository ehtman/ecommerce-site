/**
 * Unit tests for the cart and wishlist slices (branch 14).
 *
 * Reducers: called directly with an action. Thunks: dispatched on a real store whose
 * requests are answered by the stateful MSW mock (tests/msw/handlers/cart.js).
 */
import { http } from 'msw';
import cartReducer, {
  addToCart,
  clearCart,
  fetchCart,
  initialCartState,
  removeCartItem,
  resetCart,
  selectCart,
  selectCartCount,
  selectCartUpdating,
  updateCartItem,
} from '../../src/store/slices/cartSlice';
import wishlistReducer, {
  fetchWishlist,
  initialWishlistState,
  selectIsInWishlist,
  selectWishlistCount,
  toggleWishlist,
} from '../../src/store/slices/wishlistSlice';
import { fetchMe, logout } from '../../src/store/slices/authSlice';
import { setupStore } from '../../src/store';
import { setupInterceptors } from '../../src/api/axios';
import { server } from '../msw/server';
import { fail, ok, url } from '../msw/handlers';
import { resetCartMock, seedCart, seedWishlist } from '../msw/handlers/cart';
import { customer, loggedInAs } from '../msw/fixtures';
import { fullCart, headphones, phone, soldOut } from '../msw/fixtures/cart';

// A logged-in customer store with the real interceptors (the token goes into the header)
const makeStore = () => {
  const store = setupStore(loggedInAs(customer));
  onTestFinished(setupInterceptors(store, () => store.dispatch(logout())));
  return store;
};

beforeEach(() => resetCartMock());

describe('cartSlice – reducers and selectors', () => {
  it('starts empty and idle', () => {
    expect(cartReducer(undefined, { type: 'init' })).toEqual(initialCartState);
  });

  it('a fulfilled thunk REPLACES the cart with the server answer', () => {
    const state = cartReducer(initialCartState, {
      type: fetchCart.fulfilled.type,
      payload: fullCart,
    });
    expect(state).toMatchObject({
      items: fullCart.items,
      itemCount: 3,
      subtotal: 5500,
      shipping: 0,
      total: 5500,
      status: 'idle',
      updating: false,
    });
  });

  it('keeps the old freeShippingMin when the server does not send one', () => {
    const { freeShippingMin: _drop, ...noMin } = fullCart;
    const state = cartReducer(
      { ...initialCartState, freeShippingMin: 7000 },
      { type: addToCart.fulfilled.type, payload: noMin },
    );
    expect(state.freeShippingMin).toBe(7000);
  });

  it('changes set `updating`, fetchCart sets `status`, errors are remembered', () => {
    const busy = cartReducer(initialCartState, { type: updateCartItem.pending.type });
    expect(busy.updating).toBe(true);
    expect(cartReducer(busy, { type: updateCartItem.rejected.type }).updating).toBe(false);

    const loading = cartReducer(initialCartState, { type: fetchCart.pending.type });
    expect(loading.status).toBe('loading');
    const failed = cartReducer(loading, {
      type: fetchCart.rejected.type,
      payload: { message: 'Network error' },
    });
    expect(failed).toMatchObject({ status: 'idle', error: 'Network error' });
    // Without a payload a default message is used
    expect(cartReducer(loading, { type: fetchCart.rejected.type }).error).toBe(
      'Could not load your cart',
    );
  });

  it('logout, a dead token (fetchMe.rejected) and resetCart all empty the cart', () => {
    const full = cartReducer(initialCartState, {
      type: fetchCart.fulfilled.type,
      payload: fullCart,
    });
    expect(cartReducer(full, logout())).toEqual(initialCartState);
    expect(cartReducer(full, { type: fetchMe.rejected.type })).toEqual(initialCartState);
    expect(cartReducer(full, resetCart())).toEqual(initialCartState);
  });

  it('selectors read the cart', () => {
    const state = { cart: { ...initialCartState, itemCount: 4, updating: true } };
    expect(selectCart(state).itemCount).toBe(4);
    expect(selectCartCount(state)).toBe(4);
    expect(selectCartUpdating(state)).toBe(true);
  });
});

describe('cartSlice – thunks (with the mock API)', () => {
  it('fetchCart loads the server cart', async () => {
    seedCart([{ product: phone, quantity: 2 }]);
    const store = makeStore();
    await store.dispatch(fetchCart());
    expect(store.getState().cart).toMatchObject({
      itemCount: 2,
      subtotal: 4000,
      shipping: 250, // below Rs 5,000 → the server adds shipping
      total: 4250,
    });
  });

  it('addToCart, updateCartItem, removeCartItem and clearCart each store the new server cart', async () => {
    const store = makeStore();
    await store.dispatch(addToCart({ productId: phone._id })).unwrap(); // quantity defaults to 1
    expect(selectCartCount(store.getState())).toBe(1);

    await store.dispatch(addToCart({ productId: phone._id, quantity: 2 })).unwrap();
    expect(store.getState().cart.items[0].quantity).toBe(3); // the server adds quantities

    await store.dispatch(updateCartItem({ productId: phone._id, quantity: 5 })).unwrap();
    expect(store.getState().cart).toMatchObject({ itemCount: 5, total: 10000, shipping: 0 });

    await store.dispatch(addToCart({ productId: headphones._id, quantity: 1 })).unwrap();
    await store.dispatch(removeCartItem(phone._id)).unwrap();
    expect(store.getState().cart.items.map((i) => i.product._id)).toEqual([headphones._id]);

    await store.dispatch(clearCart()).unwrap();
    expect(store.getState().cart).toMatchObject({ items: [], itemCount: 0, total: 0 });
  });

  it('rejects with the server message when a limit is broken (cart unchanged)', async () => {
    seedCart([{ product: phone, quantity: 9 }]);
    const store = makeStore();
    await store.dispatch(fetchCart());
    await expect(
      store.dispatch(addToCart({ productId: phone._id, quantity: 2 })).unwrap(),
    ).rejects.toMatchObject({ status: 400, message: 'You can buy at most 10 of one product' });
    await expect(
      store.dispatch(addToCart({ productId: headphones._id, quantity: 4 })).unwrap(),
    ).rejects.toMatchObject({ message: 'Only 3 of Wireless Headphones left in stock' });
    await expect(
      store.dispatch(addToCart({ productId: soldOut._id, quantity: 1 })).unwrap(),
    ).rejects.toMatchObject({ message: 'Smart Watch is out of stock' });
    expect(store.getState().cart).toMatchObject({ itemCount: 9, updating: false });
  });

  it('fetchCart failure keeps the message for the page', async () => {
    server.use(http.get(url('/cart'), () => fail(500, 'Server down')));
    const store = makeStore();
    await store.dispatch(fetchCart());
    expect(store.getState().cart).toMatchObject({ status: 'idle', error: 'Server down' });
  });
});

describe('wishlistSlice', () => {
  it('reducers: fetch, toggle, logout', () => {
    const payload = { productIds: [phone._id], items: [phone] };
    const loading = wishlistReducer(undefined, { type: fetchWishlist.pending.type });
    expect(loading.status).toBe('loading');
    const loaded = wishlistReducer(loading, { type: fetchWishlist.fulfilled.type, payload });
    expect(loaded).toEqual({
      productIds: [phone._id],
      items: [phone],
      status: 'idle',
      updating: false,
    });
    expect(wishlistReducer(loading, { type: fetchWishlist.rejected.type }).status).toBe('idle');

    const busy = wishlistReducer(loaded, { type: toggleWishlist.pending.type });
    expect(busy.updating).toBe(true);
    expect(wishlistReducer(busy, { type: toggleWishlist.rejected.type }).updating).toBe(false);

    expect(wishlistReducer(loaded, logout())).toEqual(initialWishlistState);
    expect(wishlistReducer(loaded, { type: fetchMe.rejected.type })).toEqual(initialWishlistState);
  });

  it('selectors: count and "is this product saved?"', () => {
    const state = { wishlist: { ...initialWishlistState, productIds: [phone._id] } };
    expect(selectWishlistCount(state)).toBe(1);
    expect(selectIsInWishlist(phone._id)(state)).toBe(true);
    expect(selectIsInWishlist(headphones._id)(state)).toBe(false);
  });

  it('toggleWishlist adds a new product, then removes it on the second call', async () => {
    const store = makeStore();
    const first = await store.dispatch(toggleWishlist(phone._id)).unwrap();
    expect(first.added).toBe(true);
    expect(store.getState().wishlist.productIds).toEqual([phone._id]);

    const second = await store.dispatch(toggleWishlist(phone._id)).unwrap();
    expect(second.added).toBe(false);
    expect(selectWishlistCount(store.getState())).toBe(0);
  });

  it('fetchWishlist loads saved products; errors reject with the server message', async () => {
    seedWishlist([phone, headphones]);
    const store = makeStore();
    await store.dispatch(fetchWishlist());
    expect(selectWishlistCount(store.getState())).toBe(2);

    server.use(http.get(url('/wishlist'), () => fail(500, 'Server down')));
    await expect(store.dispatch(fetchWishlist()).unwrap()).rejects.toMatchObject({
      message: 'Server down',
    });
    server.use(http.post(url('/wishlist/:id'), () => fail(404, 'Product not found')));
    await expect(store.dispatch(toggleWishlist(soldOut._id)).unwrap()).rejects.toMatchObject({
      status: 404,
    });
  });

  it('turns numeric ids into strings so includes() always matches', async () => {
    server.use(http.get(url('/wishlist'), () => ok('Wishlist', { productIds: [42], items: [] })));
    const store = makeStore();
    await store.dispatch(fetchWishlist());
    expect(store.getState().wishlist.productIds).toEqual(['42']);
  });
});
