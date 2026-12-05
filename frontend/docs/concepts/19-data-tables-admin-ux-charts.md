# 19 – Data tables, admin UX and charts

The admin panel is a "back office": lists of records, filters, forms and a few charts. This page explains the patterns behind it.

## 1. Tables described as data

Every admin list uses one component, `DataTable` (`components/admin/AdminParts.jsx`). A page does not write `<tr>`/`<td>`; it passes **column definitions**:

```jsx
<DataTable
  caption="Coupons" // names the table for screen readers
  loading={loading} // → 5 skeleton rows
  rows={data || []}
  emptyText="No coupons yet" // → one wide cell
  columns={[
    { key: 'code', label: 'Code' }, // shows row.code
    { key: 'value', label: 'Discount', render: discountText }, // custom content
    { key: 'actions', label: 'Actions', render: (c) => <EditDeleteButtons coupon={c} /> },
  ]}
/>
```

Why: the **what** (columns) changes per page, the **how** (loading, empty, scrolling on phones, accessible headers) is written once.

| UI state | What DataTable shows                         | Why                                                 |
| -------- | -------------------------------------------- | --------------------------------------------------- |
| loading  | 5 grey skeleton rows, `aria-busy="true"`     | The table keeps its size; the page doesn't jump     |
| empty    | one cell spanning all columns with a message | An empty table looks broken; say why it is empty    |
| data     | one row per item, `rowKey` (`_id`) as key    | Stable keys let React update rows instead of redraw |
| phone    | horizontal scroll (`overflow-x-auto`)        | Columns stay readable instead of being squashed     |

## 2. Loading data: `useRequest`

All admin pages load with the same hook (`hooks/useRequest.js`):

```jsx
const [filters, setFilters] = useState({ status: '', page: 1 });
const request = useCallback(() => adminApi.orders(filters), [filters]); // new filters → new function
const { data, meta, loading, error, reload } = useRequest(request);
```

- **Re-load on change**: `useCallback` returns a new function only when a filter changes; the hook's effect then runs again.
- **Derived loading**: the hook remembers _which_ request produced its data. If that is not the current request, `loading` is `true`. No `setLoading(true)` inside an effect.
- **Race conditions**: typing "mu" then "mug" sends two requests. If the "mu" answer arrives last, it must not overwrite "mug". The effect's clean-up marks the old request as ignored.
- **reload()**: after a delete or an update, run the same request again.

```mermaid
sequenceDiagram
  participant U as Admin
  participant P as Page
  participant H as useRequest
  participant A as API
  U->>P: types "mug" (debounced 400 ms)
  P->>H: new request function
  H->>A: GET /admin/products?search=mug
  Note over H: loading = true (result belongs to the old request)
  A-->>H: { data, meta }
  H-->>P: data, meta, loading = false
  P-->>U: table + pagination
```

## 3. Filters, search and pagination

| Pattern                     | Where               | Rule                                                                   |
| --------------------------- | ------------------- | ---------------------------------------------------------------------- |
| **Debounced search**        | Products, Orders…   | Wait until typing stops (`useDebounce`, 400 ms): one request, not five |
| **Back to page 1**          | every filter change | Page 3 of the old results may not exist in the new ones                |
| **Leave empty filters out** | Orders              | `?status=` means "status is empty" to some APIs; send nothing instead  |
| **Server-side pagination**  | lists with `meta`   | The server sends `{ page, pages, total }`; we never load all rows      |
| **Status tabs**             | Orders              | The daily job is a queue ("pending"); `aria-pressed` marks the tab     |

## 4. Admin UX rules used in this branch

- **Confirm destructive actions.** Delete, deactivate and cancel open a `ConfirmDialog` that says exactly what will happen ("They will be logged out…"). "Back" is the safe default.
- **Explain the server's rules in the UI.** "Categories that still have products cannot be deleted", "used coupons are deactivated instead". The server enforces them; the UI prevents surprises.
- **Only offer valid choices.** An order's next status comes from a **state machine** (`ORDER_TRANSITIONS`). The dropdown lists only the allowed next states, so `delivered → pending` can't even be chosen.
- **Reasons and history.** Stock changes need a reason; the server logs them in `stockHistory`, shown in the dialog.
- **Name every icon button.** A bin icon is "Delete Ceramic Mug" for screen readers (`aria-label`), so ten "Delete" buttons can be told apart.
- **Errors you can act on.** `LoadError` shows the message and a "Try again" button; server field errors go under the right input (`applyServerErrors`).

```mermaid
stateDiagram-v2
  [*] --> pending
  pending --> confirmed
  pending --> cancelled
  confirmed --> processing
  confirmed --> cancelled
  processing --> shipped: needs tracking number
  processing --> cancelled
  shipped --> delivered
  delivered --> [*]
  cancelled --> [*]
```

## 5. Charts with recharts

[recharts](https://recharts.org) builds SVG charts from React components and plain arrays:

```jsx
<ResponsiveContainer width="100%" height={280} initialDimension={{ width: 600, height: 280 }}>
  <LineChart data={[{ date: '2026-11-15', revenue: 12000 }, …]}>
    <CartesianGrid strokeDasharray="3 3" />
    <XAxis dataKey="date" />   {/* dataKey = which field of each object */}
    <YAxis tickFormatter={(v) => v.toLocaleString('en-PK')} />
    <Tooltip formatter={(v) => formatPrice(v)} />
    <Line dataKey="revenue" stroke="#2563eb" dot={false} />
  </LineChart>
</ResponsiveContainer>
```

| Chart       | Used for                     | Why this type                                     |
| ----------- | ---------------------------- | ------------------------------------------------- |
| Line        | revenue over time            | shows a trend between points in time              |
| Donut (Pie) | orders by status             | parts of one whole, few categories, fixed colours |
| Bar         | revenue per period (reports) | compares separate buckets (days, weeks, months)   |

Tips used here:

- **The server aggregates, the browser draws.** `GET /admin/dashboard/stats` returns ready-made series (MongoDB aggregation). The client never downloads every order.
- **Fixed colour per meaning.** `cancelled` is always red, `delivered` always green.
- **Empty data gets words, not an empty frame**: "No delivered orders in this period yet."
- **Accessibility**: each chart sits in a `<figure aria-label="Revenue chart">`, and the same numbers are also in the tables below it.
- **Size**: `ResponsiveContainer` measures its parent; `initialDimension` gives it a size before that measurement (and in tests, where nothing is measured).

## 6. CSV export in the browser

The report table is already on screen, so the CSV is built **in the browser** (`downloadCsv` in `utils/format.js`): quote every cell, double inner quotes, put it in a `Blob`, create a temporary `blob:` URL, click a hidden `<a download>` and free the URL again. No extra endpoint is needed.

## 7. File uploads (multipart)

`ImageUploader` checks type and size in the browser, then sends each file with `FormData` (`multipart/form-data`) to `POST /uploads/image`, which returns `{ url, publicId }`. The product form only stores those small objects. Uploads that are removed before saving are deleted again, so Cloudinary has no orphan files.
