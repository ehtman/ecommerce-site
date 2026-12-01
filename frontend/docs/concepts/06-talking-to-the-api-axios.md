# 06 – Talking to the API with Axios

## The layers on the client side

```mermaid
flowchart LR
  P[Page / thunk] --> F["authApi.login(body)"] --> I[Axios instance<br/>+ interceptors] --> N((network)) --> S[Express API]
```

| Layer          | File                        | Knows about                                       |
| -------------- | --------------------------- | ------------------------------------------------- |
| Page or thunk  | `pages/*`, `store/slices/*` | _what_ to ask for, and what to do with the answer |
| API module     | `api/authApi.js`            | URLs and HTTP methods (one function per endpoint) |
| Axios instance | `api/axios.js`              | base URL, timeout, token header, error shape      |

A page never writes a URL. If the backend renames a route, we change **one** line in `authApi.js`.

## The API contract

The backend always answers in the same **envelope** (see the backend's `ApiResponse.js` and `error.middleware.js`):

```json
{ "success": true,  "message": "Login successful", "data": { "token": "…", "user": { … } } }
{ "success": false, "message": "Validation failed", "errors": [{ "field": "email", "message": "Email is invalid" }] }
```

## Interceptors: middleware for every request

```mermaid
sequenceDiagram
  participant C as Caller
  participant RQ as Request interceptor
  participant RS as Response interceptor
  participant S as Server
  C->>RQ: api.post('/auth/login', body)
  RQ->>S: + Authorization: Bearer <token> (if we have one)
  alt 2xx
    S-->>RS: { success, message, data }
    RS-->>C: res.data (the envelope, not Axios' wrapper)
  else error
    S-->>RS: 4xx/5xx or no answer
    RS->>RS: 401 while logged in? → onUnauthorized()
    RS-->>C: reject { status, message, errors }
  end
```

### Request interceptor

Reads the **latest** token from the store on every request and adds `Authorization: Bearer <token>`. The backend's `protect` middleware reads exactly this header.

### Response interceptor

- **Success**: returns `res.data`, so callers write `res.data` (payload) instead of `res.data.data`.
- **Error**: always rejects with the same simple shape `{ status, message, errors }`:
  - server answered → its `message` and `errors`
  - timeout → `"Request timed out"`
  - no answer (server down, CORS blocked) → `"Network error"`
- **401 while logged in** → `onUnauthorized()` (log out + one toast). Exceptions:
  - no token in the store (a wrong password on the login form is also 401, that's not a logout)
  - `PUT /users/password` (401 there means "current password is wrong", branch 12)

## Why the store is injected (no circular import)

`store → authSlice → authApi → axios`. If `axios.js` imported the store, the chain would loop back on itself. Modules in a cycle can see each other as `undefined` while loading. So `main.jsx` calls `setupInterceptors(store, onUnauthorized)` after everything is loaded.

## Status codes you'll see from the auth API

| Status    | Meaning                                             | Client reaction                        |
| --------- | --------------------------------------------------- | -------------------------------------- |
| 200 / 201 | OK / Created                                        | use `data`                             |
| 400       | Validation failed                                   | show `errors` under the fields + toast |
| 401       | Not logged in / wrong credentials / token expired   | toast (form) or logout (session)       |
| 403       | Logged in but not allowed (customer on admin login) | toast                                  |
| 409       | Conflict (email already registered)                 | error under the email field            |
| 429       | Too many requests (rate limit)                      | toast, try later                       |
| 500       | Server bug                                          | toast "Something went wrong"           |

## Check yourself

1. Why do pages never call `axios.post` directly?
2. Why does the request interceptor read the token on every request instead of once?
3. Why doesn't a 401 from the login form log the user out?
4. What would happen if `axios.js` imported the store?

## In this repo

- `src/api/axios.js`, `src/api/authApi.js`, `src/api/sessionExpired.js`
- `tests/unit/axios.test.js`
