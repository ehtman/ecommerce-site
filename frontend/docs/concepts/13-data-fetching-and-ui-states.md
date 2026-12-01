# 13 – Data fetching, loading/error/empty states and pagination UX

Every page that shows server data goes through the same four **UI states**. Designing all four (not just "success") is what makes an app feel solid.

## The four states

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Success: data with items
  Loading --> Empty: data, but zero items
  Loading --> Error: request failed
  Error --> Loading: "Try again"
  Success --> Loading: filters / page changed
  Empty --> Loading: "Clear filters"
```

| State   | What the user sees on `/shop`                           | Why                                             |
| ------- | ------------------------------------------------------- | ----------------------------------------------- |
| Loading | 6 grey **skeleton cards**, "Loading products…"          | Shows the layout; nothing jumps when data comes |
| Error   | "Could not load products" + the message + **Try again** | Say what happened and offer a way out           |
| Empty   | "No products found" + **Clear filters**                 | An empty grid looks broken; explain and help    |
| Success | The grid, "15 products", pagination                     | The happy path                                  |

The product page adds one more: **Not found** (404) → "Product not found" + "Back to shop". A 404 is not a crash; it is an expected answer and gets its own friendly screen, while other errors offer "Try again".

## Fetching in an effect, the safe way

```jsx
const [result, setResult] = useState({ key: null, products: [], error: '' });
const requestKey = `${query}#${attempt}`;
const loading = result.key !== requestKey; // derived, never stored

useEffect(() => {
  let ignore = false;
  const key = `${query}#${attempt}`;
  productApi
    .list(filters)
    .then((res) => !ignore && setResult({ key, products: res.data, error: '' }))
    .catch((err) => !ignore && setResult({ key, products: [], error: err.message }));
  return () => {
    ignore = true; // a newer request started (or the page closed): drop this answer
  };
}, [query, attempt]);
```

Three ideas in a few lines:

1. **Remember which request an answer belongs to (`key`).** "Loading" is simply "the last answer is not for the current request yet". There is no `setLoading(true)` inside the effect (React's lint rules discourage setting state synchronously in an effect), and an old answer can never be shown for new filters.
2. **Ignore late answers (race conditions).** Click page 2, then quickly page 3. If page 2's answer arrives last, `ignore` is already `true` for it, so page 3 stays on screen.
3. **Retry = change the key.** "Try again" bumps `attempt`, which changes the key, which re-runs the effect.

On the product page the details are rendered as `<ProductDetails key={product._id} />`. Changing a component's **key** tells React "this is a different thing": it throws the old one away with its state (selected image, quantity) and starts fresh.

## Where should fetched data live?

| Data                      | Where                    | Why                                                  |
| ------------------------- | ------------------------ | ---------------------------------------------------- |
| Categories                | Redux `category` slice   | Home, shop and sidebar need them; they rarely change |
| Product list, one product | `useState` in the page   | Only that page shows them; they change with the URL  |
| Brands                    | `useState` in `ShopPage` | Only the brand filter uses them                      |

`fetchCategories` has a **condition**: it runs only when `status === 'idle'`. Every page can dispatch it on mount and the API is still called once. (Libraries such as TanStack Query or RTK Query automate this caching; we write it by hand to see how it works.)

## Parallel requests

The home page needs featured products **and** new arrivals. `Promise.all([a, b])` sends both at once and waits for both, so there is one loading state instead of two, and the total wait is the slower request, not the sum.

## Skeletons vs spinners

A spinner says "something is happening". A **skeleton** says "_this_ is coming, and here is where". Use skeletons for content areas (grids, details) and spinners for actions (a button that is saving).

## Pagination UX

The server answers lists in pages: `meta = { page, limit, total, pages }`.

- **Show where you are**: the current page has `aria-current="page"` and a different colour.
- **Keep it short**: at most 5 numbers around the current page, plus ‹ and ›; disable ‹ on page 1 and › on the last page.
- **Hide it** when there is only one page.
- **Put the page in the URL** (`?page=2`) so Back and shared links work, and **reset to page 1** when a filter changes.
- **Scroll to the top of the results** after a page change, so the user sees the first new product.
- Show the **total** ("15 products") so people know how much there is.

Alternatives: "Load more" buttons and infinite scroll suit feeds; numbered pages suit shops, because people come back to "page 3".

## Accessibility of loading

- `aria-busy="true"` on the grid while loading.
- The result count has `aria-live="polite"`, so screen readers announce "15 products" after a filter change.
- Skeletons are `aria-hidden`: they are decoration.

## Check yourself

1. Which four (or five) states does `ProductDetailPage` have? Which one is not an error?
2. What goes wrong without the `ignore` flag when the user clicks pages quickly?
3. Why is `loading` computed instead of stored?
4. Why are categories in Redux but products in page state?
5. Why does a new filter remove `?page=` from the URL?
