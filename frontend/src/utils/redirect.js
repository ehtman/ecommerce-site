/**
 * src/utils/redirect.js – decides where to send a user after logging in.
 *
 * WHAT: safeRedirect(target) returns `target` only when it is a path inside OUR site
 *       (like "/account/profile"); otherwise it returns the fallback ("/").
 * WHY:  The login page reads ?redirect=… from the URL, and anyone can write a URL.
 *       Without this check, a link like /login?redirect=https://evil.example would send the
 *       user to another site right after logging in. That is an "open redirect", a classic
 *       phishing trick. "//evil.example" also starts with "/", but browsers treat it as
 *       another site, so we block it too.
 * USED BY: routes/guards.jsx (GuestRoute) and pages/public/LoginPage + RegisterPage.
 *         redirectToPayment (below): CheckoutPage and OrderDetailPage (branch 15).
 */
export function safeRedirect(target, fallback = '/') {
  if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
    return target;
  }
  return fallback;
}

/**
 * Leaves our app and opens a payment page on ANOTHER website (Stripe Checkout).
 *
 * WHY NOT navigate()? React Router only switches between OUR pages. Stripe is a different
 * site, so the browser must really load a new page: window.location.assign(url).
 * WHY THE CHECK? The URL comes from our server, but we still refuse anything that is not
 * https:// (e.g. a "javascript:" URL), so a bug or a tampered response can never run code
 * or send the customer to an unencrypted page. Returns false when the URL was refused.
 * USED BY: CheckoutPage (card orders) and OrderDetailPage ("Pay now").
 * SEE: docs/concepts/16-payments-from-the-frontend.md
 */
export function redirectToPayment(url) {
  let parsed;
  try {
    parsed = new URL(url); // throws for text that is not a full URL
  } catch {
    return false;
  }
  if (parsed.protocol !== 'https:') return false; // only encrypted pages
  window.location.assign(parsed.href); // the browser leaves the SPA here
  return true;
}
