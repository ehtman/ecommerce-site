/**
 * Page tests for /account/addresses (branch 12): list, add, edit, delete (with confirm),
 * set default (optimistic, with rollback), the 5-address limit, and the loading/empty/error
 * states. The mock API remembers changes (tests/msw/handlers/account.js), and
 * resetAccountDb() gives every test the same two starting addresses.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderApp } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { accountDb, resetAccountDb } from '../msw/handlers/account';
import { customer, loggedInAs } from '../msw/fixtures';
import { makeAddress, newAddressInput } from '../msw/fixtures/account';

beforeEach(() => resetAccountDb());

const openAddresses = () =>
  renderApp('/account/addresses', { preloadedState: loggedInAs(customer) });

// All address cards, in screen order
const cards = () =>
  within(screen.getByRole('list', { name: 'Saved addresses' })).getAllByRole('listitem');

describe('AddressesPage – loading, list, empty, error', () => {
  it('shows a spinner, then the addresses with the default first', async () => {
    openAddresses();
    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Saved addresses' })).toBeInTheDocument();

    expect(cards()).toHaveLength(2);
    const [home, work] = cards();
    expect(home).toHaveTextContent('Home');
    expect(home).toHaveTextContent('Default');
    expect(home).toHaveTextContent('House 12, Street 4, Block B, Model Town');
    expect(home).toHaveTextContent('Lahore, Punjab 54000');
    // The default card has no "Set as default" button; the other one has
    expect(within(home).queryByRole('button', { name: /as default/ })).not.toBeInTheDocument();
    expect(work).toHaveTextContent('Office 7, Main Boulevard');
    expect(work).not.toHaveTextContent('Default');
    expect(within(work).getByRole('button', { name: /as default/ })).toBeInTheDocument();
    expect(screen.getByText('You can save up to 5 addresses.')).toBeInTheDocument();
    // The Addresses tab is highlighted
    expect(screen.getByRole('link', { name: 'Addresses' })).toHaveClass('bg-primary');
  });

  it('shows the empty state when there are no addresses', async () => {
    resetAccountDb([]);
    openAddresses();
    expect(await screen.findByText('No saved addresses')).toBeInTheDocument();
    expect(screen.getByText('Add an address to speed up checkout.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add address' })).toBeInTheDocument();
  });

  it('shows a load error with "Try again", which reloads the list', async () => {
    server.use(
      http.get(url('/addresses'), () => fail(500, 'Something went wrong'), { once: true }),
    );
    const { user } = openAddresses();
    expect(await screen.findByText('Could not load your addresses')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: 'Saved addresses' })).toBeInTheDocument();
    expect(cards()).toHaveLength(2);
  });
});

describe('AddressesPage – add and edit', () => {
  it('adds an address in a modal; the list shows it afterwards', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: 'Add address' }));
    const dialog = screen.getByRole('dialog', { name: 'Add address' });

    await user.type(within(dialog).getByLabelText('Full name'), newAddressInput.fullName);
    await user.type(within(dialog).getByLabelText('Phone'), newAddressInput.phone);
    await user.type(within(dialog).getByLabelText('Address line 1'), newAddressInput.addressLine1);
    await user.type(within(dialog).getByLabelText('City'), newAddressInput.city);
    await user.selectOptions(within(dialog).getByLabelText('Province'), 'Islamabad');
    await user.type(within(dialog).getByLabelText('Postal code'), newAddressInput.postalCode);
    await user.click(within(dialog).getByRole('button', { name: 'Add address' }));

    expect(await screen.findByText('Address added')).toBeInTheDocument();
    await waitFor(() => expect(cards()).toHaveLength(3));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cards().some((card) => card.textContent.includes('Flat 3, Blue Area'))).toBe(true);
  });

  it('client validation keeps the modal open and sends nothing', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: 'Add address' }));
    const dialog = screen.getByRole('dialog', { name: 'Add address' });
    await user.click(within(dialog).getByRole('button', { name: 'Add address' }));
    expect(
      await within(dialog).findByText('Full name must be 2–60 characters'),
    ).toBeInTheDocument();
    expect(accountDb()).toHaveLength(2);
  });

  it('"Cancel" and Escape close the modal without saving', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: 'Add address' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Edit Work address/ }));
    expect(screen.getByRole('dialog', { name: 'Edit address' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edits an address (prefilled) and shows the new values', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Edit Work address/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit address' });
    expect(within(dialog).getByLabelText('City')).toHaveValue('Karachi');

    await user.clear(within(dialog).getByLabelText('City'));
    await user.type(within(dialog).getByLabelText('City'), 'Hyderabad');
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Address updated')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/Hyderabad, Sindh 75500/)).toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('saving with "Make this my default" moves the Default badge', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Edit Work address/ }));
    const dialog = screen.getByRole('dialog', { name: 'Edit address' });
    await user.click(
      within(dialog).getByRole('checkbox', { name: 'Make this my default address' }),
    );
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    // After the reload the server's order applies: the new default comes first
    await waitFor(() => expect(cards()[0]).toHaveTextContent('Work'));
    expect(cards()[0]).toHaveTextContent('Default');
    expect(cards()[1]).not.toHaveTextContent('Default');
  });

  it('hides "Add address" at 5 addresses and explains the limit', async () => {
    resetAccountDb(
      ['a1', 'a2', 'a3', 'a4', 'a5'].map((_id, i) => makeAddress({ _id, isDefault: i === 0 })),
    );
    openAddresses();
    expect(
      await screen.findByText(
        'You have saved the maximum of 5 addresses. Delete one to add another.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add address' })).not.toBeInTheDocument();
  });
});

describe('AddressesPage – delete', () => {
  it('asks first; "Back" keeps the address', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Delete Work address/ }));
    expect(screen.getByRole('dialog', { name: 'Delete address?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(cards()).toHaveLength(2);
    expect(accountDb()).toHaveLength(2);
  });

  it('deletes after confirming; deleting the default gives another address the badge', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Delete Home address/ }));
    const dialog = screen.getByRole('dialog', { name: 'Delete address?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('Address deleted')).toBeInTheDocument();
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(cards()[0]).toHaveTextContent('Work');
    expect(cards()[0]).toHaveTextContent('Default'); // the server picked the new default
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('a failed delete keeps the card and shows the error', async () => {
    server.use(http.delete(url('/addresses/:id'), () => fail(404, 'Address not found')));
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Delete Work address/ }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Delete address?' })).getByRole('button', {
        name: 'Delete',
      }),
    );
    expect(await screen.findByText('Address not found')).toBeInTheDocument();
    // The dialog stays open (so the user can retry or go back) and nothing disappeared
    expect(screen.getByRole('dialog', { name: 'Delete address?' })).toBeInTheDocument();
    expect(cards()).toHaveLength(2);
  });
});

describe('AddressesPage – set default (optimistic update)', () => {
  it('moves the badge at once and keeps the server order afterwards', async () => {
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Set Work address .* as default/ }));
    expect(await screen.findByText('Default address updated')).toBeInTheDocument();
    expect(cards()[0]).toHaveTextContent('Work');
    expect(cards()[0]).toHaveTextContent('Default');
    expect(within(cards()[1]).getByRole('button', { name: /as default/ })).toBeInTheDocument();
    expect(accountDb().find((a) => a._id === 'a2').isDefault).toBe(true);
  });

  it('shows the change BEFORE the server answers, and rolls back when it fails', async () => {
    // A request we can finish whenever we want: the handler waits for this promise
    let finish;
    const gate = new Promise((resolve) => {
      finish = resolve;
    });
    server.use(
      http.patch(url('/addresses/:id/default'), async () => {
        await gate;
        return fail(500, 'Could not update the default address');
      }),
    );
    const { user } = openAddresses();
    await user.click(await screen.findByRole('button', { name: /Set Work address .* as default/ }));

    // Optimistic: the Work card already shows "Default" although the server has not answered
    // The address text is split over several text nodes, so we find the cards by content
    const work = cards().find((card) => card.textContent.includes('Office 7'));
    const home = cards().find((card) => card.textContent.includes('House 12'));
    await waitFor(() => expect(work).toHaveTextContent('Default'));
    expect(home).not.toHaveTextContent('Default');

    finish(); // now the server says no
    expect(await screen.findByText('Could not update the default address')).toBeInTheDocument();
    // Rolled back: Home is the default again
    await waitFor(() => expect(cards()[0]).toHaveTextContent('Default'));
    expect(cards()[0]).toHaveTextContent('Home');
    expect(cards()[1]).not.toHaveTextContent('Default');
  });
});
