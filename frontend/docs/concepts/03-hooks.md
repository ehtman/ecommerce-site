# 03 – Hooks

A **hook** is a function whose name starts with `use`. It lets a function component _hook into_ React features: memory, side effects, context. Libraries add their own hooks (`useSelector`, `useNavigate`, `useForm`).

## The Rules of Hooks

1. Call hooks only at the **top level** of a component (not inside `if`, loops or nested functions).
2. Call hooks only from **components** or other hooks.

Why? React remembers hooks **by their order**. If a hook is skipped on one render, every hook after it gets the wrong memory. That's why `UnverifiedBanner` returns `null` _after_ its hooks, never before. ESLint (`react-hooks/rules-of-hooks`) checks this for you.

## The hooks used in branch 11

| Hook              | From            | What it does                                    | Example                                |
| ----------------- | --------------- | ----------------------------------------------- | -------------------------------------- |
| `useState`        | React           | Local memory that re-renders on change          | `PasswordInput` show/hide              |
| `useEffect`       | React           | Run code **after** render (side effects)        | `Modal` Escape listener, `App` fetchMe |
| `useRef`          | React           | A box that keeps a value without re-rendering   | `VerifyEmailPage` "already called"     |
| `useId`           | React           | A unique, stable id                             | `Modal` title id for `aria-labelledby` |
| `useSelector`     | react-redux     | Read from the store (re-render when it changes) | `Navbar` reads the user                |
| `useDispatch`     | react-redux     | Send actions to the store                       | `dispatch(login(values))`              |
| `useNavigate`     | react-router    | Change page from code                           | after login                            |
| `useLocation`     | react-router    | The current URL                                 | guards remember where you were         |
| `useSearchParams` | react-router    | Read `?key=value`                               | `?token=`, `?redirect=`                |
| `useForm`         | react-hook-form | Manage a form                                   | every auth page                        |

## `useEffect` in detail

```jsx
useEffect(() => {
  if (!open) return undefined;
  const onKey = (e) => e.key === 'Escape' && onClose();
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey); // clean-up
}, [open, onClose]); // dependency array
```

- The **effect** runs after React has updated the screen.
- The **dependency array** says _when to run again_: only when one of these values changed. `[]` means "only after the first render".
- The **clean-up** function runs before the next effect and when the component disappears. Forgetting it leaves listeners or timers behind (a memory leak).
- ESLint's `react-hooks/exhaustive-deps` warns when you use a value inside the effect but forget it in the array. Listen to it.

### Effects are for _syncing with the outside world_

Good uses: talking to the network, subscriptions, timers, browser APIs. **Not** for computing values from props/state: just compute them during render. Example: `VerifyEmailPage` shows "missing token" directly when there is no `?token`, instead of setting state in an effect.

## StrictMode runs effects twice (in development)

`<StrictMode>` mounts, unmounts and re-mounts every component once in development, to reveal effects without proper clean-up. A verification token is **single use**, so `VerifyEmailPage` uses a `useRef` flag to send the request only once. In production, effects run once.

## Custom hooks (later)

When two components need the same hook logic, you extract it into your own `useSomething()` function. Branch 13 adds `useDebounce` for the search box.

## Check yourself

1. Why can't a hook be inside an `if`?
2. What happens if an effect adds a listener but returns no clean-up?
3. When does an effect with `[]` run? With `[token]`?
4. Why does `VerifyEmailPage` need `useRef` instead of `useState` for its flag?

## In this repo

- `src/components/common/Modal.jsx`, `src/App.jsx`, `src/pages/public/EmailPages.jsx`
