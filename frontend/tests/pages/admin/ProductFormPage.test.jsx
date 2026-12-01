/**
 * Page tests for the product form: create (/admin/products/new) and edit
 * (/admin/products/:id/edit), including validation, image upload and server errors.
 */
import { screen, waitFor } from '@testing-library/react';
import { http } from 'msw';
import { currentPath } from '../../helpers/renderWithProviders';
import { renderAdmin, spyRequests } from '../../helpers/admin';
import { server } from '../../msw/server';
import { fail, url } from '../../msw/handlers';
import { readMultipart } from '../../msw/handlers/admin';

const png = (name = 'mug.png') => new File(['fake-image-bytes'], name, { type: 'image/png' });

async function fillValidProduct(user) {
  await user.type(await screen.findByLabelText('Product name'), 'Travel Mug');
  await user.type(screen.getByLabelText('Description'), 'Keeps drinks hot for six hours.');
  await user.type(screen.getByLabelText('Brand'), 'HomeCraft');
  await user.selectOptions(screen.getByLabelText('Category'), '— Mugs');
  await user.type(screen.getByLabelText('Price (Rs)'), '1500');
  await user.type(screen.getByLabelText('SKU'), 'hc-tm-1');
  await user.clear(screen.getByLabelText('Stock'));
  await user.type(screen.getByLabelText('Stock'), '20');
}

