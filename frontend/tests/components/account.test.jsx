/**
 * Component tests for branch 12: the new form fields in common/Input.jsx (Select, Textarea,
 * Checkbox) and the shared checkout/AddressForm.
 * AddressForm talks to the (mock) API, so it is rendered with renderWithProviders: a real
 * store with a logged-in customer, the real axios interceptors and a Toaster.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { Checkbox, Select, Textarea } from '../../src/components/common/Input';
import AddressForm from '../../src/components/checkout/AddressForm';
import { renderWithProviders } from '../helpers/renderWithProviders';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { accountDb, resetAccountDb } from '../msw/handlers/account';
import { customer, loggedInAs } from '../msw/fixtures';
import { makeAddress, newAddressInput } from '../msw/fixtures/account';

beforeEach(() => resetAccountDb());

describe('Select, Textarea and Checkbox', () => {
  it('Select links its label and shows a hint, then an error instead', () => {
    const { rerender } = render(
      <Select label="Province" name="province" hint="Where you live">
        <option>Punjab</option>
        <option>Sindh</option>
      </Select>,
    );
    const select = screen.getByLabelText('Province');
    expect(select).toHaveValue('Punjab'); // the first option is selected by default
    expect(select).toHaveAccessibleDescription('Where you live');
    expect(select).toHaveAttribute('aria-invalid', 'false');

    rerender(
      <Select label="Province" name="province" error="Choose a province">
        <option>Punjab</option>
      </Select>,
    );
    expect(screen.getByLabelText('Province')).toHaveAccessibleDescription('Choose a province');
    expect(screen.getByLabelText('Province')).toHaveAttribute('aria-invalid', 'true');
  });

  it('Select works without a label or message', () => {
    render(
      <Select name="sort" aria-label="Sort">
        <option>Newest</option>
      </Select>,
    );
    expect(screen.getByRole('combobox', { name: 'Sort' })).not.toHaveAttribute('aria-describedby');
  });

  it('Textarea renders rows, label and error', async () => {
    render(<Textarea label="Comment" name="comment" rows={3} error="Too short" />);
    const textarea = screen.getByLabelText('Comment');
    expect(textarea).toHaveAttribute('rows', '3');
    expect(textarea).toHaveAccessibleDescription('Too short');
    await userEvent.type(textarea, 'Great product');
    expect(textarea).toHaveValue('Great product');
  });

  it('Textarea defaults to 4 rows and no description', () => {
    render(<Textarea label="Notes" id="notes" />);
    expect(screen.getByLabelText('Notes')).toHaveAttribute('rows', '4');
    expect(screen.getByLabelText('Notes')).not.toHaveAttribute('aria-describedby');
  });

  it('Checkbox toggles when its text is clicked', async () => {
    render(<Checkbox label="Make default" name="isDefault" />);
    const box = screen.getByRole('checkbox', { name: 'Make default' });
    expect(box).not.toBeChecked();
    await userEvent.click(screen.getByText('Make default'));
    expect(box).toBeChecked();
  });
});

// Types the given values into the AddressForm (only the fields that are passed)
async function fillAddress(user, values) {
  const fields = {
    fullName: 'Full name',
    phone: 'Phone',
    addressLine1: 'Address line 1',
    addressLine2: 'Address line 2 (optional)',
    city: 'City',
    postalCode: 'Postal code',
  };
  for (const [key, label] of Object.entries(fields)) {
    if (values[key] !== undefined) {
      await user.clear(screen.getByLabelText(label));
      if (values[key]) await user.type(screen.getByLabelText(label), values[key]);
    }
  }
  if (values.label) await user.selectOptions(screen.getByLabelText('Label'), values.label);
  if (values.province) await user.selectOptions(screen.getByLabelText('Province'), values.province);
}

const renderForm = (props = {}) =>
  renderWithProviders(<AddressForm onSaved={vi.fn()} {...props} />, {
    preloadedState: loggedInAs(customer),
  });

describe('AddressForm', () => {
  it('starts empty in "add" mode with sensible defaults', () => {
    renderForm();
    expect(screen.getByLabelText('Label')).toHaveValue('Home');
    expect(screen.getByLabelText('Province')).toHaveValue('Punjab');
    expect(screen.getByLabelText('Full name')).toHaveValue('');
    expect(screen.getByLabelText('Phone')).toHaveAccessibleDescription(
      '11 digits starting with 03, e.g. 03001234567',
    );
    expect(
      screen.getByRole('checkbox', { name: 'Make this my default address' }),
    ).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Add address' })).toBeInTheDocument();
    // No onCancel prop → no Cancel button
    expect(screen.queryByRole('button', { name: 'Cancel' })).not.toBeInTheDocument();
    // All 7 provinces are offered
    expect(
      screen.getAllByRole('option', { name: /Punjab|Sindh|KPK|Balochistan|Islamabad|GB|AJK/ }),
    ).toHaveLength(7);
  });

  it('shows every validation error and sends NO request', async () => {
    const onSaved = vi.fn();
    let requests = 0;
    server.events.on('request:start', ({ request }) => {
      if (request.method === 'POST') requests += 1;
    });
    const { user } = renderForm({ onSaved });
    await fillAddress(user, {
      fullName: 'A',
      phone: '12345',
      addressLine1: 'abc',
      city: 'L',
      postalCode: '540',
    });
    await user.click(screen.getByRole('button', { name: 'Add address' }));

    expect(await screen.findByText('Full name must be 2–60 characters')).toBeInTheDocument();
    expect(screen.getByText('Phone must be 03XXXXXXXXX')).toBeInTheDocument();
    expect(screen.getByText('Address line 1 must be 5–120 characters')).toBeInTheDocument();
    expect(screen.getByText('City must be 2–50 characters')).toBeInTheDocument();
    expect(screen.getByText('Postal code must be 5 digits')).toBeInTheDocument();
    expect(requests).toBe(0);
    expect(onSaved).not.toHaveBeenCalled();
    server.events.removeAllListeners();
  });

  it('creates an address: sends only form fields, toasts and calls onSaved', async () => {
    const onSaved = vi.fn();
    let sentBody;
    server.events.on('request:start', async ({ request }) => {
      if (request.method === 'POST') sentBody = await request.clone().json();
    });
    const { user } = renderForm({ onSaved });
    await fillAddress(user, { ...newAddressInput, label: 'Other', province: 'Islamabad' });
    await user.click(screen.getByRole('checkbox', { name: 'Make this my default address' }));
    await user.click(screen.getByRole('button', { name: 'Add address' }));

    expect(await screen.findByText('Address added')).toBeInTheDocument();
    expect(sentBody).toEqual({
      ...newAddressInput,
      label: 'Other',
      province: 'Islamabad',
      addressLine2: '',
      isDefault: true, // a checkbox gives a real boolean, not "on"
    });
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: 'Sara Ahmed', isDefault: true }),
    );
    server.events.removeAllListeners();
  });

  it('edits an address: prefilled fields, PUT to its id, "Cancel" calls onCancel', async () => {
    const onSaved = vi.fn();
    const onCancel = vi.fn();
    const address = makeAddress({
      _id: 'a2',
      label: 'Work',
      city: 'Karachi',
      province: 'Sindh',
      addressLine2: undefined,
    });
    const { user } = renderForm({ address, onSaved, onCancel });

    expect(screen.getByLabelText('Label')).toHaveValue('Work');
    expect(screen.getByLabelText('Province')).toHaveValue('Sindh');
    expect(screen.getByLabelText('City')).toHaveValue('Karachi');
    expect(screen.getByLabelText('Address line 2 (optional)')).toHaveValue(''); // missing → ''

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await fillAddress(user, { city: 'Hyderabad' });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Address updated')).toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ _id: 'a2', city: 'Hyderabad' }));
    expect(accountDb().find((a) => a._id === 'a2').city).toBe('Hyderabad');
  });

  it('shows server field errors under the input and the message as a toast', async () => {
    server.use(
      http.post(url('/addresses'), () =>
        fail(400, 'Validation failed', [
          { field: 'postalCode', message: 'Postal code must be 5 digits' },
        ]),
      ),
    );
    const onSaved = vi.fn();
    const { user } = renderForm({ onSaved });
    await fillAddress(user, newAddressInput);
    await user.click(screen.getByRole('button', { name: 'Add address' }));

    await waitFor(() =>
      expect(screen.getByLabelText('Postal code')).toHaveAccessibleDescription(
        'Postal code must be 5 digits',
      ),
    );
    expect(await screen.findByText('Validation failed')).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('shows the "at most 5 addresses" error from the server', async () => {
    resetAccountDb(['a1', 'a2', 'a3', 'a4', 'a5'].map((_id) => makeAddress({ _id })));
    const { user } = renderForm();
    await fillAddress(user, newAddressInput);
    await user.click(screen.getByRole('button', { name: 'Add address' }));
    expect(await screen.findByText('You can save at most 5 addresses')).toBeInTheDocument();
    expect(accountDb()).toHaveLength(5);
  });
});
