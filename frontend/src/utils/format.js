/**
 * src/utils/format.js – small helpers that turn data into text for the screen.
 *
 * WHAT: formatDate (dates for people) and applyServerErrors (server field errors → form).
 * WHY:  The same formatting is needed on many pages. One helper = one look everywhere.
 * USED BY: auth pages and the profile page. Later branches add formatPrice, thumb…
 */

// "2026-11-17T10:00:00.000Z" → "17 Nov 2026" (and "17 Nov 2026, 15:00" with time)
export function formatDate(date, withTime = false) {
  if (!date) return ''; // nothing to show (e.g. a field the server did not send)
  const options = { day: 'numeric', month: 'short', year: 'numeric' };
  if (withTime) Object.assign(options, { hour: '2-digit', minute: '2-digit' });
  // 'en-GB' gives day-month-year order, which matches how dates are read in Pakistan
  return new Date(date).toLocaleString('en-GB', options);
}

/**
 * Shows server validation errors under the matching form inputs.
 *
 * The API answers a bad request with: { message, errors: [{ field: 'email', message: '…' }] }
 * (our axios interceptor keeps `errors`). React Hook Form's setError() puts each message
 * under the input with the same name, exactly like a client-side Zod error.
 * Example: the server says "Email already registered" → shown under the Email field.
 */
export function applyServerErrors(err, setError) {
  (err?.errors || []).forEach(({ field, message }) => {
    // `type: 'server'` lets us tell server errors apart from Zod errors if we ever need to
    if (field) setError(field, { type: 'server', message });
  });
}
