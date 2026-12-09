# Suricate

Bruno's apps for Suricate, all in one Next.js app: [`apps/sandwichs/`](apps/sandwichs/README.md),
live at **https://suricate.vercel.app** (Vercel, deployed on every push to `main`).

- `/` — online sandwich pre-orders, delivered at lunch in Sophia Antipolis.
- `/admin` — Bruno's admin: orders, open days, sandwich menu, **food truck menu**, delivery points,
  settings.
- `/foodtruck` — the food truck's till, on the Android tablet: builds the order and prints the ticket
  on the Bluetooth thermal printer through the RawBT app. Keeps working without network once opened.

```bash
cd apps/sandwichs
npm install
npm run dev     # http://localhost:3000, admin password: admin
```

## Food truck history

Until December 2026 the till was a separate Vite app published on GitHub Pages
(`https://anteloio.github.io/suricate/`), its menu in `src/config.js`, deployed by Bruno with
`GENERER.sh`. It now lives at `/foodtruck` and its menu is edited in `/admin/foodtruck`.
`GENERER.sh` stays in the repo, harmless, in case Bruno runs it out of habit (see `AGENTS.md`).

## Thermal printer (RawBT)

- Install RawBT Printer from the Google Play Store on the tablet.
- Pair the Bluetooth thermal printer in the RawBT app.
- "Imprimer" on `/foodtruck` sends the ticket to RawBT; on a computer a preview tab opens instead.
