// Scrapes real listings and writes public/data/listings.json.
//
// Currently scrapes athome.lu (see scripts/scrape/athome.mjs for why the
// other portals aren't included). Each listing is placed in its commune with
// a point-in-polygon test against public/data/communes.geojson; listings
// outside Luxembourg (athome also lists France, Germany and Belgium) are
// dropped.
//
// Usage:
//   node scripts/scrape-listings.mjs [--max-pages N] [--categories a,b]
//                                    [--cache-hours H]
//
// --max-pages    result pages per category (20 listings each; default 25,
//                site maximum 500)
// --categories   athome "buy" categories (default: apartment,house)
// --cache-hours  reuse pages fetched within this many hours (default 12)
//
// The run waits at least 2 seconds between requests (longer if robots.txt
// asks), so the default run of 50 pages takes about two minutes.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import * as turf from "@turf/turf";
import { HttpClient } from "./scrape/http.mjs";
import * as athome from "./scrape/athome.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const { values: args } = parseArgs({
  options: {
    "max-pages": { type: "string", default: "25" },
    categories: { type: "string", default: athome.DEFAULT_CATEGORIES.join(",") },
    "cache-hours": { type: "string", default: "12" },
  },
});
const maxPages = Number(args["max-pages"]);
const categories = args.categories.split(",").map((s) => s.trim()).filter(Boolean);
const cacheHours = Number(args["cache-hours"]);
if (!Number.isInteger(maxPages) || maxPages < 1) {
  throw new Error("--max-pages must be a positive whole number");
}
if (!Number.isFinite(cacheHours) || cacheHours < 0) {
  throw new Error("--cache-hours must be zero or more");
}

function loadCommuneIndex() {
  const geo = JSON.parse(
    readFileSync(path.join(root, "public/data/communes.geojson"), "utf-8")
  );
  return geo.features.map((f) => ({ feature: f, bbox: turf.bbox(f) }));
}

function findCommune(index, lng, lat) {
  const pt = turf.point([lng, lat]);
  for (const { feature, bbox } of index) {
    if (lng < bbox[0] || lng > bbox[2] || lat < bbox[1] || lat > bbox[3]) continue;
    if (turf.booleanPointInPolygon(pt, feature)) return feature.properties;
  }
  return null;
}

async function main() {
  const http = new HttpClient({
    cacheDir: path.join(root, "scripts/.cache"),
    cacheTtlMs: cacheHours * 3_600_000,
  });
  const communes = loadCommuneIndex();
  const scrapedAt = new Date().toISOString().slice(0, 10);

  const byId = new Map();
  const skipped = { incomplete: 0, outsideLuxembourg: 0 };

  console.log(`Scraping ${athome.SOURCE} (${categories.join(", ")})`);
  for (const category of categories) {
    try {
      for await (const item of athome.crawlCategory(http, category, maxPages)) {
        const base = athome.normalize(item, scrapedAt);
        if (!base) {
          skipped.incomplete++;
          continue;
        }
        const commune = findCommune(communes, base.lng, base.lat);
        if (!commune) {
          skipped.outsideLuxembourg++;
          continue;
        }
        const { city, ...rest } = base;
        // Prefer the locality (e.g. "Luxembourg-Cessange") when it adds
        // something beyond the commune name.
        const where = city && city !== commune.name ? city : commune.name;
        byId.set(base.id, {
          ...rest,
          communeSlug: commune.slug,
          communeName: commune.name,
          title: `${base.type} in ${where}`,
        });
      }
    } catch (err) {
      // Keep what we have from other categories, but make the failure loud.
      console.error(`  ${category}: stopped early — ${err.message}`);
      process.exitCode = 1;
    }
  }

  const listings = [...byId.values()].sort((a, b) =>
    a.communeSlug.localeCompare(b.communeSlug) || a.price - b.price
  );

  if (listings.length === 0) {
    console.error("No listings scraped; leaving listings.json unchanged.");
    process.exitCode = 1;
    return;
  }

  writeFileSync(
    path.join(root, "public/data/listings.json"),
    JSON.stringify(listings)
  );
  const communeCount = new Set(listings.map((l) => l.communeSlug)).size;
  console.log(
    `Wrote ${listings.length} listings in ${communeCount} communes ` +
      `(skipped ${skipped.outsideLuxembourg} outside Luxembourg, ` +
      `${skipped.incomplete} without a price or location). ` +
      `Requests: ${http.stats.network} network, ${http.stats.cached} cached.`
  );
}

await main();
