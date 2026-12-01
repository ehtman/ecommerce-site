/**
 * src/pages/admin/InventoryPage.jsx – stock levels, lowest first, with an "Adjust" dialog.
 *
 * WHAT: Active products sorted by stock (lowest first) with a coloured stock badge.
 *       "Adjust" opens a dialog: add/subtract ("adjust") or set an exact amount ("set"),
 *       with a required reason, plus the product's recent stock history.
 * WHY A REASON? Stock numbers are money. The server stores every change (who, how much,
 *       why, when) in the product's stockHistory, so mistakes and theft can be traced.
 * WHERE: AdminLayout → THIS (/admin/inventory). The dashboard's "Low stock" card links here.
 */
import { useCallback, useState } from 'react';
import { Input as UIInput } from '@/components/ui/input';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { adminApi } from '../../api/adminApi';
import useDebounce from '../../hooks/useDebounce';
import useRequest from '../../hooks/useRequest';
import { STOCK_LEVELS } from '../../utils/constants';
import { formatDate, thumb } from '../../utils/format';
import { stockSchema } from '../../utils/validators';
import { DataTable, LoadError, PageHeader } from '../../components/admin/AdminParts';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import Input, { Select } from '../../components/common/Input';
import Pagination from '../../components/common/Pagination';

// Red at 5 or less, amber at 15 or less, otherwise green
const stockColor = (stock) =>
  stock <= STOCK_LEVELS.LOW ? 'red' : stock <= STOCK_LEVELS.WARNING ? 'amber' : 'green';

function StockAdjustModal({ product, onClose, onSaved }) {
  // The full product (with stockHistory) – the list rows don't include the history
  const request = useCallback(() => adminApi.product(product._id), [product._id]);
  const { data: full } = useRequest(request);
  // Newest change first (the server appends, so we reverse a COPY – never mutate data)
  const history = (full?.stockHistory || []).slice().reverse();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(stockSchema),
    defaultValues: { mode: 'adjust', value: '', reason: '' },
  });
  const mode = useWatch({ control, name: 'mode' }); // re-renders when the mode changes, so the label follows

  const onSubmit = async (values) => {
    try {
      const res = await adminApi.updateStock(product._id, values);
      toast.success(`Stock is now ${res.data.stock}`);
      onSaved();
    } catch (err) {
      // e.g. 400 "Stock cannot go below 0": the server's first field error is the clearest
      toast.error(err.errors?.[0]?.message || err.message);
    }
  };

  return (
    <Modal open onClose={onClose} title={`Stock: ${product.name}`}>
      <p className="mb-4 text-sm text-gray-600">
        Current stock: <span className="font-bold">{product.stock}</span>
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <Select label="Mode" error={errors.mode?.message} {...register('mode')}>
          <option value="adjust">Adjust (add or subtract, e.g. 20 or -3)</option>
          <option value="set">Set exact amount</option>
        </Select>
        <Input
          label={mode === 'set' ? 'New stock' : 'Change'}
          type="number"
          error={errors.value?.message}
          {...register('value')}
        />
        <Input
          label="Reason"
          placeholder="e.g. New shipment arrived"
          error={errors.reason?.message}
          {...register('reason')}
        />
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Save
          </Button>
        </div>
      </form>
      {history.length > 0 && (
        <div className="mt-6">
          <h4 className="mb-2 text-sm font-semibold">Recent changes</h4>
          <ul className="max-h-48 space-y-1 overflow-y-auto text-sm" aria-label="Stock history">
            {history.map((h, i) => (
              <li key={i} className="flex justify-between gap-2 border-b border-gray-100 py-1">
                <span className={h.change > 0 ? 'text-success' : 'text-danger'}>
                  {h.change > 0 ? `+${h.change}` : h.change}
                </span>
                <span className="flex-1 truncate text-gray-600">{h.reason}</span>
                <span className="text-xs text-gray-400">{formatDate(h.at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}

export default function InventoryPage() {
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [adjusting, setAdjusting] = useState(null); // the product whose dialog is open
  const search = useDebounce(searchInput, 400);

  // sort=stock → lowest first; status=active → hidden products don't need restocking
  const request = useCallback(
    () => adminApi.products({ sort: 'stock', page, search: search || undefined, status: 'active' }),
    [page, search],
  );
  const { data, meta, loading, error, reload } = useRequest(request);

  return (
    <div>
      <PageHeader title="Inventory" />
      <p className="mb-4 text-sm text-gray-500">
        Lowest stock first. Products with {STOCK_LEVELS.LOW} or fewer units are marked red.
      </p>
      <UIInput
        className="bg-white mb-4 sm:max-w-sm"
        type="search"
        placeholder="Search name or SKU…"
        value={searchInput}
        onChange={(e) => {
          setSearchInput(e.target.value);
          setPage(1); // new search → first page
        }}
        aria-label="Search products"
      />
      {error && <LoadError message={error} onRetry={reload} />}
      <DataTable
        caption="Inventory"
        loading={loading}
        rows={data || []}
        emptyText="No products"
        columns={[
          {
            key: 'product',
            label: 'Product',
            render: (p) => (
              <span className="flex items-center gap-2">
                <img
                  src={thumb(p.images?.[0]?.url, 80)}
                  alt=""
                  className="h-9 w-9 rounded object-cover"
                />
                {p.name}
              </span>
            ),
          },
          { key: 'sku', label: 'SKU' },
          { key: 'sold', label: 'Sold' },
          {
            key: 'stock',
            label: 'Stock',
            render: (p) => <Badge color={stockColor(p.stock)}>{p.stock}</Badge>,
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (p) => (
              <Button
                variant="secondary"
                className="min-h-9"
                onClick={() => setAdjusting(p)}
                aria-label={`Adjust stock of ${p.name}`}
              >
                Adjust
              </Button>
            ),
          },
        ]}
      />
      <Pagination page={meta.page} pages={meta.pages} onChange={setPage} />
      {adjusting && (
        <StockAdjustModal
          product={adjusting}
          onClose={() => setAdjusting(null)}
          onSaved={() => {
            setAdjusting(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
