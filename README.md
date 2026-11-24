# Binatna

Booking site for **Binatna**, a day-trip company from Barcelona: a place-count catalogue, a
WhatsApp booking request, a confirmation desk that sends the Stripe payment link, and boarding
passes that are issued automatically when Stripe confirms the payment — then checked on board.

## Run it

Needs **Node 22.5+** (the API uses `node:sqlite`). Two processes in development:

```bash
npm install
npm run dev      # app on http://localhost:3000
npm run api      # pass API on http://localhost:8788 (Vite proxies /api)
```

Copy `.env.example` to `.env.local` and restart after editing it. Other scripts:

```bash
npm run build      # typecheck + production build
npm run test:api   # end-to-end backend checks (webhook, passes, boarding)
npm start          # build, then serve the app and API together on :8788
```

## Hosting on Vercel + Supabase

- **Database:** Supabase Postgres. Set `DATABASE_URL` to the project's *transaction pooler* connection
  string (port 6543). Tables are created on the first request in a private `binatna` schema with
  row level security on, so Supabase's public REST API cannot read them. `supabase/schema.sql` has the
  same SQL if you prefer to run it yourself.
- **API:** `api/index.mjs` is a Vercel Function; `vercel.json` rewrites every `/api/*` path to it and
  every other path to the SPA. Staff sessions and PIN throttling live in the database, so they work
  across serverless instances.
- **Vercel environment variables:** `DATABASE_URL`, `STAFF_PIN`, `STRIPE_WEBHOOK_SECRET`,
  `RESEND_API_KEY`, `EMAIL_FROM`, plus the public `VITE_*` ones. Stripe's webhook endpoint is
  `https://<your-domain>/api/stripe/webhook`.
- Locally nothing changes: without `DATABASE_URL` the API uses SQLite. `npm run test:api:pg` runs the
  same suite against a Postgres database (`TEST_DATABASE_URL`).

## How a booking works

1. **Browse** — `/` lists the departures that are on sale, with live place counts.
2. **Request** — on a trip page the visitor chooses the number of places, enters name, email and
   WhatsApp number, then taps **Request**. The request is posted to `POST /api/requests`, where the
   price is recalculated server-side, and WhatsApp opens with every detail filled in for
   **+34 664 21 92 69**.
3. **WhatsApp** — the pre-written message carries the reference, places and total, plus a staff
   link. Pressing Send delivers it to the booking team's chat.
4. **Confirmation desk** — `/staff?d=…` (opened from that message) checks availability and sends the
   Stripe payment link plus the post-payment form link back to the customer's number.
5. **Payment** — the customer pays on Stripe. The link carries `client_reference_id=<request id>`;
   Stripe redirects to `/payment-return?session_id=…`, which forwards to `/generate-pass`.
6. **Passes** — Stripe calls `POST /api/stripe/webhook`. The server verifies the signature, matches
   the reference, compares `amount_total` with the server-side price and inserts one pass per place.
   On `/generate-pass` the customer confirms their email (and reference if needed); the form finds
   the paid request by Stripe session or reference and opens the issued pass. The passes are also
   emailed to the customer through Resend, once per payment.
7. **On board** — the QR code on a pass opens `/verify/<code>`. The driver confirms with the staff
   PIN, the pass is marked boarded, and a second scan is refused. `/scan` reads the QR with the
   camera (or accepts a typed code).
8. **Booking desk** — `/dashboard` lists every request by departure with its payment status and
   passes, so the team can see what is paid, what is outstanding and who has boarded.

## Routes

| Route | Page |
| --- | --- |
| `/` | Trip catalogue, live place counts |
| `/trips/:tripId` | Place count + request form |
| `/request/:requestId` | Request confirmation + WhatsApp hand-off |
| `/staff` | Confirmation desk: request → payment link |
| `/dashboard` | Booking desk: all requests, payments and passes (staff PIN) |
| `/pay` | Customer payment page (carries the request into Stripe) |
| `/generate-pass` | Post-payment form: match the booking and open the issued pass |
| `/payment-return` | Stripe redirect; forwards to `/generate-pass` |
| `/pass` | Pass lookup plus passes saved on this device |
| `/pass/:code` | Boarding pass (API first, local demo fallback) |
| `/scan` | Camera QR scanner for the driver |
| `/verify/:code` | On-board check + mark as boarded |
| `/checkout/:bookingId`, `/confirmation/:bookingId` | Old local demo checkout, kept for previewing the pass UI |

