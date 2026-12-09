# LuxHomes — Luxembourg real estate map

An interactive map of Luxembourg's communes. Click a commune to zoom in and
see property listings plotted on the map; click a listing to see its details
(price, size, bedrooms, etc.).

The mock listings have been removed. Real listings will come from a scraper
of the Luxembourg portals (athome.lu, immotop.lu, wortimmo.lu), which is not
written yet — see [Listings](#listings) below. Until then the map has no
listings.

## Stack

- [Next.js](https://nextjs.org) (App Router, static export) + TypeScript + Tailwind CSS
- [MapLibre GL JS](https://maplibre.org/) for the interactive maps, using free
  [OpenFreeMap](https://openfreemap.org) vector tiles (no API key required)
- Commune boundaries sourced from Code for Germany's
  [`click_that_hood`](https://github.com/codeforgermany/click_that_hood) dataset
  (OpenStreetMap-derived, ODbL), simplified with [mapshaper](https://mapshaper.org)

No backend/database — it's a fully static site.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

To produce the deployable static site:

```bash
npm run build
```

This outputs a static `out/` folder (`output: 'export'` in `next.config.ts`)
that can be hosted on GitHub Pages, Netlify, Vercel, S3, or any static file
host.

## Deployment

`.github/workflows/deploy-pages.yml` builds and deploys the site to GitHub
Pages automatically on every push to this branch. One-time setup (repo
owner only): **Settings → Pages → Source: "GitHub Actions"**. After that the
site is live at `https://<owner>.github.io/<repo>/` and redeploys on every
push — check the **Actions** tab for build status/logs.

GitHub Pages serves the site from a `/<repo-name>/` sub-path rather than a
domain root, so the workflow builds with `NEXT_PUBLIC_BASE_PATH` set
accordingly (wired into `next.config.ts`'s `basePath`/`assetPrefix`, and into
the MapLibre worker URL in `src/lib/map.ts` — see the comment there for why
that's needed). Deploying elsewhere (Vercel, Netlify, a custom domain) that
serves from the root doesn't need this — just leave `NEXT_PUBLIC_BASE_PATH`
unset and run `npm run build` as normal.

## Project structure

- `src/app/page.tsx` — country-level map (all communes)
- `src/app/commune/[slug]/` — per-commune map + listing list/detail panel
- `src/components/CommuneOverviewMap.tsx` — MapLibre map of commune polygons
- `src/components/CommuneDetailMap.tsx` — MapLibre map of listings within one commune
- `src/components/ListingPanel.tsx` — listing detail panel
- `src/lib/data.ts` — reads the static JSON/GeoJSON data files (server-side)
- `public/data/communes.geojson` — commune boundaries + `slug`/`name`
- `public/data/listings.json` — listings (empty until the scraper runs)
- `scripts/prepare-communes.mjs` — regenerates `communes.geojson` (see below)

### Regenerating commune data

```bash
npm run prepare-communes
```

This slugifies commune names and writes `public/data/communes.geojson`.

### Swapping the map style

`src/lib/map.ts` exports `MAP_STYLE_URL`, overridable via the
`NEXT_PUBLIC_MAP_STYLE_URL` env var — useful if you want to switch to a
MapTiler/Mapbox style (with your own API key) for production traffic
instead of the free OpenFreeMap tiles.

## Data

### Commune boundaries

Real boundaries, from OpenStreetMap (via `click_that_hood`), dated ~2015 —
Luxembourg has merged a handful of communes since then (e.g.
Boevange-sur-Attert → Helperknapp), so a few names/borders are stale. Good
enough for an MVP; refresh from Luxembourg's official
[geoportal open data](https://data.public.lu) (ACT/LIMADM dataset) when
accuracy matters.

### Listings

Listings are meant to be scraped from the Luxembourg portals for private,
unpublished use. The scraper isn't written yet: the cloud environment it was
being built in blocks those sites, so their page structure couldn't be
checked. Plan:

- one adapter per portal that reads the listing data each search page embeds,
  follows pagination, and maps it onto the `Listing` type in
  `src/lib/types.ts` (including `source`, `url` and `photos`);
- check each site's `robots.txt`, wait between requests, and cache pages;
- assign each listing to a commune with a point-in-polygon test against
  `communes.geojson` (`@turf/turf` is already a dependency).

Keep the site private while it holds scraped data: the GitHub Pages workflow
in `.github/workflows/deploy-pages.yml` would publish it.

## Known limitations / next steps

- No listings until the scraper exists (see above).
- Commune boundaries are ~2015-era (see above).
- No search/filtering (by price, bedrooms, type) on the listings yet.
- No automated tests.
