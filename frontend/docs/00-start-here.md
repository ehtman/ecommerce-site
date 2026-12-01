# Start here

This repo teaches you how a real web shop **frontend** is built, **one module per branch**. It continues the backend repo (`../shopease-learning`), whose roadmap ends at step 10. The client starts at step **11**.

## The idea in one picture

```mermaid
flowchart LR
  M[main: 11 foundation + auth] --> B12[12: + account] --> B13[13: + catalog] --> B14[14: + cart/wishlist] --> X[...]
```

Each branch = the previous branch + one new module. Nothing is ever removed. So:

- **To use** a step: check out its branch. It builds and passes its tests on its own.
- **To study** a step: compare it with the step before. The difference is exactly one module.

## How the client and the server fit together

```mermaid
flowchart LR
  subgraph Browser
    UI[React pages] --> Store[Redux store] --> API[api/*.js → Axios]
  end
  API -- "HTTP + JSON<br/>Authorization: Bearer JWT" --> Server[Express API<br/>shopease-learning/server<br/>or _refserver]
  Server --> DB[(MongoDB)]
  Server -- emails --> Mail[Mailpit :8025]
```

The client never talks to the database. It only sends HTTP requests to the API and draws what comes back.

## How to study one branch

```bash
git branch -a                          # list all steps
git checkout 12-account                # switch to a step
git diff main..12-account --stat       # which files this step added/changed
git diff main..12-account -- src       # the code changes only
git log --oneline main..12-account     # the commits of this step, in build order
```

> On `main` (the first client step) there is nothing to compare with. Read everything, in the order below.

## Reading order for each module

```mermaid
flowchart TD
  A[1. Mind map<br/>docs/mind-maps/NN-*.md] --> B[2. Module guide<br/>docs/modules/NN-*.md]
  B --> C[3. Code in build order]
  C --> C1[utils: constants, validators] --> C2[api: endpoints] --> C3[store: slices]
  C3 --> C4[routes + guards] --> C5[components + layouts] --> C6[pages]
  C6 --> D[4. Tests<br/>tests/]
  D --> E[5. Run it<br/>npm run dev]
```

1. **Mind map**: how to _think_ about the module before writing code.
2. **Module guide**: pages, routes, state shape and data flows (with diagrams).
3. **Code, in build order**. This is the order a frontend developer writes it:
   - **utils**: constants and validation rules (what input is valid)
   - **api**: one function per backend endpoint
   - **store**: global state and the async actions that fill it
   - **routes**: URLs and who may open them
   - **components / layouts**: reusable building blocks
   - **pages**: the screens that put it all together
4. **Tests**: read them as a _specification_. Each `it('...')` is a promise the UI keeps.
5. **Run it**: `npm run dev`, open the browser, open DevTools (F12) → Network tab, and watch the requests.

Then read any **concept** doc that is new to you (links in the root [README](../README.md)).

## On `main`, read the code in this order

| #   | File(s)                                                 | Why first                       |
| --- | ------------------------------------------------------- | ------------------------------- |
| 1   | `index.html`, `src/main.jsx`, `src/App.jsx`             | How the app starts              |
| 2   | `src/utils/constants.js`, `validators.js`, `storage.js` | Plain JavaScript, no React yet  |
| 3   | `src/api/axios.js`, `authApi.js`, `sessionExpired.js`   | How we talk to the server       |
| 4   | `src/store/slices/authSlice.js`, `src/store/index.js`   | Where "who is logged in" lives  |
| 5   | `src/routes/AppRoutes.jsx`, `guards.jsx`                | URL → page, and who may open it |
| 6   | `src/components/common/*`, `src/components/auth/*`      | Small reusable pieces           |
| 7   | `src/layouts/*`, `src/components/layout/*`              | The frame around pages          |
| 8   | `src/pages/public/LoginPage.jsx` → the other pages      | Everything working together     |
| 9   | `tests/`                                                | Proof that it works             |

## Tips

- Run `npm test` before and after changing anything. Green before, green after.
- Break things on purpose. Remove the `safeRedirect()` call in `LoginPage.jsx` and watch which test fails, and why.
- Keep the browser's **DevTools** open: the **Network** tab shows every API call, **Application → Local Storage** shows the saved token, and the **Redux DevTools** extension shows every action.
- Each `docs/modules/*.md` ends with **exercises**. Do them on a scratch branch (`git checkout -b my-practice`).

## Words you don't know?

See the [glossary](concepts/glossary.md).