## Pass API

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Is the API up, is the webhook secret / staff PIN configured |
| `POST /api/requests` | Create or refresh a request; recomputes the price from `server/trips.mjs` |
| `GET /api/requests/:id` | Status, paid amount and issued passes |
| `POST /api/requests/lookup` | Post-payment form: match by reference or Stripe session + email |
| `POST /api/stripe/webhook` | Signature-verified `checkout.session.completed`; issues passes |
| `GET /api/passes/:code` | Pass details for the pass page and the scanner |
| `POST /api/passes/:code/board` | Marks a pass boarded; requires `x-staff-pin` |
| `POST /api/staff/login` | PIN login for the booking desk; sets an HttpOnly session cookie |
| `GET /api/staff/session` | Whether this browser holds a staff session |
| `POST /api/staff/logout` | Ends the staff session |
| `GET /api/staff/requests` | All requests, payments and passes for `/dashboard`; 401 without a session |

The database is SQLite at `.data/binatna.db` (`DB_PATH` overrides it), created on first run.

### Stripe setup

1. In the Stripe dashboard create one product per departure and a payment link for each, with
   **Let customers adjust quantity** enabled (max 10) and
   **After payment → Redirect to your website** set to
   `https://your-site/payment-return?session_id={CHECKOUT_SESSION_ID}`.
   The Andorra trip has a slot for its live €35 link in `src/lib/payments.ts` (`BUILT_IN.andorra`,
   empty until you paste it); `/payment-return` forwards to the pass form. Use a test-mode link while developing locally.
2. Put each link in `VITE_STRIPE_LINK_<TRIP_ID>` in `.env.local`.
3. Locally, forward webhooks and copy the printed secret into `STRIPE_WEBHOOK_SECRET`:

   ```bash
   stripe listen --forward-to localhost:8788/api/stripe/webhook
   ```

   In production, add the same URL as a webhook endpoint in the dashboard and use its signing
   secret.

### Ticket email

