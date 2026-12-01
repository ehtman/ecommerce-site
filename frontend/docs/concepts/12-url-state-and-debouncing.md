# 12 – The URL as state, and debouncing

Two ideas make the shop page (`/shop`) feel like a real store: **filters live in the URL**, and **typing waits for a pause** before it searches.

## Part 1 – The URL is state

### The problem

A shop page has a lot of "state": the search words, the category, a price range, the minimum rating, the sort order, the page number. You could keep them in `useState` or Redux. But then:

- reloading the page loses every filter,
- you can't bookmark "men's shoes under Rs 5,000, cheapest first" or send it to a friend,
- the browser's **Back** button leaves the shop instead of undoing the last filter.

### The idea

Keep the filters in the **query string**, the part of the URL after `?`:

```text
/shop?category=men&maxPrice=5000&sort=price_asc&page=2
```

The URL becomes the **single source of truth**. Changing a filter only changes the URL; the page reads the URL and loads products for it. Reload, bookmarks, shared links and Back/Forward then work for free.

```mermaid
flowchart LR
  U[User clicks a filter] --> SP["setParam('rating', '4')"]
  SP --> URL["URL: /shop?rating=4"]
  URL --> R[ShopPage re-renders]
  R --> E["useEffect([query]) → GET /api/products?rating=4"]
  E --> G[Grid shows the new products]
  B[Back button / shared link / reload] --> URL
```

### How it looks in code

React Router's `useSearchParams()` works like `useState`, but for the query string:

```jsx
const [params, setParams] = useSearchParams();
params.get('sort'); // 'price_asc' or null
```

`ShopPage` wraps it in one helper so every filter changes the URL the same way:

```jsx
const setParam = (name, value) => {
  const next = new URLSearchParams(params); // a copy – never change the current one
  if (value) next.set(name, value);
  else next.delete(name); // empty value → remove it (no "?rating=")
  if (name !== 'page') next.delete('page'); // a new filter starts again on page 1
  setParams(next);
};
```

And it loads whenever the query string **text** changes:

```jsx
const query = params.toString(); // "rating=4&sort=newest"
useEffect(() => {
  /* GET /products with Object.fromEntries(new URLSearchParams(query)) */
}, [query]);
```

Why the text and not `params`? `params` is a new object on every render. Text is compared **by value**, so the effect only runs again when a filter really changed.

### Rules of thumb

| Put it in the URL                                      | Keep it in component state / Redux              |
| ------------------------------------------------------ | ----------------------------------------------- |
| Anything a user would bookmark or share: filters, page | Temporary UI: is the drawer open, hover, focus  |
| Anything Back should undo                              | Data loaded from the server (the products)      |
| Small, plain values (`men`, `4`, `price_asc`)          | Secrets and personal data (URLs end up in logs) |

**Never trust the URL.** Anyone can type `?page=-5&sort=hack`. Our server only reads the names it knows and falls back to defaults (a **whitelist**, see the backend's `product.query.js`), and the client only shows what the server answers.

## Part 2 – Debouncing

### The problem

Typing `shoes` fires five changes: `s`, `sh`, `sho`, `shoe`, `shoes`. Searching on every key press would send five requests, make the grid flicker, and could even show the results for `sho` last if that answer arrives late.

### The idea

**Debounce** = "wait until the value stopped changing for a moment, then act once". Like a lift door that waits until people stop walking in before it closes.

```mermaid
sequenceDiagram
  actor U as User
  participant B as Search box (draft)
  participant D as useDebounce (400 ms)
  participant URL as URL ?keyword=
  U->>B: s
  B->>D: start timer
  U->>B: sh (timer restarts)
  U->>B: sho (timer restarts)
  U->>B: shoes (timer restarts)
  Note over D: 400 ms of quiet
  D->>URL: keyword=shoes (ONE change → ONE request)
```

### `useDebounce` – our first custom hook

```jsx
export default function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id); // a new value cancels the old timer
  }, [value, delay]);
  return debounced;
}
```

The trick is the **clean-up**: each new `value` cancels the previous timer, so only the last one survives.

### `useDebouncedParam` – a debounced box that lives in the URL

The search box and the two price boxes need _two_ values:

- **draft**: what is in the box right now (changes on every key press, so typing feels instant)
- **URL value**: the filter that is really applied

`useDebouncedParam(urlValue, commit)` returns `[draft, setDraft]`. After a pause it calls `commit(draft)`, which writes the URL. When the URL changes **from outside** (Clear filters, Back), it copies the new URL value into the box during render (React's "adjust state when a prop changes" pattern), and it never writes an old value back.

### Debounce or throttle?

| Technique    | Runs…                               | Good for                   |
| ------------ | ----------------------------------- | -------------------------- |
| **Debounce** | once, after the activity _stops_    | search boxes, price inputs |
| **Throttle** | at most once every N ms _during_ it | scroll and resize handlers |

### Testing it

Waiting 400 real milliseconds in tests is slow and flaky. **Fake timers** (`vi.useFakeTimers()`) replace `setTimeout` with a clock that only moves when the test says so: `vi.advanceTimersByTime(399)` → nothing yet; one more millisecond → the new value. See `tests/unit/useDebounce.test.jsx`. Page tests use real timers and `waitFor`, which retries for up to a second.

## Check yourself

1. Name three things that "just work" because the filters are in the URL.
2. Why does changing the sort order remove `?page=`?
3. Why does the effect depend on `params.toString()` and not on `params`?
4. Type `abc` quickly: how many timers are started, and how many survive?
5. After "Clear filters", why must the price box NOT write its old value back to the URL?
