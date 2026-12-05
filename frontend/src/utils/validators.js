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
 *          Branch 12: ProfilePage (profile + change password) and AddressForm.
 *          Branch 15: CheckoutPage (couponCodeSchema). Branch 16: ReviewSection (reviewSchema).
 * SEE: docs/concepts/07-forms-and-validation-rhf-zod.md
 */
import { z } from 'zod';
import { ADDRESS_LABELS, PROVINCES, REVIEW_LIMITS } from './constants';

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

// ----- Account (branch 12): same rules as server/src/modules/users/user.validation.js
// and server/src/modules/addresses/address.validation.js -----

// A Pakistani mobile number: "03" + 9 more digits (the server's REGEX.PK_PHONE)
const PK_PHONE = /^03\d{9}$/;
const phone = z.string().trim().regex(PK_PHONE, 'Phone must be 03XXXXXXXXX');

// Edit profile: name + an OPTIONAL phone. `.or(z.literal(''))` also accepts an empty field,
// which the server understands as "remove my phone number".
export const profileSchema = z.object({
  name,
  phone: phone.or(z.literal('')),
});

// Change password: the current one (only "present", like login) + the new one with the full
// policy + a confirmation. Only currentPassword and newPassword are sent to the server.
export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

// "Required text of min–max characters" with the server's exact message, e.g.
// "City must be 2–50 characters". A helper avoids writing the same chain four times.
const requiredText = (label, min, max) =>
  z
    .string()
    .trim()
    .min(min, `${label} must be ${min}–${max} characters`)
    .max(max, `${label} must be ${min}–${max} characters`);

// A delivery address. z.enum(LIST) only accepts values from that list (like the server's isIn).
export const addressSchema = z.object({
  label: z.enum(ADDRESS_LABELS, { message: `Label must be one of: ${ADDRESS_LABELS.join(', ')}` }),
  fullName: requiredText('Full name', 2, 60),
  phone,
  addressLine1: requiredText('Address line 1', 5, 120),
  // Optional second line: empty is fine, but never longer than 120 characters
  addressLine2: z
    .string()
    .trim()
    .max(120, 'Address line 2 must be at most 120 characters')
    .optional(),
  city: requiredText('City', 2, 50),
  province: z.enum(PROVINCES, { message: `Province must be one of: ${PROVINCES.join(', ')}` }),
  // Pakistani postal codes are exactly 5 digits, e.g. 54000 (Lahore)
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, 'Postal code must be 5 digits'),
  isDefault: z.boolean().optional(), // the "Make this my default address" checkbox
});

// ----- Checkout (branch 15) -----

// Coupon box on the review step. Codes are 3–20 letters/digits (the server's coupon rule),
// so "!!" or "A" can be rejected instantly, without asking the server.
// .toUpperCase() lets the customer type "welcome10" and still send "WELCOME10".
export const couponCodeSchema = z
  .string()
  .trim()
  .min(1, 'Enter a coupon code')
  .toUpperCase()
  .regex(/^[A-Z0-9]{3,20}$/, 'Coupon code must be 3–20 letters or digits');

// ---------- Reviews (branch 16) ----------
// Mirrors the server's reviewRules: rating 1–5 (whole stars), optional title ≤ 80,
// comment 10–1000 characters. The rating starts at 0 in the form ("nothing chosen yet"),
// so `.min(1, 'Choose a rating')` is the message a user sees when they forget the stars.
export const reviewSchema = z.object({
  rating: z
    .number()
    .int('Choose a whole number of stars')
    .min(1, 'Choose a rating')
    .max(5, 'Rating must be 1–5'),
  title: z
    .string()
    .trim()
    .max(REVIEW_LIMITS.TITLE_MAX, `Title must be at most ${REVIEW_LIMITS.TITLE_MAX} characters`)
    .optional(),
  comment: z
    .string()
    .trim()
    .min(REVIEW_LIMITS.COMMENT_MIN, 'Comment must be 10–1000 characters')
    .max(REVIEW_LIMITS.COMMENT_MAX, 'Comment must be 10–1000 characters'),
});
