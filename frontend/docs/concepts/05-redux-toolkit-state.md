# 05 – Global state with Redux Toolkit

## The problem

The Navbar, the guards, the banner, the home page and the profile page all need to know **who is logged in**. Passing `user` as a prop through every layer ("prop drilling") is painful. A **store** is one place that any component can read from.

## The Redux loop

```mermaid
flowchart LR
  C[Component] -- "dispatch(action)" --> S[(Store)]
  S -- "reducer(state, action)" --> N[new state]
  N -- "useSelector re-renders" --> C
```

| Word         | Meaning                                            | Example                                  |
| ------------ | -------------------------------------------------- | ---------------------------------------- |
| **store**    | The object holding all global state                | `{ auth: {...}, ui: {...} }`             |
| **action**   | A plain object: _what happened_                    | `{ type: 'auth/logout' }`                |
| **reducer**  | `(state, action) => newState`, a **pure** function | `logout(state) { state.user = null }`    |
| **dispatch** | Send an action to the store                        | `dispatch(logout())`                     |
| **selector** | Read one piece of state                            | `selectCurrentUser = (s) => s.auth.user` |
| **thunk**    | An async function that dispatches                  | `login(values)` calls the API first      |

## Redux Toolkit (RTK) removes the boilerplate

`createSlice` creates the reducer **and** the action creators together:

```js
const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
    },
  },
});
export const { logout } = authSlice.actions;
```

It _looks_ like we mutate `state`. We don't: RTK uses **Immer**, which records our changes and produces a brand-new object. Redux needs new objects to detect changes.

## Async work: `createAsyncThunk`

```mermaid
sequenceDiagram
  participant P as LoginPage
  participant T as login thunk
  participant A as authApi
  participant R as authSlice reducer
  P->>T: dispatch(login({ email, password }))
  T->>R: auth/login/pending → status = 'loading'
  T->>A: POST /auth/login
  A-->>T: { data: { token, user } }
  T->>R: auth/login/fulfilled → save token + user
  T-->>P: .unwrap() resolves with { token, user }
```

On failure, `rejectWithValue(err)` sends our `{ status, message, errors }` object to `rejected`, and `.unwrap()` **throws** it so the page's `catch` can show `err.message`.

## Our state shape (branch 11)

```js
{
  auth: {
    user: null | { _id, name, email, role, isEmailVerified, authProvider, createdAt, … },
    token: null | 'eyJhbGciOi…',
    status: 'idle' | 'checking' | 'loading',
  },
  ui: { mobileMenuOpen: false },
}
```

## Persisting the token

Reducers must be **pure** (no localStorage, no network). So persistence lives outside: `persistToken(store)` subscribes to the store and writes/removes `localStorage.token` whenever `auth.token` changes. On start, `authSlice` reads it back through a **lazy initial state** function.

## Why `setupStore()` and not just one `store`?

Tests need a **fresh** store each time, sometimes with a ready-made state (`preloadedState`), so one test can never leak into another. The app uses the single default export.

## What does NOT go in Redux?

Form values (React Hook Form), "is this dropdown open" (useState), data only one page needs (that page's state). From the reference app: product lists and admin tables live in page state; only data many screens share goes to the store.

## Check yourself

1. Why must a reducer be pure?
2. What three actions does `createAsyncThunk` dispatch?
3. What does `.unwrap()` change for the caller?
4. Why does the token persistence live in `store/index.js` and not in the reducer?

## In this repo

- `src/store/index.js`, `src/store/slices/authSlice.js`, `src/store/slices/uiSlice.js`
- `tests/unit/authSlice.test.js`
