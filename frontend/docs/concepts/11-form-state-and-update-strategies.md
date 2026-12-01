# 11 – Form state and update strategies (pessimistic vs optimistic)

Branch 12 is the first time the UI **changes data that already exists** (a profile, a list of addresses). Two questions come up every time:

1. **Where does the form's data live while the user types?**
2. **When do we change the screen: before or after the server agrees?**

## 1. Controlled vs uncontrolled inputs (and what React Hook Form does)

| Style            | How it works                                                                                       | Re-renders              |
| ---------------- | -------------------------------------------------------------------------------------------------- | ----------------------- |
| **Controlled**   | React state holds the value: `<input value={name} onChange={(e) => setName(e.target.value)} />`    | on every key press      |
| **Uncontrolled** | The browser's input holds the value; we read it when needed (with a `ref`)                         | almost never            |
| **RHF**          | Uncontrolled inputs + a `ref` per field (`register('name')`), so React re-renders only when needed | on errors/dirty changes |

React Hook Form gives us the benefits of controlled forms (validation, errors, "has anything changed?") without re-rendering the whole form on every key press.

### Starting values, `isDirty` and `reset`

```jsx
const {
  register,
  reset,
  formState: { isDirty },
} = useForm({
  defaultValues: { name: user.name, phone: user.phone || '' },
});
```

- **`defaultValues`** are the starting point. Give **every** field a value (`''`, not `undefined`), so the form knows every field from the first render.
- **`isDirty`** = "is any value different from the starting point?". The Profile page uses it to **disable "Save changes"** until something changed: no pointless requests.
- **`reset(newValues)`** after a successful save makes the **saved** values the new starting point, so `isDirty` becomes `false` again. `reset()` with no argument empties the form (the password form uses that: passwords should not stay on screen).

### One form = one `useForm()`

The Profile page has **two** forms (profile details, change password). Each has its own `useForm()`, so an error in one never blocks the other, and each has its own `isSubmitting` spinner.

### `key` gives a component a fresh start

`<ProfileForm key={user._id} user={user} />`: if `key` changes, React throws the old component away and builds a new one, with new `defaultValues`. Useful whenever a form must restart for different data.

## 2. Pessimistic vs optimistic updates

```mermaid
sequenceDiagram
  participant U as User
  participant UI as Screen
  participant API as Server
  Note over U,API: PESSIMISTIC (add, edit, delete, profile, password)
  U->>UI: click Save
  UI->>UI: spinner on the button
  UI->>API: request
  API-->>UI: OK
  UI->>UI: NOW show the change
  Note over U,API: OPTIMISTIC (set default address)
  U->>UI: click "Set as default"
  UI->>UI: show the change IMMEDIATELY
  UI->>API: request
  alt OK
    API-->>UI: the real list → use it
  else error
    API-->>UI: error → put the OLD list back (rollback) + toast
  end
```

|                         | Pessimistic                                                                              | Optimistic                                                          |
| ----------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| When the screen changes | after the server's OK                                                                    | right away                                                          |
| Feels                   | a short wait (spinner)                                                                   | instant                                                             |
| On error                | nothing to undo                                                                          | must **roll back** to the remembered old state                      |
| Good for                | anything that can fail for real reasons (validation, limits) or is hard to undo (delete) | small, almost-never-failing toggles (default, like, wishlist heart) |

The rollback recipe used in `AddressesPage.makeDefault`:

```js
const previous = addresses; // 1) remember
setAddresses(addresses.map((a) => ({ ...a, isDefault: a._id === id }))); // 2) change now
try {
  const res = await addressApi.setDefault(id); // 3) ask
  setAddresses(res.data); //    the server's answer is the truth
} catch (err) {
  setAddresses(previous); // 4) undo
  toast.error(err.message);
}
```

Note `.map(... { ...a, isDefault })`: we build **new** objects instead of changing the old ones. That is what lets us keep `previous` untouched for the rollback (and how React notices the change).

## 3. Refetch or patch locally?

After a **pessimistic** save the page can either patch its local list or **ask the server again**. The Addresses page refetches, because saving one address can also change **other** addresses (the default flag moves, the server re-sorts the list). Refetching keeps one source of truth: the server.

## 4. Stale answers: the `ignore` flag

```js
useEffect(() => {
  let ignore = false;
  addressApi.list().then((res) => {
    if (!ignore) setAddresses(res.data);
  });
  return () => {
    ignore = true;
  };
}, [reloadKey]);
```

If the user leaves the page (or a newer request starts) before the answer arrives, the clean-up sets `ignore = true` and the late answer is simply dropped. See [03 – Hooks](03-hooks.md) for effects and clean-ups.

## 5. A security note: the token changes

`PUT /users/password` makes **every old token invalid** on the server and returns a fresh one. The page must store it (`dispatch(setToken(token))`), or the next request would get a 401 and log the user out. `store/index.js` mirrors the new token into `localStorage` automatically. See [10 – Frontend security](10-frontend-security.md).

## Try it

1. In `AddressesPage`, make "Delete" optimistic (remove the card first, put it back on error). What does the user see if the server is down? Is that better?
2. Remove `reset(profileValues(res.data))` from `ProfileForm`. What happens to the "Save changes" button after saving? Which test fails?
3. Remove the `ignore` flag and open/leave the Addresses page quickly with a slow network (DevTools → Network → Slow 3G). Any warnings?
