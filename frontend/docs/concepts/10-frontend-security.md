# 10 – Frontend security

The golden rule from the backend still holds: **the server decides**. The browser is the user's territory; anything there can be read and changed. Frontend security is about not making the server's job harder and not hurting our own users.

## 1. Where to store the token: the trade-offs

| Option                                                | Readable by JavaScript?     | Sent automatically?     | Main risk                                 | Extra work                                                       |
| ----------------------------------------------------- | --------------------------- | ----------------------- | ----------------------------------------- | ---------------------------------------------------------------- |
| **localStorage** (our choice, like the reference app) | yes                         | no, we add the header   | **XSS** can steal it                      | none                                                             |
| Memory only (a JS variable)                           | yes, while the page is open | no                      | XSS can use it while open; lost on reload | refresh-token flow                                               |
| **httpOnly cookie**                                   | **no**                      | **yes**, by the browser | **CSRF** (other sites trigger requests)   | CSRF tokens / SameSite, CORS with credentials, same-site domains |

Why localStorage here: simple, works with any host (Vercel client + separate API domain), and the API is a stateless Bearer-token API. We reduce the risk by:

- short token lifetime (`JWT_EXPIRES_IN=1d`)
- `tokenVersion` on the server: changing the password kills all old tokens
- avoiding XSS in the first place (section 2)

A stricter setup (banks, big shops) uses a short-lived access token **in memory** plus a refresh token in an **httpOnly, Secure, SameSite** cookie. That's a later topic.

```mermaid
flowchart LR
  A[XSS bug injects a script] --> B{Token in localStorage?}
  B -- yes --> C[Script reads it and sends it away]
  B -- httpOnly cookie --> D[Script can't read it<br/>but can still act as the user while the page is open]
```

Lesson: the storage choice limits damage, but **preventing XSS** matters most.

## 2. XSS (Cross-Site Scripting)

XSS = an attacker gets **their** JavaScript to run on **our** page (e.g. a product review containing `<script>`).

React protects us by default: `{user.name}` is inserted as **text**, never as HTML. A name like `<img src=x onerror=alert(1)>` is shown literally.

Ways to break that protection (avoid them):

- `dangerouslySetInnerHTML` with user content (the name is a warning)
- `href={userInput}`: a `javascript:` URL runs code when clicked
- building HTML strings and putting them into the DOM by hand
- loading scripts from untrusted places

The backend adds more layers: it escapes text in emails, and `helmet` sets security headers. A **Content-Security-Policy** header on the client host would be the next step.

## 3. CORS (Cross-Origin Resource Sharing)

An **origin** = scheme + host + port. `http://localhost:5173` (client) and `http://localhost:5001` (API) are **different** origins.

Browsers block JavaScript from reading responses from another origin **unless** the server allows it with CORS headers:

```mermaid
sequenceDiagram
  participant B as Browser (origin :5173)
  participant A as API (:5001)
  B->>A: OPTIONS /api/auth/login  (preflight)<br/>Origin: http://localhost:5173<br/>Access-Control-Request-Headers: content-type, authorization
  A-->>B: 204  Access-Control-Allow-Origin: http://localhost:5173
  B->>A: POST /api/auth/login (the real request)
  A-->>B: 200 + Access-Control-Allow-Origin → JavaScript may read it
```

Facts beginners often get wrong:

- CORS is enforced by the **browser**, configured on the **server** (`cors()` with `CLIENT_URL`). curl and Postman ignore it.
- A CORS failure shows in our UI as **"Network error"** (JavaScript is not told why). Look in the DevTools console.
- CORS is **not** an auth mechanism. It doesn't stop attackers calling the API directly; it stops _other websites_ from reading responses with _your_ browser.
- Fix CORS errors on the **server** (add the client URL to `CLIENT_URL`), never by disabling security in the browser.

## 4. Open redirects

`/login?redirect=https://evil.example` would send users to a fake site after a real login. `safeRedirect()` only allows same-site paths (`/…`, not `//…`). See [04 – Routing](04-routing-and-guards.md).

## 5. Secrets don't belong in the client

Everything in the bundle is public, including every `VITE_*` value. The Google **client id** is fine (it is public by design); a Stripe **secret** key, JWT secret or database URL never is. `.env` is gitignored anyway, and only `.env.example` is committed.

## 6. Guards are not security

Hiding the admin menu or redirecting customers is **UX**. The API checks every request (`protect`, `authorize`). See [04 – Routing](04-routing-and-guards.md).

## 7. Don't leak information in messages

The client shows the server's messages as-is, and the server keeps them neutral: "Invalid email or password" (not "no such user"), and the same "If an account exists…" answer on forgot-password, so nobody can test which emails are registered.

## Check yourself

1. Name one advantage and one risk of keeping the JWT in localStorage.
2. Why does React escape `{value}` by default, and what bypasses it?
3. Who enforces CORS, and who configures it?
4. Why is the Google client id safe in a `VITE_` variable but a Stripe secret key isn't?

## In this repo

- `src/utils/storage.js`, `src/utils/redirect.js`, `src/api/axios.js`
- `tests/msw/handlers.js` (CORS), `tests/unit/utils.test.js` (open redirect)
- Backend: `docs/concepts/05-jwt-and-sessions.md`, `08-security-basics.md`
