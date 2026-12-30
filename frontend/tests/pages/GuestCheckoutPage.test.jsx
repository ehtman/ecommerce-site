import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath, renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { ok, url } from '../msw/handlers';
import { CUSTOMER_TOKEN, customer } from '../msw/fixtures';
import { makeOrder } from '../msw/fixtures/orders';
import { cartView, phone } from '../msw/fixtures/cart';

describe('Guest checkout', () => {
  it('places an order and immediately prompts a new customer to complete their account', async () => {
    let orderRequest;
    const order = makeOrder(81, {
      user: undefined,
      guestEmail: 'new-customer@example.com',
      orderNumber: 'ORD-20261226-00081',
      totalPrice: 2250,
    });
    const accountUser = {
      ...customer,
      email: 'new-customer@example.com',
      isEmailVerified: false,
      passwordSetupRequired: true,
    };
    server.use(
      http.post(url('/orders/guest'), async ({ request }) => {
        orderRequest = await request.json();
        return ok(
          'Order placed successfully',
          { order, account: { token: CUSTOMER_TOKEN, user: accountUser } },
          201,
        );
      }),
    );

    const { user, store } = renderApp('/checkout', {
      preloadedState: {
        cart: { ...cartView([{ product: phone, quantity: 1 }]), status: 'idle', updating: false },
      },
    });
    await user.type(screen.getByLabelText('Full name'), 'Ali Khan');
    await user.type(screen.getByLabelText('Email address'), accountUser.email);
    await user.type(screen.getByLabelText('Phone'), '03001234567');
    await user.type(screen.getByLabelText('Address line 1'), 'House 12, Street 4');
    await user.type(screen.getByLabelText('City'), 'Lahore');
    await user.type(screen.getByLabelText('Postal code'), '54000');
    const placeOrderButton = screen.getByRole('button', { name: /Place order/ });
    expect(placeOrderButton).toBeEnabled();
    await user.click(placeOrderButton);
    await screen.findByText('Order placed successfully');

    await waitFor(() => expect(currentPath()).toMatch(/^\/order-success\//));
    expect(screen.getByRole('heading', { name: 'Order placed successfully' })).toBeInTheDocument();
    expect(screen.getByText('Enter a password to complete your account')).toBeInTheDocument();
    expect(screen.getByLabelText('Create a strong password')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Skip for now — use the email link later' }),
    ).toBeInTheDocument();
    expect(store.getState().auth.user.email).toBe(accountUser.email);
    expect(orderRequest).toMatchObject({
      email: accountUser.email,
      items: [{ productId: phone._id, quantity: 1 }],
    });
  });
});
