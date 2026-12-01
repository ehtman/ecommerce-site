# 08 – Styling with Tailwind CSS v4

## Utility-first CSS

Instead of writing a CSS class per component, you combine small **utility classes** in the markup:

```jsx
<button className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover">
```

| Class                    | Means                                      |
| ------------------------ | ------------------------------------------ |
| `px-4`                   | padding left/right = 1rem (16px)           |
| `text-sm`                | small font size                            |
| `rounded-lg`             | rounded corners                            |
| `bg-primary`             | background = our brand blue                |
| `hover:bg-primary-hover` | a different background **only on hover**   |
| `md:hidden`              | hidden from the `md` breakpoint (768px) up |
| `disabled:opacity-60`    | applies only when the element is disabled  |

Prefixes like `hover:`, `focus:`, `disabled:`, `sm:`, `md:`, `lg:` are **variants**: "apply this class only in that state / from that screen width". Tailwind is **mobile first**: classes without a prefix apply to phones, prefixed ones to bigger screens.

## How it gets into the page

The `@tailwindcss/vite` plugin scans our source files for class names and generates **only** the CSS we use (≈ 26 kB here). There is no `tailwind.config.js` in v4: configuration lives in CSS.

## Design tokens (`@theme`)

```css
@theme {
  --color-primary: #2563eb;
  --color-danger: #dc2626;
}
```

Each `--color-*` automatically creates `bg-*`, `text-*`, `border-*`, `ring-*` classes. Change the hex value once, the whole app follows. That is what "design tokens" means: named design decisions, defined in one place.

## Shared component classes (`@layer components`)

Patterns used on many pages get one name with `@apply`:

| Class                              | Used for                                    |
| ---------------------------------- | ------------------------------------------- |
| `.container-page`                  | centred page column with responsive padding |
| `.card`                            | white box with border and shadow            |
| `.input`, `.input-error`, `.label` | form fields                                 |
| `.link`                            | inline text links                           |

Rule of thumb: start with utilities; extract a class (or better, a **React component** like `Button`) when the same long list repeats.

## Accessibility is part of styling

- `min-h-11` (44px) gives comfortable touch targets.
- Focus styles (`focus:ring-2`) show keyboard users where they are. Never remove outlines without a replacement.
- Colour is never the **only** signal: error fields also get a text message and `aria-invalid`.
- Icons are `aria-hidden` when there is text next to them; icon-only buttons get an `aria-label`.

## Check yourself

1. What does `md:hidden` mean on a phone vs on a laptop?
2. Where would you change the brand colour?
3. When would you create a `Button` component instead of repeating classes?

## In this repo

- `src/styles/index.css`, `vite.config.js`, `src/components/common/*`

## shadcn/ui: ready-made components on top of Tailwind

The UI is built with [shadcn/ui](https://ui.shadcn.com). Unlike a normal component library,
shadcn **copies the component source into the project** (`src/components/ui/`), so we can read
and edit every line. The components are plain Tailwind + [Radix](https://www.radix-ui.com)
primitives, which handle the hard accessibility work: focus traps in dialogs, arrow-key
navigation in menus, `aria-expanded` on toggles.

- **Tokens.** shadcn components use semantic class names (`bg-card`, `text-muted-foreground`,
  `border-input`). In `src/styles/index.css`, `:root` sets those variables to our palette and
  `@theme inline` turns them into Tailwind classes. `--color-primary` is shared, so shadcn's
  primary button is our brand blue.
- **`cn()`** merges class lists and lets the LAST conflicting class win:
  `cn('bg-primary px-4', 'bg-white')` → `'px-4 bg-white'`. That is how a page can override one
  thing on a component without copying all of its classes.
- **`cva()`** (class-variance-authority) maps props to classes, e.g. `variant: 'destructive'`
  → red background. See `buttonVariants` in `src/components/ui/button.jsx`.
- **Wrappers.** Pages import `common/Button`, `common/Input`, `common/Modal`… These keep our own
  simple props and use the shadcn pieces inside, so swapping the look never touched a page.
