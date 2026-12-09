# LuxHomes — Luxembourg real estate map

An interactive map of Luxembourg's communes. Click a commune to zoom in and
see property listings plotted on the map; click a listing to see its details
(price, size, bedrooms, etc.).

Listings are real, scraped from [athome.lu](https://www.athome.lu) for
private use — see [Listings](#listings). The scraped data is kept out of git
because this repository is public, and the site is meant to be run locally,
not published.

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
npm run scrape
npm run dev
```

Open http://localhost:3000. `npm run scrape` fills
`public/data/listings.json` (about 3 minutes with the defaults); without it
the map shows no listings.

`npm run build` produces a static `out/` folder (`output: 'export'` in
`next.config.ts`), which you can open locally with any static file server.

## Keeping it private

The site holds data scraped from athome.lu, so it isn't deployed anywhere:
the old GitHub Pages workflow has been removed, and
`public/data/listings.json` is git-ignored so the data never lands in this
(public) repository. If you previously enabled GitHub Pages for this repo,
turn it off under **Settings → Pages**, or make the repository private under
**Settings → General → Danger Zone**. Don't host the build anywhere public.

## Project structure

- `src/app/page.tsx` — country-level map (all communes)
- `src/app/commune/[slug]/` — per-commune map + listing list/detail panel
- `src/components/CommuneOverviewMap.tsx` — MapLibre map of commune polygons
- `src/components/CommuneDetailMap.tsx` — MapLibre map of listings within one commune
- `src/components/ListingPanel.tsx` — listing detail panel
- `src/lib/data.ts` — reads the static JSON/GeoJSON data files (server-side)
- `public/data/communes.geojson` — commune boundaries + `slug`/`name`
- `public/data/listings.json` — scraped listings (git-ignored; created by `npm run scrape`)
- `scripts/scrape-listings.mjs` — the scraper (see [Listings](#listings))
- `scripts/scrape/` — polite HTTP client (robots.txt, delays, cache) and the athome.lu adapter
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

```bash
npm run scrape                       # apartments + houses, 25 pages each
npm run scrape -- --max-pages 100    # more listings (site max 500 pages)
npm run scrape -- --categories apartment,house,land
npm run scrape -- --cache-hours 0    # ignore cached pages and re-fetch
```

The scraper reads athome.lu's "buy" result pages. Each page embeds its 20
results as JSON (`window.__INITIAL_STATE__`), including exact coordinates, so
no per-listing pages are fetched. Each listing is placed in its commune with
a point-in-polygon test against `communes.geojson`; listings outside
Luxembourg (athome also covers France, Germany and Belgium), sold listings
and new-build projects that only show a price range are skipped. Details
athome doesn't give (often bathrooms, year built, plot size) are left blank,
and the listing date isn't available on result pages.

It behaves politely: it obeys each site's `robots.txt` (refusing any URL it
disallows and honouring `Crawl-delay`), waits at least 2 seconds between
requests, identifies itself with its own user-agent, backs off on HTTP 429/5xx,
and caches pages in `scripts/.cache/` (git-ignored) for 12 hours so re-runs
don't hit the site again.

Other portals:

- **immotop.lu** blocks automated access with a captcha (DataDome), so it
  isn't scraped.
- **wortimmo.lu** is reachable, but its pages give no coordinates, only the
  town — listings could only be placed approximately (e.g. at the town's
  centre). Its robots.txt also disallows its `/en/property/` pages and its
  `?searchPageNumber=` pagination. Not added yet.

## Known limitations / next steps

- Only athome.lu is scraped (see above); listings carry no listing date.
- Listings in the same building share coordinates, so their markers overlap.
- Commune boundaries are ~2015-era (see above).
- No search/filtering (by price, bedrooms, type) on the listings yet.
- No automated tests.
