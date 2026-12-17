# Suricate · Sandwichs

Online sandwich pre-orders for Bruno, delivered at lunch to fixed delivery points.
Customers order before the cutoff (10h by default), at most 3 days ahead, for the days Bruno opens and pay online (SumUp)
when they order.

- **Customer site** `/`: menu with a +/− counter on every item (Uber Eats style); the formule
  (any sandwich + drink at the formule price) is applied automatically, as many times as it saves
  money, by `priceCart` in `src/lib/cart.ts` (same greedy rule as the food truck's
  till, `src/lib/foodtruck.ts`, recomputed by the server on every order). Then first name,
  phone, a delivery point picked from a list, then payment. Confirmation page `/commande/<code>`.
  When no delivery day is currently open, a "Voir le menu" button still lets customers browse the
  read-only menu.
- **Order numbers** (`src/lib/order-number.ts`): delivery day + sequence of that day,
  `20261127-001`, given when the order is paid (no gaps in Bruno's list). URLs and "Mes commandes"
  keep the random 5-character `code`, so nobody can browse other people's orders.
- **Online payment (SumUp Hosted Checkout)**, in `src/lib/sumup.ts`: the order is saved as
  `a_payer`, the customer pays on SumUp's page (card, Apple Pay, Google Pay) and comes back to
  `/commande/<code>`. That page and the webhook `/api/sumup/webhook` ask SumUp for the checkout
  status; once `PAID` the order becomes `confirmee`. Bruno's admin never shows unpaid orders. A
  cancelled order is not refunded automatically: Bruno refunds it in SumUp. Without
  `SUMUP_API_KEY` (local, e2e, demo) payments are simulated and always succeed. Runbook: `docs/sumup.md`.
- **Mes commandes** `/mes-commandes`: the codes of the orders placed on a phone are kept in its
  localStorage (`src/lib/order-history.ts`); the page asks `POST /api/commandes/historique` for
  the current state of those codes only (no accounts, no listing of other orders). While a
  confirmed order is upcoming, a green banner at the top of `/` also links straight to its
  confirmation page `/commande/<code>`.
- **Delivery points** live in the `delivery_points` table and Bruno edits them in `/admin/livraison` (name, address, optional Google Maps link pasted by hand; no Google API). A point is never deleted, only made inactive: orders keep its id. The admin's Maps link is the pasted one, else a search of the address.
- **Bruno's area** `/admin` (password): orders per day with production totals and payment
  breakdown, "Livrée" button (marks the order delivered, then opens WhatsApp on Bruno's phone
  with a ready-to-send message to the customer, via a wa.me link; see `src/lib/whatsapp.ts`), days to open, menu editor, delivery points, settings (cutoff, delivery window, formule price).
- **QR code**: `/qr` is the bare PNG pointing to the production site (`src/lib/site-url.ts`);
  `/qr/affiche` is a portrait poster (logo, QR, cutoff, address). The admin page `/admin/qr`
  shows the poster with a "Partager" button that opens the phone's share sheet; the button is
  hidden where the browser can't share files (a computer).
- **Food truck till** `/foodtruck` (admin login; after the login it comes back to the till): the
  point of sale of Bruno's burger food truck, on an Android tablet. Tap items, untick ingredients,
  pick the payment (CB, TR, Espèces), optional 10% off, "Imprimer" prints the ticket on the
  Bluetooth thermal printer through the RawBT app (on a computer: a preview tab). The formule
  (burger + accompagnement + boisson) applies by itself when it lowers the price. Its menu is the
  `foodtruck_items` table and the formule price `settings.foodtruck_formula_price_cents`, edited in
  `/admin/foodtruck` (names and ingredients: 16 characters max, to fit the ticket). Nothing is saved:
  the ticket is the record. Once loaded it never reloads or calls the server, and it opens with no
  network too (Bruno turns the 4G off to save battery): `public/foodtruck-sw.js` keeps the page,
  with the menu it last had, and its files. "Hors ligne" shows when there is no network. Tapping the logo, like "Nouvelle
  commande", clears the order. The menu is fresh each time the page opens. It is an installable app too, "Suricate Caisse"
  (`public/foodtruck-app/manifest.webmanifest`, scope `/foodtruck`).
- **Two installable apps**, same icon, separate manifests and service workers, and each its own banner
  (Android/Chrome: one tap; iPhone Safari: explains Share → home screen) and dismissal key:
  - **Suricate Pro** (Bruno): `/admin`, manifest `public/admin-app/manifest.webmanifest` (scope `/admin`),
    service worker `public/admin-sw.js`.
  - **Suricate** (customers, to order): opens on `/`, manifest `public/client-app/manifest.webmanifest`
    (scope `/`), service worker `public/client-sw.js`. The banner shows on the menu and "Mes commandes".
  - The shared banner is `src/components/install-banner.tsx`; both service workers cache nothing.

Stack: Next.js 16 (App Router) · TypeScript · Tailwind 4 · Drizzle ORM · Postgres
(Neon in production, embedded PGlite locally). Hosted on Vercel.

## Local development

```bash
cd apps/sandwichs
npm install
npm run dev          # http://localhost:3000, admin password: admin
```

No setup needed: the database lives in `.data/` (delete the folder to start over). See
`.env.example` for optional variables.

```bash
npm test             # unit tests (pricing, cutoff/timezone, delivery points, WhatsApp link)
npm run typecheck
npm run lint
BASE_URL=http://localhost:3000 node e2e/smoke.mjs   # full flow in local Chrome
npm run shots                                    # full flow + PNG screenshots in .data/shots/
npm run demo -- 9                                # film scene 9 as .data/demo/09-….mp4 (no args: all)
```

## Database changes

Edit `src/lib/db/schema.ts`, then `npm run db:generate` to create a SQL migration in `drizzle/`.
Migrations run automatically before `next dev` and `next build` (so on every Vercel deploy).
On an empty database the initial menu (`src/lib/db/seed.ts`) and default settings are inserted.

## Deployment (Vercel)

Live at **https://suricate.vercel.app** (Vercel team `mdless`, project `suricate`, functions in
`fra1`).

- Project root directory: `apps/sandwichs`. `vercel.json` skips builds when a commit doesn't
  touch this folder. "Ignored Build Step" is set to "Only build production" in the project settings
  (no preview deployments).
- Database: Neon project `suricate-sandwichs` (`aws-eu-central-1`, Frankfurt), pooled
  connection string in the `DATABASE_URL` production variable. Migrations run at build time.
- Environment variables (production): `DATABASE_URL`, `ADMIN_PASSWORD`, `SESSION_SECRET`,
  `SUMUP_API_KEY` (key « web app » of the SURICATE merchant; 1Password: "SumUp API - Suricate"),
  `SUMUP_MERCHANT_CODE` (`M5TTP964`).
  (`RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `SITE_URL` are no longer used.)
- Deploy by hand from the repo root (already linked in `.vercel/`): `vercel deploy --prod`.
  Once the Vercel GitHub app has access to the repo, `vercel git connect` makes every push
  to `main` deploy automatically.
