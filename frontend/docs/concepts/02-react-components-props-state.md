# 02 – React: components, props and state

## A component is a function that returns markup

```jsx
export default function Badge({ color = 'gray', children }) {
  return <span className={COLORS[color]}>{children}</span>;
}
```

- The markup is **JSX**: HTML-like syntax inside JavaScript. Vite turns it into normal function calls.
- In JSX, `{ }` switches back to JavaScript: `{user.name}`, `{loading && <Spinner />}`.
- `class` is written `className`, `for` is `htmlFor` (they are reserved words in JavaScript).
- A component name starts with a **capital letter**. `<badge>` is an HTML tag; `<Badge>` is our component.

## Props: input from the parent

Props are the component's **arguments**, passed like HTML attributes:

```jsx
<Button variant="danger" loading={isSubmitting} onClick={remove}>
  Delete
</Button>
```

- Props flow **one way**: parent → child. A child never changes its props.
- `children` is the special prop for whatever is between the opening and closing tag (`Delete`).
- Passing a **function** (`onClick={remove}`) is how a child tells its parent "something happened".

## State: a component's own memory

```jsx
const [show, setShow] = useState(false);
```

- `show` is the current value, `setShow` stores a new one.
- Calling `setShow` makes React **re-render**: it calls the function again and updates only the parts of the page that changed.
- Never change state directly (`show = true` does nothing visible). Always use the setter.
- When the new value depends on the old one, use the updater form: `setShow((s) => !s)`.

## Rendering = a function of props + state

```mermaid
flowchart LR
  P[props] --> C((Component))
  S[state] --> C
  R[Redux store<br/>useSelector] --> C
  C --> UI[What you see]
  UI -- click / type --> E[event handler] --> S
```

React's promise: **UI = f(data)**. You describe what the screen should look like for the current data; React works out the DOM changes. You never write `document.getElementById(...).innerText = ...`.

## Conditional rendering and lists

<!-- prettier-ignore -->
```jsx
{user ? <AccountMenu /> : <LoginLinks />}         // either/or
{error && <p className="text-danger">{error}</p>} // only if
{TABS.map((t) => <NavLink key={t.to} to={t.to}>{t.label}</NavLink>)} // a list
```

`key` must be unique among siblings. React uses it to know which list item is which when the list changes.

## Composition: building big from small

`LoginPage` = `AuthCard` + `Input` + `PasswordInput` + `Button` + `GoogleButton`. Each piece does one job and can be tested on its own. Layouts compose pages through `<Outlet />` (see [04 – Routing](04-routing-and-guards.md)).

## Where should state live?

| The data is needed by…               | Put it in                            | Example in this repo                 |
| ------------------------------------ | ------------------------------------ | ------------------------------------ |
| one component                        | `useState` in that component         | password visible? (`PasswordInput`)  |
| a parent and its children            | `useState` in the parent, pass props | confirm dialog open? (`ProfilePage`) |
| many unrelated components            | the Redux store                      | who is logged in (`authSlice`)       |
| the URL (shareable, survives reload) | search params                        | `?redirect=/account/profile`         |

## Check yourself

1. What is the difference between props and state?
2. Why does `onClick={remove()}` (with brackets) call `remove` too early?
3. Why do list items need a `key`?
4. Where would you keep "is the mobile menu open?" and why is it in Redux here?

## In this repo

- `src/components/common/*` (props), `src/components/auth/PasswordInput.jsx` (state)
- `src/layouts/AccountLayout.jsx` (lists with `map` + `key`)
