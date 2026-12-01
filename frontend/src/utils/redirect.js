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
 */
export function safeRedirect(target, fallback = '/') {
  if (typeof target === 'string' && target.startsWith('/') && !target.startsWith('//')) {
    return target;
  }
  return fallback;
}
