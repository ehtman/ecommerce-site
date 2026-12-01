# src/components/ui/

[shadcn/ui](https://ui.shadcn.com) components. **This is our code, not a package**: the shadcn
CLI copied each file here, and we are free to change it (we did: hover colours use `muted`,
because our `accent` colour is the amber used for ratings).

Pages do **not** import these files directly most of the time. They use our wrappers in
`src/components/common/` (`Button`, `Input`, `Modal`, `Badge`…), which keep the same props as
before and use these primitives inside. That way a page never needs to know shadcn's names.

| File                                                          | What it is                                                                                                                                                                                  | Wrapped by / used in                           |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `button.jsx`                                                  | `Button`, `buttonVariants` (cva)                                                                                                                                                            | `common/Button`, Navbar, layouts, link buttons |
| `input.jsx`, `label.jsx`, `textarea.jsx`, `native-select.jsx` | form fields                                                                                                                                                                                 | `common/Input`, `auth/PasswordInput`           |
| `card.jsx`                                                    | `Card` + header/content/footer                                                                                                                                                              | AuthCard, EmptyState, pages                    |
| (no `dialog.jsx`)                                             | `common/Modal` keeps its own markup with shadcn dialog styles: Radix would hide the page behind an open dialog from screen readers, and our dialogs sometimes show errors next to that page | `common/Modal`, `ConfirmDialog`                |
| `dropdown-menu.jsx`                                           | Radix menu                                                                                                                                                                                  | Navbar account menu                            |
| `sheet.jsx`                                                   | slide-in panel (Radix dialog)                                                                                                                                                               | Navbar mobile drawer                           |
| `badge.jsx`, `skeleton.jsx`, `separator.jsx`, `alert.jsx`     | small display pieces                                                                                                                                                                        | `common/Badge`, `common/Skeleton`, Footer      |
| `sonner.jsx`                                                  | toast pop-ups (`toast.success()`, `toast.error()` from `sonner`)                                                                                                                            | `App.jsx`                                      |

## Adding a component

```bash
npx shadcn@4.23.0 add tabs   # writes src/components/ui/tabs.jsx (+ installs what it needs)
```

Then remove the unused `import * as React from "react"` line the CLI adds (our lint rule
flags it) and replace any `accent` hover class with `muted`. `cn()` (merge Tailwind classes
without conflicts) comes from the small `cn` package by shadcn.
