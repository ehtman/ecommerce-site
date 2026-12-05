/**
 * Page tests for /admin/coupons: list, create/edit dialog (validation, success, server errors)
 * and delete.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, url } from '../../msw/handlers';

async function openAdd(user) {
  await user.click(await screen.findByRole('button', { name: 'Add coupon' }));
  return screen.getByRole('dialog', { name: 'Add coupon' });
}

describe('CouponsPage', () => {
  it('lists coupons with discount, minimum, usage, dates and state', async () => {
    renderAdmin('/admin/coupons');
    const welcome = (await screen.findByText('WELCOME10')).closest('tr');
    expect(within(welcome).getByText('10% (max Rs 500)')).toBeInTheDocument();
    expect(within(welcome).getByText('Rs 1,000')).toBeInTheDocument();
    expect(within(welcome).getByText('4 / 100')).toBeInTheDocument();
    expect(within(welcome).getByText('1 Jan 2026 – 31 Dec 2026')).toBeInTheDocument();
    expect(within(welcome).getByText('active')).toBeInTheDocument();
    const flat = screen.getByText('FLAT500').closest('tr');
    expect(within(flat).getByText('Rs 500')).toBeInTheDocument();
    expect(within(flat).getByText('0')).toBeInTheDocument(); // unlimited: no "/ limit"
    expect(within(flat).getByText('expired')).toBeInTheDocument();
  });

  it('validates the form and sends nothing', async () => {
    const calls = spyRequests('post', '/admin/coupons');
    const { user } = renderAdmin('/admin/coupons');
    const dialog = await openAdd(user);
    await user.type(within(dialog).getByLabelText('Code'), 'a!');
    await user.type(within(dialog).getByLabelText('Percent off (1–90)'), '95');
    await user.click(within(dialog).getByRole('button', { name: 'Save coupon' }));
    expect(
      await within(dialog).findByText('Code must be 3–20 letters or digits'),
    ).toBeInTheDocument();
    expect(within(dialog).getByText('Percentage must be 1–90')).toBeInTheDocument();
    expect(within(dialog).getByText('Expiry date is required')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('refuses an expiry before the start date', async () => {
    const { user } = renderAdmin('/admin/coupons');
    const dialog = await openAdd(user);
    await user.type(within(dialog).getByLabelText('Code'), 'SALE5');
    await user.type(within(dialog).getByLabelText('Percent off (1–90)'), '5');
    await user.clear(within(dialog).getByLabelText('Starts on'));
    await user.type(within(dialog).getByLabelText('Starts on'), '2026-12-10');
    await user.type(within(dialog).getByLabelText('Expires on'), '2026-12-01');
    await user.click(within(dialog).getByRole('button', { name: 'Save coupon' }));
    expect(
      await within(dialog).findByText('Expiry must be on or after the start date'),
    ).toBeInTheDocument();
  });

  it('creates a fixed coupon (no max discount, unlimited use, valid all day)', async () => {
    const creates = spyRequests('post', '/admin/coupons');
    const { user } = renderAdmin('/admin/coupons');
    const dialog = await openAdd(user);
    expect(within(dialog).getByLabelText('Max discount (Rs, optional)')).toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText('Type'), 'fixed');
    // "Max discount" only makes sense for percentages
    expect(within(dialog).queryByLabelText('Max discount (Rs, optional)')).not.toBeInTheDocument();
    await user.type(within(dialog).getByLabelText('Code'), 'eid300');
    await user.type(within(dialog).getByLabelText('Amount off (Rs)'), '300');
    await user.clear(within(dialog).getByLabelText('Minimum order (Rs)'));
    await user.type(within(dialog).getByLabelText('Minimum order (Rs)'), '2000');
    await user.clear(within(dialog).getByLabelText('Starts on'));
    await user.type(within(dialog).getByLabelText('Starts on'), '2026-12-01');
    await user.type(within(dialog).getByLabelText('Expires on'), '2026-12-31');
    await user.click(within(dialog).getByRole('button', { name: 'Save coupon' }));

    expect(await screen.findByText('Coupon created')).toBeInTheDocument();
    expect(creates[0].body).toEqual({
      code: 'EID300', // upper-cased
      description: '',
      type: 'fixed',
      value: 300,
      maxDiscount: null,
      minOrderAmount: 2000,
      usageLimit: null, // empty = unlimited
      startsAt: '2026-12-01',
      expiresAt: '2026-12-31T23:59:59',
      isActive: true,
    });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('edits a coupon with its values filled in', async () => {
    const updates = spyRequests('put', '/admin/coupons/:id');
    const { user } = renderAdmin('/admin/coupons');
    await user.click(await screen.findByRole('button', { name: 'Edit WELCOME10' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit coupon' });
    expect(within(dialog).getByLabelText('Code')).toHaveValue('WELCOME10');
    expect(within(dialog).getByLabelText('Max discount (Rs, optional)')).toHaveValue(500);
    expect(within(dialog).getByLabelText('Expires on')).toHaveValue('2026-12-31');
    await user.clear(within(dialog).getByLabelText('Usage limit (optional)'));
    await user.type(within(dialog).getByLabelText('Usage limit (optional)'), '200');
    await user.click(within(dialog).getByRole('button', { name: 'Save coupon' }));
    expect(await screen.findByText('Coupon updated')).toBeInTheDocument();
    expect(updates[0].params.id).toBe('cpn1');
    expect(updates[0].body).toMatchObject({ maxDiscount: 500, usageLimit: 200 });
  });

  it('shows a server field error under the code', async () => {
    server.use(
      http.post(url('/admin/coupons'), () =>
        fail(409, 'Coupon code already exists', [{ field: 'code', message: 'This code is taken' }]),
      ),
    );
    const { user } = renderAdmin('/admin/coupons');
    const dialog = await openAdd(user);
    await user.type(within(dialog).getByLabelText('Code'), 'WELCOME10');
    await user.type(within(dialog).getByLabelText('Percent off (1–90)'), '10');
    await user.type(within(dialog).getByLabelText('Expires on'), '2099-12-31');
    await user.click(within(dialog).getByRole('button', { name: 'Save coupon' }));
    expect(await within(dialog).findByText('This code is taken')).toBeInTheDocument();
  });

  it('closes the dialog with Cancel', async () => {
    const { user } = renderAdmin('/admin/coupons');
    const dialog = await openAdd(user);
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('deletes a coupon after confirming', async () => {
    const deletes = spyRequests('delete', '/admin/coupons/:id');
    const lists = spyRequests('get', '/admin/coupons');
    const { user } = renderAdmin('/admin/coupons');
    await user.click(await screen.findByRole('button', { name: 'Delete FLAT500' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete FLAT500?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Coupon deleted')).toBeInTheDocument();
    expect(deletes[0].params.id).toBe('cpn2');
    await waitFor(() => expect(lists).toHaveLength(2));
  });

  it('shows the server message when a delete fails', async () => {
    server.use(http.delete(url('/admin/coupons/:id'), () => fail(404, 'Coupon not found')));
    const { user } = renderAdmin('/admin/coupons');
    await user.click(await screen.findByRole('button', { name: 'Delete FLAT500' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Coupon not found')).toBeInTheDocument();
  });

  it('shows a load error', async () => {
    server.use(http.get(url('/admin/coupons'), () => fail(500, 'Could not load coupons')));
    renderAdmin('/admin/coupons');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load coupons');
  });
});
