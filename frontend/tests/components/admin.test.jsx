/**
 * Component tests for the admin building blocks (components/admin/AdminParts.jsx) and the
 * ImageUploader (components/common/ImageUploader.jsx).
 */
import { useState } from 'react';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http } from 'msw';
import { Package } from 'lucide-react';
import { renderWithProviders } from '../helpers/renderWithProviders';
import { spyRequests } from '../helpers/admin';
import { server } from '../msw/server';
import { fail, url } from '../msw/handlers';
import { DataTable, LoadError, PageHeader, StatCard } from '../../src/components/admin/AdminParts';
import ImageUploader from '../../src/components/common/ImageUploader';

const COLUMNS = [
  { key: 'name', label: 'Name' },
  { key: 'price', label: 'Price', render: (r) => `Rs ${r.price}` },
];

describe('DataTable', () => {
  it('renders one row per item, using render() when a column has one', () => {
    renderWithProviders(
      <DataTable
        caption="Things"
        columns={COLUMNS}
        rows={[
          { _id: '1', name: 'Mug', price: 100 },
          { _id: '2', name: 'Pan', price: 200 },
        ]}
      />,
    );
    const table = screen.getByRole('table', { name: 'Things' });
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual(['Name', 'Price']);
    expect(within(table).getByRole('cell', { name: 'Rs 200' })).toBeInTheDocument();
  });

  it('shows skeleton rows while loading and the empty text when there are no rows', () => {
    const { rerender } = renderWithProviders(
      <DataTable columns={COLUMNS} rows={[]} loading caption="T" />,
    );
    expect(screen.getAllByTestId('skeleton-row')).toHaveLength(5);
    expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    rerender(<DataTable columns={COLUMNS} rows={[]} emptyText="Nothing yet" caption="T" />);
    expect(screen.getByRole('cell', { name: 'Nothing yet' })).toHaveAttribute('colspan', '2');
  });

  it('can use another property as the row key', () => {
    renderWithProviders(
      <DataTable columns={COLUMNS} rowKey="name" rows={[{ name: 'Mug', price: 1 }]} />,
    );
    expect(screen.getByText('Mug')).toBeInTheDocument();
  });
});

