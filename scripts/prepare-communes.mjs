// Prepares the commune boundaries used by the app: reads the raw commune
// boundaries (scripts/communes-raw.geojson, sourced from Code for Germany's
// "click_that_hood" open dataset, OSM-derived), adds a slug per commune, and
// writes public/data/communes.geojson.
//
// Listings are not generated here; public/data/listings.json is filled by the
// scraper.
//
// Re-run with: node scripts/prepare-communes.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

export function slugify(name) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function main() {
  const raw = JSON.parse(
    readFileSync(path.join(root, "scripts/communes-raw.geojson"), "utf-8")
  );

  const seenSlugs = new Map();
  raw.features.forEach((f) => {
    const name = f.properties.name;
    let slug = slugify(name);
    if (seenSlugs.has(slug)) {
      const n = seenSlugs.get(slug) + 1;
      seenSlugs.set(slug, n);
      slug = `${slug}-${n}`;
    } else {
      seenSlugs.set(slug, 1);
    }
    f.properties = { name, slug };
  });

  writeFileSync(
    path.join(root, "public/data/communes.geojson"),
    JSON.stringify(raw)
  );

  console.log(`Wrote ${raw.features.length} communes.`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
