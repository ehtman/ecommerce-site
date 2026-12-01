/**
 * src/pages/admin/ProductFormPage.jsx – create (/admin/products/new) or edit
 * (/admin/products/:id/edit) a product.
 *
 * WHAT: One form in five sections: basic info, pricing, inventory, images (ImageUploader) and
 *       specifications (a dynamic list of name/value rows), plus Active/Featured switches.
 * WHY ONE PAGE FOR BOTH? Create and edit need the same fields and rules. `useParams()` tells
 *       us which one: an :id in the URL means "edit".
 * HOW:  The page first LOADS what the form needs (categories, and the product when editing).
 *       Only then does it render <ProductForm>, so the form's starting values come straight
 *       from props. No "reset the form when data arrives" effect is needed.
 * NEW IDEA – useFieldArray: React Hook Form's helper for a list of repeated inputs. It gives
 *       us `fields` (one per row, each with a stable `id` for React's key), `append` and `remove`.
 * STOCK: when editing, stock is read-only here. It is changed on the Inventory page, which
 *       records WHO changed it and WHY (stock history).
 * WHERE: ProductsPage ("Add product" / pencil) → THIS → back to ProductsPage after saving
 */
import { useCallback, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import useRequest from '../../hooks/useRequest';
import { productSchema } from '../../utils/validators';
import { applyServerErrors, categoryOptionLabel } from '../../utils/format';
import { LoadError, PageHeader } from '../../components/admin/AdminParts';
import Input, { Checkbox, Select, Textarea } from '../../components/common/Input';
import Button from '../../components/common/Button';
import ImageUploader from '../../components/common/ImageUploader';
import { FullPageSpinner } from '../../components/common/Spinner';

const EMPTY = {
  name: '',
  description: '',
  brand: '',
  sku: '',
  price: '',
  compareAtPrice: '',
  category: '',
  stock: 0,
  isFeatured: false,
  isActive: true,
  specifications: [],
};

// Turns a product from the API into form values (null → '' because inputs can't show null)
const toFormValues = (p) => ({
  name: p.name,
  description: p.description,
  brand: p.brand || '',
  sku: p.sku,
  price: p.price,
  compareAtPrice: p.compareAtPrice ?? '',
  category: p.category?._id || p.category || '', // the API may send an id or a populated object
  stock: p.stock,
  isFeatured: p.isFeatured,
  isActive: p.isActive,
  specifications: (p.specifications || []).map(({ key, value }) => ({ key, value })),
});

// A white box with a title and a two-column grid (one column on phones)
function Section({ title, children }) {
  return (
    <Card asChild className="gap-0 p-5">
      <section>
        <h2 className="mb-4 text-lg">{title}</h2>
        <div className="grid gap-4 sm:grid-cols-2">{children}</div>
      </section>
    </Card>
  );
}

function ProductForm({ product, categories }) {
  const isEdit = Boolean(product);
  const navigate = useNavigate();
  // Images live OUTSIDE React Hook Form: the uploader manages them as { url, publicId } objects
  const [images, setImages] = useState(() =>
    (product?.images || []).map(({ url, publicId }) => ({ url, publicId })),
  );
  // Remember which images were already saved, so removing one doesn't delete it on Cloudinary yet
  const [savedIds] = useState(() => (product?.images || []).map((img) => img.publicId));
  const [uploading, setUploading] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(productSchema),
    defaultValues: product ? toFormValues(product) : EMPTY,
  });
  const specs = useFieldArray({ control, name: 'specifications' });

  const onSubmit = async (values) => {
    // The server requires at least one image; say so before sending anything
    if (images.length === 0) {
      toast.error('Add at least one image');
      return;
    }
    const body = {
      ...values,
      images,
      // '' (empty box) means "no compare-at price" → null tells the server to clear it
      compareAtPrice: values.compareAtPrice === '' ? null : values.compareAtPrice,
    };
    if (isEdit) delete body.stock; // stock changes only through the Inventory page
    try {
      const res = isEdit
        ? await adminApi.updateProduct(product._id, body)
        : await adminApi.createProduct(body);
      toast.success(res.message);
      navigate('/admin/products');
    } catch (err) {
      applyServerErrors(err, setError); // e.g. "SKU already exists" under the SKU field
      toast.error(err.message);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mx-auto max-w-4xl space-y-6">
      <PageHeader title={isEdit ? 'Edit product' : 'Add product'}>
        <Link
          to="/admin/products"
          className="inline-flex min-h-11 items-center rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold"
        >
          Cancel
        </Link>
        {/* Saving while an image is still uploading would lose that image */}
        <Button type="submit" loading={isSubmitting} disabled={uploading}>
          {uploading ? 'Uploading images…' : 'Save product'}
        </Button>
      </PageHeader>

      <Section title="Basic info">
        <div className="sm:col-span-2">
          <Input label="Product name" error={errors.name?.message} {...register('name')} />
        </div>
        <div className="sm:col-span-2">
          <Textarea
            label="Description"
            rows={5}
            error={errors.description?.message}
            {...register('description')}
          />
        </div>
        <Input label="Brand" error={errors.brand?.message} {...register('brand')} />
        <Select label="Category" error={errors.category?.message} {...register('category')}>
          <option value="">Choose a category</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {categoryOptionLabel(c)}
            </option>
          ))}
        </Select>
      </Section>

      <Section title="Pricing">
        <Input
          label="Price (Rs)"
          type="number"
          min="1"
          error={errors.price?.message}
          {...register('price')}
        />
        <Input
          label="Compare-at price (Rs, optional)"
          type="number"
          min="1"
          hint="Shown crossed out. Must be higher than the price."
          error={errors.compareAtPrice?.message}
          {...register('compareAtPrice')}
        />
      </Section>

      <Section title="Inventory">
        <Input
          label="SKU"
          placeholder="HC-MUG-350"
          error={errors.sku?.message}
          {...register('sku')}
        />
        <Input
          label="Stock"
          type="number"
          min="0"
          readOnly={isEdit}
          error={errors.stock?.message}
          hint={isEdit ? 'Change stock on the Inventory page (keeps a history).' : undefined}
          {...register('stock')}
        />
      </Section>

      <Card asChild className="gap-0 p-5">
        <section>
          <h2 className="mb-4 text-lg">Images</h2>
          <ImageUploader
            images={images}
            onChange={setImages}
            savedIds={savedIds}
            onUploadingChange={setUploading}
          />
        </section>
      </Card>

      <Card asChild className="gap-0 p-5">
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg">Specifications</h2>
            <Button
              variant="secondary"
              onClick={() => specs.append({ key: '', value: '' })}
              disabled={specs.fields.length >= 20}
            >
              <Plus size={16} aria-hidden="true" /> Add row
            </Button>
          </div>
          {specs.fields.length === 0 && (
            <p className="text-sm text-gray-500">No specifications yet (e.g. Material: Ceramic).</p>
          )}
          <div className="space-y-3">
            {/* field.id (not the index) as key: rows keep their input when one above is removed */}
            {specs.fields.map((field, i) => (
              <div key={field.id} className="grid grid-cols-[1fr_2fr_auto] items-start gap-2">
                <Input
                  id={`spec-key-${i}`}
                  placeholder="Name"
                  aria-label={`Specification ${i + 1} name`}
                  error={errors.specifications?.[i]?.key?.message}
                  {...register(`specifications.${i}.key`)}
                />
                <Input
                  id={`spec-value-${i}`}
                  placeholder="Value"
                  aria-label={`Specification ${i + 1} value`}
                  error={errors.specifications?.[i]?.value?.message}
                  {...register(`specifications.${i}.value`)}
                />
                <UIButton
                  type="button"
                  onClick={() => specs.remove(i)}
                  variant="ghost"
                  size="icon"
                  className="text-danger hover:bg-red-50 hover:text-danger"
                  aria-label={`Remove specification ${i + 1}`}
                >
                  <Trash2 size={16} />
                </UIButton>
              </div>
            ))}
          </div>
        </section>
      </Card>

      <Card asChild className="gap-0 flex-row flex-wrap gap-6 p-5">
        <section>
          <Checkbox label="Active (visible in the store)" {...register('isActive')} />
          <Checkbox label="Featured on the home page" {...register('isFeatured')} />
        </section>
      </Card>
    </form>
  );
}

export default function ProductFormPage() {
  const { id } = useParams(); // undefined on /admin/products/new
  // Load the categories and (when editing) the product together with Promise.all
  const request = useCallback(
    () =>
      Promise.all([adminApi.categories(), id ? adminApi.product(id) : null]).then(
        ([cats, prod]) => ({ data: { categories: cats.data, product: prod?.data || null } }),
      ),
    [id],
  );
  const { data, loading, error, reload } = useRequest(request);

  if (error) return <LoadError message={error} onRetry={reload} />;
  if (loading || !data) return <FullPageSpinner />;
  // key: opening another product remounts the form with that product's values
  return <ProductForm key={id || 'new'} product={data.product} categories={data.categories} />;
}
