# Binatna · binatnaa.com

Group trips from Barcelona for the Arab community in Spain. Arabic (RTL), Spanish and French.

**Stack:** Next.js 16 + Payload CMS 3 (admin at `/admin`) + Postgres (Supabase) + Vercel.

## What the team manages alone (in `/admin`)
- **Trips:** photos, video, hour-by-hour program, pickup points and times, price, seats, what's included, SEO. Every text field has an AR / ES / FR switch at the top of the page.
- **Bookings:** every traveller, status (to call / confirmed / paid / cancelled), amount paid. Staff can also add a booking taken on WhatsApp.
- **Waitlist**, FAQs, testimonials, team, gallery (tick "show in gallery" on a photo), legal pages, settings (hero video, WhatsApp, socials, company CIF/address, pixel IDs, payment options).
- Dashboard: each upcoming trip with seats booked, paid, still to collect, and an **Excel** download.

## How booking works
Trip → number of people → name + phone of each → pickup point → payment.
- **Card / Bizum (Redsys):** the booking is paid only when Redsys confirms it to `/api/redsys/notify` (signed). Nothing is ever issued without that.
- **Book now, pay later:** seats are held, status "to call"; the confirmations manager calls the customer.
- Seats left = capacity − real bookings (an unfinished online payment holds seats for 30 min).
- When a trip is full, the page shows a waitlist form.
- Confirmation by email (Resend) and WhatsApp (Cloud API template), in the customer's language. Team gets a copy at `TEAM_EMAIL`.

## Run locally
```
cp .env.example .env   # set DATABASE_URL (any Postgres) and PAYLOAD_SECRET
npm install
npm run dev            # http://localhost:3000  ·  admin: /admin (create the first user)
SEED_PUBLISH=1 npm run seed   # sample content (trips published, for preview only)
```

## Deploy (Vercel)
`vercel.json` runs `payload migrate` then `next build`. Set the env vars from `.env.example` in Vercel, add the domain binatnaa.com, then run `npm run seed` once against the production DB (trips stay drafts) and create the first admin user at `/admin`.

When the schema changes: `npm run payload migrate:create <name>` and commit the file in `src/migrations`.

## Ready for later
`services` collection + "show services page" switch in Settings; bookings already store phone/email per customer so accounts and loyalty points can be added on top.
