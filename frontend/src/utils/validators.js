/**
 * src/utils/validators.js – Zod schemas for the auth forms.
 *
 * WHAT: A "schema" describes what valid form data looks like (types, lengths, formats)
 *       and the exact error message for each rule.
 * WHY:  Instant feedback: the user sees "Email is invalid" without waiting for the server.
 *       The rules COPY the backend's limits (server/src/modules/auth/auth.validation.js).
 * IMPORTANT: this is for convenience only. The server validates everything AGAIN, because
 *            anyone can skip our React app and call the API directly ("never trust the client").
 * USED BY: LoginPage, RegisterPage, AdminLoginPage, EmailPages (through zodResolver).
 * SEE: docs/concepts/07-forms-and-validation-rhf-zod.md
 */
import { z } from 'zod';

// Reusable email rule: remove spaces around it, must not be empty, must look like an email
const email = z.string().trim().min(1, 'Email is required').email('Email is invalid');

// The password POLICY (same as the server): 8–64 characters, at least one letter and one digit
const password = z
  .string()
  .min(8, 'Password must be 8–64 characters')
  .max(64, 'Password must be 8–64 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter and a number') // at least one letter
  .regex(/\d/, 'Password must contain a letter and a number'); // at least one digit

// Name: 2–50 characters after trimming spaces
const name = z
  .string()
  .trim()
  .min(2, 'Name must be 2–50 characters')
  .max(50, 'Name must be 2–50 characters');

// "Confirm password" must equal "password". `.refine` adds a check that looks at SEVERAL
// fields at once; `path` tells the form which input should show the message.
const passwordsMatch = [
  (data) => data.password === data.confirmPassword,
  { message: 'Passwords do not match', path: ['confirmPassword'] },
];

// Login: only "present" for the password. Checking the policy here would tell an attacker
// the policy, and old accounts might have passwords from before a policy change.
export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

// Register: full policy + confirmation (the confirmation is never sent to the server)
export const registerSchema = z
  .object({ name, email, password, confirmPassword: z.string() })
  .refine(...passwordsMatch);

// Forgot password: just the email
export const forgotSchema = z.object({ email });

// Reset password (from the emailed link): new password + confirmation
export const resetSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine(...passwordsMatch);
