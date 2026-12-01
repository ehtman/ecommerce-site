/**
 * src/pages/admin/ProductsPage.jsx – every product (active AND inactive) in a searchable table.
 *
 * WHAT: Search (name/SKU), category and status filters, pagination, "Add product", and per row
 *       Edit (→ ProductFormPage) and Delete (asks first).
 * WHY:  The catalogue is managed here. Deleting asks for confirmation because it can't be
 *       undone; the server DEACTIVATES products that appear in orders instead of deleting them.
 * STATE: filters live in one object. Changing any filter jumps back to page 1 (page 3 of the
 *       old results may not exist in the new ones). The search box is debounced.
 * WHERE: AdminLayout → THIS (/admin/products, lazy-loaded)
 */
import { useCallback, useEffect, useState } from 'react';
import { Button as UIButton } from '@/components/ui/button';
import { Input as UIInput } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminApi } from '../../api/adminApi';
import useDebounce from '../../hooks/useDebounce';
import useRequest from '../../hooks/useRequest';
import { STOCK_LEVELS } from '../../utils/constants';
import { categoryOptionLabel, formatPrice, thumb } from '../../utils/format';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import { ConfirmDialog } from '../../components/common/Modal';

export default function ProductsPage() {
  const [filters, setFilters] = useState({ search: '', category: '', status: '', page: 1 });
  const [categories, setCategories] = useState([]);
  const [deleting, setDeleting] = useState(null); // the product waiting for "Delete?" confirmation
  const [busy, setBusy] = useState(false);
  // Wait until the admin stops typing for 400 ms before searching
  const search = useDebounce(filters.search, 400);

  const request = useCallback(
    () =>
      adminApi.products({
        search: search || undefined, // undefined params are left out of the URL
        category: filters.category || undefined,
        status: filters.status || undefined,
        page: filters.page,
      }),
    [search, filters.category, filters.status, filters.page],
  );
  const { data, meta, loading, error, reload } = useRequest(request);

  // Categories for the filter dropdown (loaded once; a failure just leaves it empty)
  useEffect(() => {
    adminApi
      .categories()
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  // Any filter change goes back to page 1; only the pager itself changes the page
  const change = (name, value) =>
    setFilters((f) => ({ ...f, [name]: value, page: name === 'page' ? value : 1 }));

  const remove = async () => {
    setBusy(true);
    try {
      const res = await adminApi.deleteProduct(deleting._id);
      toast.success(res.message); // "Product deleted" or "…deactivated (it has orders)"
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Products">
        <Link
          to="/admin/products/new"
          className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          <Plus size={16} aria-hidden="true" /> Add product
        </Link>
      </PageHeader>

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <UIInput
          className="bg-white"
          type="search"
          placeholder="Search name or SKU…"
          value={filters.search}
          onChange={(e) => change('search', e.target.value)}
          aria-label="Search products"
        />
        <NativeSelect
          className="bg-white"
          value={filters.category}
          onChange={(e) => change('category', e.target.value)}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {categoryOptionLabel(c)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          className="bg-white"
          value={filters.status}
          onChange={(e) => change('status', e.target.value)}
          aria-label="Status"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </NativeSelect>
      </div>

      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Products"
        loading={loading}
        rows={data || []}
        emptyText="No products found"
        columns={[
          {
            key: 'image',
            label: 'Image',
            render: (p) => (
              <img
                src={thumb(p.images?.[0]?.url, 80)}
                alt=""
                className="h-10 w-10 rounded object-cover"
              />
            ),
          },
          {
            key: 'name',
            label: 'Name',
            render: (p) => (
              <span className="font-medium">
                {p.name}
                {p.isFeatured && (
                  <Badge color="amber" className="ml-2">
                    Featured
                  </Badge>
                )}
              </span>
            ),
          },
          { key: 'sku', label: 'SKU' },
          { key: 'category', label: 'Category', render: (p) => p.category?.name },
          { key: 'price', label: 'Price', render: (p) => formatPrice(p.price) },
          {
            key: 'stock',
            label: 'Stock',
            render: (p) => (
              <span className={p.stock <= STOCK_LEVELS.LOW ? 'font-semibold text-danger' : ''}>
                {p.stock}
              </span>
            ),
          },
          {
            key: 'isActive',
            label: 'Status',
            render: (p) => (
              <Badge color={p.isActive ? 'green' : 'gray'}>
                {p.isActive ? 'Active' : 'Inactive'}
              </Badge>
            ),
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (p) => (
              <div className="flex justify-end gap-1">
                {/* aria-label names the product, so "Edit" links are told apart by screen readers */}
                <Link
                  to={`/admin/products/${p._id}/edit`}
                  className="rounded-lg p-2 hover:bg-gray-100"
                  aria-label={`Edit ${p.name}`}
                >
                  <Pencil size={16} />
                </Link>
                <UIButton
                  type="button"
                  onClick={() => setDeleting(p)}
                  variant="ghost"
                  size="icon"
                  className="text-danger hover:bg-red-50 hover:text-danger"
                  aria-label={`Delete ${p.name}`}
                >
                  <Trash2 size={16} />
                </UIButton>
              </div>
            ),
          },
        ]}
      />
      <Pagination page={meta.page} pages={meta.pages} onChange={(p) => change('page', p)} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={remove}
        loading={busy}
        confirmText="Delete"
        title={`Delete “${deleting?.name}”?`}
        message="If this product appears in any order it will be deactivated instead, so order history stays correct."
      />
    </div>
  );
}
