# Serving the dashboard at hrishikayshap.com/aipolicy

The dashboard's pages are hash routes (`#/legislation`, `#/state/MI/...`). Local builds use relative asset paths
(`base: './'` in `vite.config.js`); the Vercel build uses `--base=/aipolicy/` (the `buildCommand` in `vercel.json`),
because hrishikayshap.com is a Next.js site, and Next.js drops the trailing slash from `/aipolicy/`, which would
break relative paths. With `/aipolicy/` paths the same Vercel build works at the project's own address and behind
hrishikayshap.com/aipolicy. Only the address changes; the design
and the site stay exactly the same. The dashboard's own Vercel project (`ai-policy-dashboard`) also answers at
`/aipolicy/` (see `vercel.json`: `/aipolicy` redirects to `/aipolicy/`, and `/aipolicy/...` serves the site).

Which step you need depends on what `hrishikayshap.com` shows today.

## A. hrishikayshap.com already shows another site (another Vercel project)

Done for hrishikayshap.com: the website repository (Abercrombie35/v0-hrishikayshap-website, a Next.js app) has
these rules in `next.config.mjs` (`async rewrites()`). For another site, add these rules to **that** project's
`vercel.json` (keep its other settings; put them before any catch-all rewrite such as `"/(.*)" -> "/index.html"`),
then redeploy that project:

```json
{
  "redirects": [
    { "source": "/aipolicy", "destination": "/aipolicy/", "permanent": false }
  ],
  "rewrites": [
    { "source": "/aipolicy/", "destination": "https://DASHBOARD-DOMAIN/aipolicy/" },
    { "source": "/aipolicy/:path*", "destination": "https://DASHBOARD-DOMAIN/aipolicy/:path*" }
  ]
}
```

Replace `DASHBOARD-DOMAIN` with the dashboard's production domain, shown in Vercel under ai-policy-dashboard >
Settings > Domains (usually `ai-policy-dashboard-abercrombie35s-projects.vercel.app`). If that other site is a
Next.js app, put the same rules in `next.config.js` (`async redirects()` and `async rewrites()`).

The visitor's address bar stays on `hrishikayshap.com/aipolicy/`; Vercel fetches the dashboard behind the scenes.

## B. hrishikayshap.com is not used by any site yet

In Vercel, open the ai-policy-dashboard project > Settings > Domains and add `hrishikayshap.com` (and
`www.hrishikayshap.com` if you want it). The dashboard then answers at `hrishikayshap.com/aipolicy/`. It will also
answer at the bare domain; if you would rather send the bare domain to `/aipolicy/`, add a redirect for that host.

## Checking it

Open `https://hrishikayshap.com/aipolicy/`, then a race (for example `#/state/MI/mi-senate-2026`), a subpage with
the party filter (`#/legislation?party=democratic`) and the Data page. The footer shows the same version as the
dashboard's own address. The existing Vercel address and the GitHub Pages copy keep working unchanged.