describe('ProductFormPage – create', () => {
  it('shows every validation error and sends nothing', async () => {
    const calls = spyRequests('post', '/products');
    const { user } = renderAdmin('/admin/products/new');
    await user.click(await screen.findByRole('button', { name: 'Save product' }));
    expect(await screen.findByText('Name must be 3–120 characters')).toBeInTheDocument();
    expect(screen.getByText('Description must be 20–5000 characters')).toBeInTheDocument();
    // ("Choose a category" is also the empty <option>, so check the select's description)
    expect(screen.getByLabelText('Category')).toHaveAccessibleDescription('Choose a category');
    expect(screen.getByText('Price must be at least 1')).toBeInTheDocument();
    expect(
      screen.getByText('SKU may contain A–Z, 0–9 and dashes (3–30 chars)'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Product name')).toHaveAttribute('aria-invalid', 'true');
    expect(calls).toHaveLength(0);
  });

  it('requires the compare-at price to be higher than the price', async () => {
    const { user } = renderAdmin('/admin/products/new');
    await fillValidProduct(user);
    await user.type(screen.getByLabelText('Compare-at price (Rs, optional)'), '1000');
    await user.click(screen.getByRole('button', { name: 'Save product' }));
    expect(
      await screen.findByText('Compare-at price must be greater than price'),
    ).toBeInTheDocument();
  });

  it('validates specification rows and can remove them', async () => {
    const { user } = renderAdmin('/admin/products/new');
    await user.click(await screen.findByRole('button', { name: 'Add row' }));
    await user.click(screen.getByRole('button', { name: 'Add row' }));
    expect(screen.getByLabelText('Specification 2 name')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove specification 2' }));
    expect(screen.queryByLabelText('Specification 2 name')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save product' }));
    expect(await screen.findAllByText('Required')).toHaveLength(2); // empty name + value
  });

  it('needs at least one image before sending', async () => {
    const calls = spyRequests('post', '/products');
    const { user } = renderAdmin('/admin/products/new');
    await fillValidProduct(user);
    await user.click(screen.getByRole('button', { name: 'Save product' }));
    expect(await screen.findByText('Add at least one image')).toBeInTheDocument();
    expect(calls).toHaveLength(0);
  });

  it('uploads an image (multipart), then creates the product and returns to the list', async () => {
    const uploads = [];
    server.use(
      http.post(url('/uploads/image'), async ({ request }) => {
        // Look at the multipart body the browser sent, then fall through to the default handler
        uploads.push({
          folder: new URL(request.url).searchParams.get('folder'),
          contentType: request.headers.get('content-type'),
          ...readMultipart(await request.clone().text()),
        });
      }),
    );
    const creates = spyRequests('post', '/products');
    const { user } = renderAdmin('/admin/products/new');
    await fillValidProduct(user);
    await user.click(screen.getByRole('button', { name: 'Add row' }));
    await user.type(screen.getByLabelText('Specification 1 name'), 'Capacity');
    await user.type(screen.getByLabelText('Specification 1 value'), '450 ml');

    await user.upload(screen.getByLabelText('Upload images'), png('travel.png'));
    expect(await screen.findByRole('img', { name: 'Main product view' })).toBeInTheDocument();
    expect(uploads).toHaveLength(1);
    expect(uploads[0].folder).toBe('products');
    expect(uploads[0].contentType).toMatch(/^multipart\/form-data/);
    expect(uploads[0]).toMatchObject({ field: 'image', filename: 'travel.png', type: 'image/png' });

    await user.click(screen.getByRole('button', { name: 'Save product' }));
    expect(await screen.findByText('Product created')).toBeInTheDocument();
    await waitFor(() => expect(currentPath()).toBe('/admin/products'));
    expect(creates[0].body).toEqual({
      name: 'Travel Mug',
      description: 'Keeps drinks hot for six hours.',
      brand: 'HomeCraft',
      sku: 'HC-TM-1', // upper-cased by the schema
      price: 1500,
      compareAtPrice: null, // empty box → "no compare-at price"
      category: 'cat2',
      stock: 20,
      isFeatured: false,
      isActive: true,
      specifications: [{ key: 'Capacity', value: '450 ml' }],
      images: [
        {
          url: 'https://res.cloudinary.com/demo/image/upload/travel.png',
          publicId: 'up/travel.png',
        },
      ],
    });
  });

  it('shows server field errors under the right input', async () => {
    server.use(
      http.post(url('/products'), () =>
        fail(409, 'SKU already exists', [{ field: 'sku', message: 'This SKU is taken' }]),
      ),
    );
    const { user } = renderAdmin('/admin/products/new');
    await fillValidProduct(user);
    await user.upload(screen.getByLabelText('Upload images'), png());
    await screen.findByRole('img', { name: 'Main product view' });
    await user.click(screen.getByRole('button', { name: 'Save product' }));
    expect(await screen.findByText('This SKU is taken')).toBeInTheDocument();
    expect(screen.getByText('SKU already exists')).toBeInTheDocument(); // the toast
    expect(screen.getByLabelText('SKU')).toHaveAttribute('aria-invalid', 'true');
    expect(currentPath()).toBe('/admin/products/new');
  });
});

describe('ProductFormPage – edit', () => {
  it('fills the form from the product; stock is read-only here', async () => {
    renderAdmin('/admin/products/prod1/edit');
    expect(await screen.findByLabelText('Product name')).toHaveValue('Ceramic Mug');
    expect(screen.getByLabelText('Category')).toHaveValue('cat2');
    expect(screen.getByLabelText('Compare-at price (Rs, optional)')).toHaveValue(1500);
    expect(screen.getByLabelText('Stock')).toHaveAttribute('readonly');
    expect(screen.getByText('Change stock on the Inventory page (keeps a history).')).toBeVisible();
    expect(screen.getByLabelText('Specification 1 value')).toHaveValue('Ceramic');
    expect(screen.getByRole('img', { name: 'Main product view' })).toBeInTheDocument();
  });

  it('saves with PUT (without stock) and keeps a removed SAVED image on Cloudinary', async () => {
    const deletes = spyRequests('delete', '/uploads/image');
    const updates = spyRequests('put', '/products/:id');
    const { user } = renderAdmin('/admin/products/prod1/edit');
    await user.click(await screen.findByRole('button', { name: 'Remove image 1' }));
    await user.upload(screen.getByLabelText('Upload images'), png('new.png'));
    await screen.findByRole('img', { name: 'Main product view' });
    await user.clear(screen.getByLabelText('Product name'));
    await user.type(screen.getByLabelText('Product name'), 'Ceramic Mug XL');
    await user.click(screen.getByRole('button', { name: 'Save product' }));

    expect(await screen.findByText('Product updated')).toBeInTheDocument();
    expect(updates[0].params.id).toBe('prod1');
    expect(updates[0].body.name).toBe('Ceramic Mug XL');
    expect(updates[0].body).not.toHaveProperty('stock');
    expect(updates[0].body.compareAtPrice).toBe(1500);
    expect(updates[0].body.images).toEqual([
      { url: 'https://res.cloudinary.com/demo/image/upload/new.png', publicId: 'up/new.png' },
    ]);
    expect(deletes).toHaveLength(0); // the server cleans up saved images itself
  });

  it('shows an error when the product cannot be loaded', async () => {
    server.use(http.get(url('/admin/products/:id'), () => fail(404, 'Product not found')));
    renderAdmin('/admin/products/nope/edit');
    expect(await screen.findByRole('alert')).toHaveTextContent('Product not found');
  });
});
