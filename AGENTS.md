# AGENTS.md

## Context

- **Bruno** owns the food truck **Suricate** and is the only person who uses these apps (with
  his customers on the sandwich site).
- The UI and all customer/staff-facing text are in **French**.

## Keep the docs up to date

When you hit a problem and find a workaround (a tool that's missing, a command that misbehaves, a
step a doc gets wrong), write it down in the same change: in the AGENTS.md, README, runbook
(`apps/sandwichs/docs/`) or skill that covers it. The next agent should not have to find it again.

## Layout

```
apps/sandwichs/   The one app (Next.js, Vercel), see its README.md and AGENTS.md:
                  - /          sandwich pre-orders with delivery (customers)
                  - /admin     Bruno's admin: orders, days, sandwich menu, food truck menu, settings
                  - /foodtruck the food truck's till (Android tablet, tickets printed by RawBT)
GENERER.sh        Bruno's old deploy script, now a no-op (see below)
package.json      Root: no dependencies; `deploy` only prints that GENERER.sh is no longer needed
```

The food truck used to be a separate Vite app published on GitHub Pages, with its menu in
`src/config.js` edited by hand and deployed by `GENERER.sh` from Bruno's Mac. Since December 2026
it lives in the sandwich app: the menu is in the database and Bruno edits it in `/admin/foodtruck`.

## Bruno's Mac and GENERER.sh

Bruno may still run `GENERER.sh` out of habit. It runs, from the repo root:
`git pull && npm install && npm run deploy && git add . && git commit && git push`.

- Keep it harmless: the root `package.json` must keep a `deploy` script (it only prints a message)
  and have no dependencies, with its tiny `package-lock.json` committed so `npm install` changes
  nothing.
- Avoid editing `GENERER.sh`: `git pull` rewrites it while bash is still executing it.
- Don't add anything to the repo that `git add .` would commit by accident (build caches, `.env`).