Passes go out by email through [Resend](https://resend.com) — plain HTTP calls from the API, no SDK.
Set `RESEND_API_KEY`, and `EMAIL_FROM` to an address on a domain you have verified in Resend. With no
key nothing is sent; the customer keeps the passes shown in the app, and `/api/health` reports
`emailConfigured: false`.

The email is sent once per payment — from the Stripe webhook when it issues the passes, or from the
post-payment form when it claims a plain-link payment — and lists every passenger, code and a
`/pass/<code>` link. A failed send never fails the booking: the API logs it and answers `emailSent:
false` so the form can tell the customer to keep the passes on screen.

**Amounts.** The webhook never trusts the browser: the expected total comes from
`server/trips.mjs` (`priceCents × places`). A payment below that marks the request `underpaid` and
issues **no** passes. If you change a price in `src/data/trips.ts`, change it there too.

## Settings

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_WHATSAPP_NUMBER` | app | Booking team's WhatsApp number, digits with country code (default `34664219269`) |
| `VITE_STRIPE_LINK_<TRIP_ID>` | app | Stripe payment link per departure (Andorra has a built-in default) |
| `VITE_STRIPE_PAYMENT_LINK` | app | Optional shared fallback link |
| `PORT` | API | API port, default 8788 |
| `STAFF_PIN` | API | PIN for boarding and the `/dashboard` login; both are disabled when empty |
| `STRIPE_WEBHOOK_SECRET` | API | `whsec_…` signing secret; webhook returns 503 when empty |
| `RESEND_API_KEY` | API | Resend key for the ticket email; empty means no email is sent |
| `EMAIL_FROM` | API | From address on the ticket email, on a domain verified in Resend (default `Binatna <onboarding@resend.dev>`, which Resend only delivers to your own account) |
| `APP_URL` | API | Public origin used in the emailed pass links; defaults to the request's host |
| `DB_PATH` | API | SQLite location, default `.data/binatna.db` (local only) |
| `DATABASE_URL` | API | Supabase Postgres connection string; when set, used instead of SQLite |

Never put a Stripe secret key in a `VITE_` variable; the app only links to Stripe-hosted pages.

### Integration keys (`/dashboard/integrations`)

Staff-only page in the booking desk for the server-side keys the API reads at runtime. Values are
stored in the `binatna.settings` table and **win over the same environment variable**, so a key can be
rotated without a redeploy; clearing one falls back to the environment. The API never sends a stored
value back — the page only shows whether one is set and where it comes from, and an empty value
deletes it.

The writable names are the entries in `server/integrations.mjs` (`RESEND_API_KEY`, `EMAIL_FROM`,
`STRIPE_WEBHOOK_SECRET`); add an entry there to expose another integration. `VITE_*` keys cannot live
here: they are compiled into the browser bundle. Values are stored as written, so the database must
stay private — it is the same private, RLS-protected Postgres schema the passes live in.

### Booking desk

`/dashboard` is read-only: requests grouped by departure, each with its quote, paid amount, status
(awaiting payment, paid, underpaid) and every pass with passenger, code and boarded time.
It is gated by `STAFF_PIN`:

- `POST /api/staff/login` checks the PIN and sets an HttpOnly, SameSite=Lax `bn_staff` cookie that
  lasts 12 hours. Sessions are stored (hashed) in the database.
- Wrong PINs are throttled per IP: 8 failures in 10 minutes return `429` until the window passes.
- `POST /api/staff/logout` deletes the session and clears the cookie. `GET /api/staff/requests`
  answers `401` without a session and is never cached.

## Security notes and limits

- A pass code is a capability URL: whoever holds it can view the pass. That is intended for a
  boarding pass, but it means codes should not be posted publicly.
- The staff PIN is shared, not per-person. It gates boarding (`x-staff-pin`) and the booking desk
  (an HttpOnly session cookie); rotating it signs everyone out at once. `/staff` itself is still
  unlisted rather than authenticated, and the driver's PIN is kept in `sessionStorage`.
- Only the staff login is rate limited. The API otherwise runs unthrottled on one SQLite file, and
  staff accounts are a single shared PIN; for more than a couple of coaches a day, put it behind a real host with
  backups, HTTPS and per-user staff accounts.
- Requests do not reserve places; the team confirms availability before sending the payment link.

## Design and data

- The layout borrows from printed coach tickets and station departure boards: a live departure
  board beside the headline, an illustrated horizon strip, full-width ticket strips with
  perforated price stubs, and a dark how-it-works band. Copy, illustrations and trip data are all
  original.
- Tokens live in `src/index.css` as a Tailwind v4 `@theme`: ink `#1B211C`, paper `#F3F0E7`, pine
  `#1E4A3E`, amber `#E7A33A`; Barlow Condensed for display and Barlow for text.
- Trips, prices (€59 / 65 / 35 / 35 / 79), capacities, meeting points and booked-seat counts live in
  `src/data/trips.ts` (display) and `server/trips.mjs` (prices); `npm run test:api` fails if the prices
  drift apart. Sample departures are generated relative to today. Trip IDs: `montserrat`,
  `costa-brava`, `andorra`, `girona`, `pyrenees` (env keys use `_`, e.g. `VITE_STRIPE_LINK_COSTA_BRAVA`).

## Not done yet

- **Place locking** while a request is pending.
- **Resending**: the ticket email goes out once, when the passes are issued; there is no "resend
  my tickets" button yet.
- **Deployment**: the API is a Node process, so it needs a Node host with HTTPS and a public webhook
  URL; the Stripe payment links and webhook endpoint then point at that host.
