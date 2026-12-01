# Local setup (Windows first)

The client needs a running **ShopEase API**. You have two choices:

| API                                    | Where                                            | Port     | Use it when                                                                                                                             |
| -------------------------------------- | ------------------------------------------------ | -------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **`_refserver`** (recommended for now) | `C:\Users\Zain Goraya\Downloads\shop\_refserver` | **5001** | Always works for every client branch (11–17): it is the complete reference API with seed data (admin, categories, 30 products, coupons) |
| Learning backend                       | `shopease-learning/server`                       | 5000     | Once the backend repo reaches the module your client branch needs (it has auth + profile/addresses so far)                              |

> Why `_refserver`? The learning backend is still being built branch by branch, and its working copy switches branches. The client branches (catalog, cart, checkout, admin…) need endpoints the backend repo doesn't have yet. `_refserver` is a **copy of the finished reference server** (`_reference/shop/server`) with its own database, so it never changes under you.

```mermaid
flowchart LR
  C["Client :5173 (dev)<br/>:4173 (preview)"] -- VITE_API_URL --> R["_refserver :5001<br/>DB shopease_ref"]
  C -. later .-> B["shopease-learning/server :5000<br/>DB shopease"]
  R --> M[(MongoDB :27099 in Docker)]
  B --> M
  R --> MP[Mailpit :1025 SMTP / :8025 inbox]
```

## 0. What you need

- **Node.js 20+** (`node -v`)
- **Docker Desktop** running two containers: MongoDB on port 27099 and Mailpit (1025/8025).
  ```powershell
  docker ps                                         # should list both
  docker start shopease-verify-mongo shopease-mailpit   # if they are stopped
  ```
  (If Docker itself is not running, start Docker Desktop first.)

> **PowerShell vs Git Bash.** On this machine run `npm`/`npx` from **PowerShell**. Git Bash's npm sometimes fails to start `cmd.exe`.

## 1. Set up `_refserver` once

Already done on this computer. To recreate it:

```powershell
cd C:\Users\Zain Goraya\Downloads\shop
# copy the reference server WITHOUT its .env (real secrets) and node_modules
robocopy _reference\shop\server _refserver /E /XF .env /XD node_modules
cd _refserver
Copy-Item .env.example .env
```

Edit `_refserver\.env`:

```ini
PORT=5001
MONGO_URI=mongodb://localhost:27099/shopease_ref?directConnection=true
JWT_SECRET=<a long random string: node -e "console.log(require('crypto').randomBytes(48).toString('hex'))">
CLIENT_URL=http://localhost:5173,http://localhost:4173   # CORS: dev server AND preview server
SMTP_HOST=localhost
SMTP_PORT=1025
PAYMENT_CARD_ENABLED=false
```

The **first** URL in `CLIENT_URL` is used for links in emails, so it must be the dev server.

```powershell
npm install
npm install-scripts approve bcrypt     # npm 11 blocks bcrypt's native build until approved
npm rebuild bcrypt
npm run seed                           # admin@shopease.pk / Admin12345, categories, products, coupons
```

## 2. Start `_refserver`

```powershell
cd C:\Users\Zain Goraya\Downloads\shop\_refserver
npm start                              # → http://localhost:5001/api/health
```

Keep that window open. To run it in the background instead (survives closing the terminal):

```powershell
Start-Process node -ArgumentList 'src/server.js' -WorkingDirectory . -WindowStyle Hidden `
  -RedirectStandardOutput refserver.out.log -RedirectStandardError refserver.err.log
```

Check: `Invoke-RestMethod http://localhost:5001/api/health` → `database: connected`.
Stop it: `Get-NetTCPConnection -LocalPort 5001 -State Listen | % { Stop-Process -Id $_.OwningProcess }`.

## 3. Set up the client

```powershell
cd C:\Users\Zain Goraya\Downloads\shop\shopease-learning-client
npm install
Copy-Item .env.example .env
```

Edit `.env`:

```ini
VITE_API_URL=http://localhost:5001/api      # _refserver
VITE_PAYMENT_CARD_ENABLED=false
VITE_GOOGLE_CLIENT_ID=                      # leave empty to hide the Google button
```

> Vite reads `.env` **when it starts**. After changing it, stop and restart `npm run dev`
> (and re-run `npm run build` for the preview).

## 4. Run

```powershell
npm run dev            # http://localhost:5173
```

Try: register at `/register`, open **Mailpit** at http://localhost:8025, click the verification link. Log in as admin at `/admin/login` with `admin@shopease.pk` / `Admin12345`.

## 5. Check like CI does

```powershell
npm run lint
npm run format:check
npm run test:coverage   # tests use the MOCK API (MSW): no server needed
npm run build
npm run preview         # http://localhost:4173, the production build
```

### Smoke test the production build

```powershell
curl.exe -s -o NUL -w "%{http_code}" http://localhost:4173/login          # 200 (SPA fallback)
curl.exe -s -i -X OPTIONS http://localhost:5001/api/auth/login `
  -H "Origin: http://localhost:4173" -H "Access-Control-Request-Method: POST"  # Access-Control-Allow-Origin present
```

## Using the learning backend instead

```powershell
# in shopease-learning/server (see that repo's setup guide)
npm run dev                         # port 5000
```

Set `VITE_API_URL=http://localhost:5000/api` and make sure that server's `CLIENT_URL` includes `http://localhost:5173`. Only auth (and profile/addresses on `02-profile-addresses`) exist there today.

## Troubleshooting

| Symptom                                                                    | Cause → fix                                                                                                                           |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Every request toasts "Network error"                                       | API not running, wrong `VITE_API_URL`, or CORS: your client URL is missing from the server's `CLIENT_URL`. Check the browser console. |
| `Port 5173 is already in use`                                              | Another dev server is running (`strictPort` is on). Close it.                                                                         |
| Logged out after every reload                                              | localStorage blocked (private window) or the server's `JWT_SECRET` changed (old tokens become invalid).                               |
| Verification link opens port 5173 but you use preview                      | Links use the **first** `CLIENT_URL`. Use the dev server, or change the port in the link.                                             |
| `bcrypt` error when starting `_refserver`                                  | Run `npm install-scripts approve bcrypt` and `npm rebuild bcrypt`.                                                                    |
| Tests fail with "intercepted a request without a matching request handler" | Your code calls an endpoint the mock API doesn't know: add a handler in `tests/msw/handlers.js`.                                      |
