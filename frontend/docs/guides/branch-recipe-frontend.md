# The branch recipe for UI branches

Every client branch is built the same way, mirroring the backend's [branch recipe](../../../shopease-learning/docs/guides/branch-recipe.md). Once you know the recipe, you can read any branch quickly, and later build your own modules the same way.

> **Stacked branches.** Each branch starts from the previous one, so it contains everything
> before it plus ONE new module. `git diff <previous>..<this>` shows exactly what it added.

## 0. Start the branch

```bash
git checkout main                    # or the latest step, e.g. 12-account
git checkout -b 13-catalog
```

## 1. Think before coding (write the mind map first)

Create `docs/mind-maps/NN-<module>.md` following [00-how-to-think-frontend](../mind-maps/00-how-to-think-frontend.md):
journeys → API contract → screens & routes → state → components → forms → UI states → a11y → tests.

Read the backend module guide and try the endpoints in Swagger (`/api/docs`) **before** writing UI.

## 2. Build in layers (one commit per layer is ideal)

| Order | File(s)                                                | Rule of thumb                                                |
| ----- | ------------------------------------------------------ | ------------------------------------------------------------ |
| 1     | `src/utils/constants.js`                               | New enums/limits (mirror the server's constants)             |
| 2     | `src/utils/validators.js`                              | A Zod schema per form, same limits + messages as the server  |
| 3     | `src/api/<module>Api.js`                               | One function per endpoint. No UI, no state                   |
| 4     | `src/store/slices/<module>Slice.js` + `store/index.js` | Only if many components share the data. Otherwise page state |
| 5     | `src/components/<area>/*.jsx`                          | Reusable pieces (used by 2+ pages). Reuse `common/` first    |
| 6     | `src/pages/<area>/*Page.jsx`                           | Screens: fetch → loading/empty/error/success → forms         |
| 7     | `src/routes/AppRoutes.jsx`                             | Add routes behind the right guard; lazy-load admin pages     |
| 8     | `src/layouts/*`, `Navbar`                              | New tabs/links (data-driven lists: one line per entry)       |

## 3. Comment like a teacher

- Every file starts with a header block: **what** it is, **why** it exists, **where** it sits in the flow, and **who uses it**.
- Comment each meaningful line with the _why_ (not just the _what_).
- The first time a new React/Redux/routing idea appears (debounce, optimistic update, URL state…), explain it in one or two plain sentences and link the concept doc.

## 4. Test like a professional

- **MSW handlers** (`tests/msw/handlers.js`): add the module's endpoints with realistic data in `tests/msw/fixtures.js`. Use the `ok()` / `fail()` helpers (they add CORS headers).
- **Unit tests** (`tests/unit/`): schemas, slices (reducers + thunks), helpers.
- **Component tests** (`tests/components/`): new shared components.
- **Page tests** (`tests/pages/<Page>.test.jsx`), for EVERY page:
  - renders (headings, fields, links)
  - client validation errors and **no request sent**
  - success → toast / redirect / store updated
  - API error (400, 401, 403, 404, 409, 429) → message shown
  - server field errors under the right input
  - loading and empty states
- **Guards** (`tests/routes/`): new protected routes × each visitor type.
- **Regression rule:** never weaken or delete an earlier branch's tests. All must stay green.
- Coverage gate stays at ≥ 85% lines (`npm run test:coverage`).

## 5. Try it for real

- Run against `_refserver` ([setup guide](setup-local.md)) with DevTools open (Network + Console).
- Check the keyboard: Tab through the page, Enter submits, Escape closes dialogs.
- Check a phone width (DevTools device toolbar, 375px).

## 6. Document

| File                            | Content                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------- |
| `docs/modules/NN-<module>.md`   | Pages, routes table, state shape, sequence diagrams, files map, tests, exercises |
| `docs/mind-maps/NN-<module>.md` | The thinking (written in step 1, updated at the end)                             |
| `docs/concepts/*.md`            | New ideas this module introduces (one file per idea)                             |
| Folder `README.md`s             | A row for every new file                                                         |
| `README.md` (root)              | Mark the branch ✅ in the roadmap                                                |
| `CHANGELOG.md`                  | What this branch added (and differences from the reference)                      |

## 7. The verification gate (all must pass before the branch is "done")

```bash
npm ci                   # clean install
npm run lint             # 0 errors, 0 warnings
npm run format:check     # formatted
npm run test:coverage    # all tests green, coverage gate met
npm run build            # production bundle builds
npm run preview          # + manual smoke test against _refserver
```

Then commit in small steps (the Husky pre-commit hook runs lint-staged and the tests on every commit).