describe('StatCard, PageHeader and LoadError', () => {
  it('shows a KPI with an optional icon', () => {
    renderWithProviders(<StatCard label="Products" value={28} icon={Package} />);
    expect(screen.getByText('Products')).toBeInTheDocument();
    expect(screen.getByText('28')).toBeInTheDocument();
  });

  it('shows the page title and its actions', () => {
    renderWithProviders(
      <PageHeader title="Coupons">
        <button type="button">Add</button>
      </PageHeader>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Coupons' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });

  it('shows an error with an optional retry button', async () => {
    const onRetry = vi.fn();
    const { user, rerender } = renderWithProviders(<LoadError message="Oops" onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalled();
    rerender(<LoadError message="Oops" />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});

// A parent that owns the image list, like ProductFormPage does
function Harness({ initial = [], savedIds = [], max, onUploadingChange }) {
  const [images, setImages] = useState(initial);
  return (
    <ImageUploader
      images={images}
      onChange={setImages}
      savedIds={savedIds}
      max={max}
      onUploadingChange={onUploadingChange}
    />
  );
}

const file = (name, type = 'image/png', size = 10) => new File(['x'.repeat(size)], name, { type });
const saved = { url: 'https://res.cloudinary.com/demo/image/upload/a.jpg', publicId: 'saved/a' };

describe('ImageUploader', () => {
  // applyAccept: false → user-event does not pre-filter by the input's `accept`, so our own
  // type check in the component is what gets tested
  const setupUser = () => userEvent.setup({ applyAccept: false });

  it('uploads each chosen file, reports "uploading" to the parent and marks the main image', async () => {
    const onUploadingChange = vi.fn();
    const user = setupUser();
    renderWithProviders(<Harness onUploadingChange={onUploadingChange} />);
    await user.upload(screen.getByLabelText('Upload images'), [file('a.png'), file('b.webp')]);
    expect(await screen.findByRole('img', { name: 'Product view 2' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Main product view' })).toBeInTheDocument();
    expect(screen.getByText('Main')).toBeInTheDocument();
    expect(onUploadingChange.mock.calls).toEqual([[true], [false]]);
    // Uses the smaller Cloudinary thumbnail
    expect(screen.getByRole('img', { name: 'Main product view' })).toHaveAttribute(
      'src',
      'https://res.cloudinary.com/demo/image/upload/w_200,h_200,c_fill,f_auto,q_auto/a.png',
    );
  });

  it('refuses wrong types and files over 2 MB without uploading them', async () => {
    const calls = spyRequests('post', '/uploads/image');
    const user = setupUser();
    renderWithProviders(<Harness />);
    await user.upload(screen.getByLabelText('Upload images'), [
      file('notes.pdf', 'application/pdf'),
      file('huge.png', 'image/png', 2 * 1024 * 1024 + 1),
    ]);
    expect(await screen.findByText('notes.pdf: only JPG, PNG, WEBP allowed')).toBeInTheDocument();
    expect(screen.getByText('huge.png: each image must be 2 MB or less')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('never goes over the maximum and hides the "Add image" tile when full', async () => {
    const user = setupUser();
    renderWithProviders(<Harness max={2} initial={[saved]} />);
    await user.upload(screen.getByLabelText('Upload images'), [file('b.png'), file('c.png')]);
    expect(await screen.findByRole('img', { name: 'Product view 2' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Product view 3' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add image/ })).not.toBeInTheDocument();
    await user.upload(screen.getByLabelText('Upload images'), file('d.png'));
    expect(await screen.findByText('You can add at most 2 images')).toBeInTheDocument();
  });

  it('shows the server message when an upload fails', async () => {
    server.use(http.post(url('/uploads/image'), () => fail(400, 'Please choose an image')));
    const user = setupUser();
    renderWithProviders(<Harness />);
    await user.upload(screen.getByLabelText('Upload images'), file('a.png'));
    expect(await screen.findByText('Please choose an image')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add image/ })).toBeEnabled();
  });

  it('deletes a NEW upload from Cloudinary when removed, but not a saved one', async () => {
    const deletes = spyRequests('delete', '/uploads/image');
    const user = setupUser();
    renderWithProviders(<Harness initial={[saved]} savedIds={['saved/a']} />);
    await user.upload(screen.getByLabelText('Upload images'), file('new.png'));
    await screen.findByRole('img', { name: 'Product view 2' });

    await user.click(screen.getByRole('button', { name: 'Remove image 2' }));
    await waitFor(() => expect(deletes).toHaveLength(1));
    expect(deletes[0].body).toEqual({ publicId: 'up/new.png' });

    await user.click(screen.getByRole('button', { name: 'Remove image 1' }));
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(deletes).toHaveLength(1); // the saved image is left for the server to clean up
  });

  it('accepts files dropped on the tile and opens the file picker on click', async () => {
    const user = setupUser();
    renderWithProviders(<Harness />);
    const tile = screen.getByRole('button', { name: /Add image/ });
    const input = screen.getByLabelText('Upload images');
    const pick = vi.spyOn(input, 'click');
    await user.click(tile);
    expect(pick).toHaveBeenCalled();

    fireEvent.dragOver(tile);
    expect(tile).toHaveClass('border-primary');
    fireEvent.dragLeave(tile);
    expect(tile).not.toHaveClass('bg-blue-50');
    fireEvent.drop(tile, { dataTransfer: { files: [file('dropped.png')] } });
    expect(await screen.findByRole('img', { name: 'Main product view' })).toHaveAttribute(
      'src',
      expect.stringContaining('dropped.png'),
    );
  });
});
