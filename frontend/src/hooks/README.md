# src/hooks/

**Custom hooks**: plain functions whose name starts with `use` and that call React's own hooks
(`useState`, `useEffect`, …). They let several components share the same _stateful logic_
without copying it. Concept: [03 – Hooks](../../docs/concepts/03-hooks.md) and
[12 – URL as state and debouncing](../../docs/concepts/12-url-state-and-debouncing.md).

| File             | What it does                                                                             | Used by                                                 |
| ---------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| `useDebounce.js` | `useDebounce(value, delay)` → `value`, but only after it stopped changing for `delay` ms | `ShopPage` (search box), `FilterSidebar` (price inputs) |

Rules of hooks apply inside a custom hook too: call hooks at the top level, never inside `if` or loops.
