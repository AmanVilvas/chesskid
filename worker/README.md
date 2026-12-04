# The Thinking Academy API (Cloudflare Worker + D1 + Razorpay)

The website stays on Vercel. This Worker serves the API at `https://api.thethinkingacademy.com`:
parent accounts, Razorpay payments, course access and lesson progress.

## What it does

| Route | What it does |
| --- | --- |
| `GET /api/auth/csrf` | Gives the site a CSRF token (needed for every POST) |
| `POST /api/auth/register` · `login` · `logout`, `GET /api/auth/me` | Parent accounts, with a 14-day session cookie |
| `GET /api/courses/beginner-chess` · `/access` · `/lessons` | Which parts the parent owns, and which lessons are open |
| `POST /api/lessons/:id/complete` | Saves progress (only on lessons the parent can open) |
| `GET /api/payments/config` · `/purchases` | Whether payments are on; what the parent has bought |
| `POST /api/payments/order` | Creates a Razorpay order. **The server sets the price** from `src/home/data.js` |
| `POST /api/payments/verify` | Checks the Razorpay signature, then asks Razorpay to confirm the payment, then unlocks |
| `POST /api/payments/webhook` | Razorpay calls this: unlocks if the parent closed the tab, removes access on a full refund |
| `POST /api/payments/personalisation` | Saves the child's name, favourite thing and colour for a personalised order |

Security: passwords hashed with PBKDF2; sessions in `__Host-` HttpOnly, Secure, SameSite=Strict cookies; CSRF tokens on every POST;
only the academy's own site may call it (CORS); rate limits on sign-up, sign-in and checkout; signed, one-time-only webhooks;
an audit log of sign-ins and payments; old sessions and rate-limit rows cleared daily.

## Going live (one time)

1. **Cloudflare account and DNS.** Create a free Cloudflare account, add `thethinkingacademy.com`, and switch the
   domain's nameservers to Cloudflare at the registrar. Keep the existing records pointing at Vercel
   (set them to "DNS only", grey cloud), so the website keeps working.
2. **Install and sign in** (from this `worker/` folder):
   ```powershell
   npm install
   ```
   ```powershell
   npx wrangler login
   ```
3. **Create the database**, then paste the `database_id` it prints into `wrangler.toml`:
   ```powershell
   npx wrangler d1 create thinking-academy
   ```
   ```powershell
   npm run db:migrate:remote
   ```
4. **Razorpay keys.** In the Razorpay Dashboard → Account & Settings → API Keys, generate keys
   (start with **Test mode**). Put the Key Id in `wrangler.toml` as `RAZORPAY_KEY_ID`, and store the secret:
   ```powershell
   npx wrangler secret put RAZORPAY_KEY_SECRET
   ```
5. **Deploy.** This also creates `api.thethinkingacademy.com`:
   ```powershell
   npm run deploy
   ```
   Check it: `https://api.thethinkingacademy.com/api/health` should show `{"ok":true}`.
6. **Razorpay webhook.** Razorpay Dashboard → Webhooks → Add: URL
   `https://api.thethinkingacademy.com/api/payments/webhook`, events `payment.captured`, `order.paid`, `refund.processed`.
   Choose a long random secret, then store the same secret here:
   ```powershell
   npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
   ```
7. **Switch the site over.** In Vercel → Project → Settings → Environment Variables (Production), add
   `VITE_USE_API` = `true` and `VITE_API_BASE` = `https://api.thethinkingacademy.com`, then redeploy.
   The checkout page then opens Razorpay instead of the demo.
8. **Test with a Razorpay test card**, then swap to **Live** keys (steps 4 and 6 again with live values) and redeploy.

Notes:
- Sign-in only works on `thethinkingacademy.com` / `www.`: the cookies are shared with `api.` because they are the same site.
  `chesskid.vercel.app` will show the site but cannot sign in once the API is switched on.
- Prices live in `src/home/data.js`. Change them there; both the site and the API read the same file, so redeploy both.
- Accounts made in demo mode lived only in each visitor's browser; parents create a new account once the API is on.

## Working on it locally

Copy `.dev.vars.example` to `.dev.vars`, then:

```powershell
npm run db:migrate:local
```
```powershell
npm run dev
```
```powershell
npm test
```

`npm test` runs 11 end-to-end tests against the local Worker (port 8787). It uses a stand-in for Razorpay
(`test/mock-razorpay.mjs`, port 8790; set `RAZORPAY_API=http://127.0.0.1:8790` in `.dev.vars`).
`RAZORPAY_API` must never be set in production.
