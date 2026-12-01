# 07 – Forms and validation (React Hook Form + Zod)

## Two libraries, two jobs

| Library                   | Job                                                                                        |
| ------------------------- | ------------------------------------------------------------------------------------------ |
| **React Hook Form (RHF)** | Tracks field values, touched/dirty state, submitting, and errors, with very few re-renders |
| **Zod**                   | Describes what valid data looks like (a **schema**) and produces error messages            |
| `@hookform/resolvers/zod` | Plugs a Zod schema into RHF                                                                |

## The flow of one submit

```mermaid
flowchart TD
  U[User clicks Log in] --> H["handleSubmit(onSubmit)"]
  H --> Z{Zod schema valid?}
  Z -- no --> E[errors.email.message …<br/>shown under inputs<br/>NO request sent]
  Z -- yes --> O["onSubmit(values)<br/>isSubmitting = true"]
  O --> A[API call]
  A -- ok --> N[toast + navigate]
  A -- 400/409 --> S["applyServerErrors → setError(field)<br/>+ toast"]
```

## The code pattern (used by every auth form)

```jsx
const {
  register,
  handleSubmit,
  setError,
  formState: { errors, isSubmitting },
} = useForm({
  resolver: zodResolver(loginSchema),
  defaultValues: { email: '', password: '' },
});

<form onSubmit={handleSubmit(onSubmit)} noValidate>
  <Input label="Email" error={errors.email?.message} {...register('email')} />
  <Button type="submit" loading={isSubmitting}>
    Log in
  </Button>
</form>;
```

- `register('email')` returns `{ name, onChange, onBlur, ref }`; spreading it connects the input.
- `noValidate` turns off the browser's own bubbles, so all messages look the same.
- `isSubmitting` is `true` while `onSubmit` (async) runs: the button shows a spinner and is disabled → no double submit.

## A Zod schema

```js
const password = z
  .string()
  .min(8, 'Password must be 8–64 characters')
  .max(64, 'Password must be 8–64 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter and a number')
  .regex(/\d/, 'Password must contain a letter and a number');

export const registerSchema = z
  .object({ name, email, password, confirmPassword: z.string() })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });
```

`.refine` checks **several** fields together; `path` says which input shows the message.

## Client validation is a convenience, not security

The same rules exist on the server (`auth.validation.js`, express-validator). The client copy gives **instant feedback**; the server copy **protects the data**, because anyone can call the API without our UI (curl, Postman). Keep the messages identical so the user sees the same text either way.

|                 | Client (Zod)                         | Server (express-validator) |
| --------------- | ------------------------------------ | -------------------------- |
| Purpose         | Fast feedback, fewer wasted requests | The real rule              |
| Can be skipped? | Yes                                  | No                         |
| Messages        | Same text                            | Same text                  |

## Server errors under fields

The server answers `400 { errors: [{ field: 'email', message: '…' }] }` or `409` for "Email already registered". `applyServerErrors(err, setError)` calls `setError('email', …)`, so the message appears exactly where a Zod error would.

## Why login doesn't check the password policy

Login only checks "not empty". Checking the policy would (a) reveal the policy to attackers and (b) lock out accounts created before a policy change. Register and reset **do** enforce it.

## Check yourself

1. Why do we still validate on the server when Zod already did?
2. What does `noValidate` do and why do we want it?
3. Why is `confirmPassword` not sent to the server?
4. How does a 409 from the server end up under the email input?

## In this repo

- `src/utils/validators.js`, `src/utils/format.js` (`applyServerErrors`)
- `src/pages/public/LoginPage.jsx`, `RegisterPage.jsx`, `EmailPages.jsx`
- `tests/unit/validators.test.js`, `tests/pages/*`
