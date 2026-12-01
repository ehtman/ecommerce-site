# src/store/

Global state with Redux Toolkit. Concept: [05 – Redux Toolkit](../../docs/concepts/05-redux-toolkit-state.md).

| File                          | What it does                                                                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `index.js`                    | `setupStore(preloadedState)` builds a store with all slices; `persistToken(store)` keeps `localStorage.token` in sync; the default export is the app's one store |
| [`slices/`](slices/README.md) | One file per slice of state                                                                                                                                      |

State shape in branch 11: `{ auth: { user, token, status }, ui: { mobileMenuOpen } }`.
Branch 13 adds `category: { list, status }` and `ui.filterDrawerOpen`.
