/**
 * Page tests for /admin/reviews: moderation (hide/show/delete) and filters.
 */
import { screen, waitFor, within } from '@testing-library/react';
import { http } from 'msw';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, url } from '../../msw/handlers';

describe('ReviewsPage', () => {
  it('lists reviews with product, customer, rating and status', async () => {
    renderAdmin('/admin/reviews');
    const row = (await screen.findByRole('link', { name: 'Ceramic Mug' })).closest('tr');
    expect(screen.getByRole('link', { name: 'Ceramic Mug' })).toHaveAttribute(
      'href',
      '/product/ceramic-mug',
    );
    expect(within(row).getByLabelText('Rated 5 out of 5')).toBeInTheDocument();
    expect(within(row).getByText('Lovely:')).toBeInTheDocument();
    expect(within(row).getByText('Visible')).toBeInTheDocument();
    const spam = screen.getByText('Spam spam spam spam spam').closest('tr');
    expect(within(spam).getByText('—')).toBeInTheDocument(); // the product was deleted
    expect(within(spam).getByText('Hidden')).toBeInTheDocument();
  });

  it('hides a visible review and shows a hidden one', async () => {
    const patches = spyRequests('patch', '/admin/reviews/:id/visibility');
    const { user } = renderAdmin('/admin/reviews');
    await user.click(await screen.findByRole('button', { name: 'Hide review by Ali Khan' }));
    expect(await screen.findByText('Review hidden')).toBeInTheDocument();
    expect(patches[0]).toMatchObject({ params: { id: 'rev1' }, body: { isVisible: false } });

    // the list reloads after a change, so wait for the button to come back
    await user.click(await screen.findByRole('button', { name: 'Show review by Sara Ahmed' }));
    expect(await screen.findByText('Review is visible again')).toBeInTheDocument();
    expect(patches[1]).toMatchObject({ params: { id: 'rev2' }, body: { isVisible: true } });
  });

  it('shows the server message when hiding fails', async () => {
    server.use(
      http.patch(url('/admin/reviews/:id/visibility'), () => fail(404, 'Review not found')),
    );
    const { user } = renderAdmin('/admin/reviews');
    await user.click(await screen.findByRole('button', { name: 'Hide review by Ali Khan' }));
    expect(await screen.findByText('Review not found')).toBeInTheDocument();
  });

  it('deletes a review only after confirming', async () => {
    const deletes = spyRequests('delete', '/reviews/:id');
    const { user } = renderAdmin('/admin/reviews');
    await user.click(await screen.findByRole('button', { name: 'Delete review by Sara Ahmed' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete review?' });
    await user.click(within(dialog).getByRole('button', { name: 'Back' }));
    expect(deletes).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: 'Delete review by Sara Ahmed' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Review deleted')).toBeInTheDocument();
    expect(deletes[0].params.id).toBe('rev2');
  });

  it('shows the server message when a delete fails', async () => {
    server.use(http.delete(url('/reviews/:id'), () => fail(403, 'Not allowed')));
    const { user } = renderAdmin('/admin/reviews');
    await user.click(await screen.findByRole('button', { name: 'Delete review by Ali Khan' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }));
    expect(await screen.findByText('Not allowed')).toBeInTheDocument();
  });

  it('filters by visibility and rating', async () => {
    const calls = spyRequests('get', '/admin/reviews');
    const { user } = renderAdmin('/admin/reviews');
    await screen.findByText('Keeps my tea warm for ages.');
    await user.selectOptions(screen.getByLabelText('Visibility'), 'hidden');
    await waitFor(() =>
      expect(screen.queryByText('Keeps my tea warm for ages.')).not.toBeInTheDocument(),
    );
    expect(await screen.findByText('Spam spam spam spam spam')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Rating'), '1 stars');
    await waitFor(() =>
      expect(calls.at(-1).query).toEqual({ rating: '1', visibility: 'hidden', page: '1' }),
    );
  });

  it('shows a load error', async () => {
    server.use(http.get(url('/admin/reviews'), () => fail(500, 'Could not load reviews')));
    renderAdmin('/admin/reviews');
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load reviews');
  });
});
