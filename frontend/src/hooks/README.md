# src/hooks/

**Custom hooks**: plain functions whose name starts with `use` and that call React's own hooks
(`useState`, `useEffect`, …). They let several components share the same _stateful logic_
without copying it. Concept: [03 – Hooks](../../docs/concepts/03-hooks.md) and
[12 – URL as state and debouncing](../../docs/concepts/12-url-state-and-debouncing.md).

| File                   | What it does                                                                                                          | Used by                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `useDebounce.js`       | `useDebounce(value, delay)` → `value`, but only after it stopped changing for `delay` ms                              | `ShopPage` (search box), `FilterSidebar` (price inputs), admin list pages (17) |
| `useCustomerAction.js` | `requireCustomer()`: guest → `/login?redirect=<here>` (false), admin → toast (false), customer → true                 | ProductCard, ProductDetailPage (branch 14)                                     |
| `useRequest.js`        | Loads data from an API function; derived `loading`, `error`, `meta`, `reload()`; ignores outdated answers (race-safe) | every admin page (branch 17)                                                   |

Rules of hooks apply inside a custom hook too: call hooks at the top level, never inside `if` or loops.
