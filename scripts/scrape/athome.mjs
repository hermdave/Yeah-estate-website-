// athome.lu adapter. Each search result page embeds its results as JSON in
// `window.__INITIAL_STATE__` (20 per page, `?page=N`, at most 500 pages per
// search), including exact coordinates, so no detail pages are fetched.
// robots.txt allows /en/buy/<category>?page=N; it disallows /search/,
// /annonce/ and /offer/, which this adapter never requests.

const ORIGIN = "https://www.athome.lu";
const PHOTO_BASE = "https://i1.static.athome.eu//images/annonces2/image_/";
const PHOTO_SIZE = "600x315";
const MAX_SITE_PAGES = 500;

export const SOURCE = "athome.lu";

/** Residential "buy" categories, as athome names them in its URLs. */
export const DEFAULT_CATEGORIES = ["apartment", "house"];

export function searchUrl(category, page) {
  const base = `${ORIGIN}/en/buy/${category}`;
  return page > 1 ? `${base}?page=${page}` : base;
}

export function extractState(html) {
  const marker = "window.__INITIAL_STATE__=";
  const start = html.indexOf(marker);
  if (start < 0) throw new Error("athome: __INITIAL_STATE__ not found");
  const end = html.indexOf("</script>", start);
  const raw = html
    .slice(start + marker.length, end)
    .trim()
    .replace(/;$/, "")
    // The blob is a JS literal, not strict JSON: `undefined` can appear.
    .replace(/\bundefined\b/g, "null");
  return JSON.parse(raw);
}

/**
 * Yields raw athome listing objects for a category, page by page.
 * @param {import('./http.mjs').HttpClient} http
 */
export async function* crawlCategory(http, category, maxPages) {
  const limit = Math.min(maxPages, MAX_SITE_PAGES);
  for (let page = 1; page <= limit; page++) {
    const state = extractState(await http.getText(searchUrl(category, page)));
    const search = state.search ?? {};
    const items = search.list ?? [];
    const totalPages = search.paginator?.totalPages ?? 1;
    if (page === 1) {
      console.log(
        `  ${category}: ${search.total ?? "?"} results on the site, ` +
          `reading up to ${Math.min(limit, totalPages)} pages`
      );
    }
    yield* items;
    if (items.length === 0 || page >= totalPages) break;
  }
}

const num = (v) => {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : null;
};
const positive = (v) => {
  const n = num(v);
  return n != null && n > 0 ? n : null;
};
const text = (v) => {
  // Some agency-entered fields carry stray backslash escapes (d\'Esch).
  const s = typeof v === "string" ? v.replace(/\\(['"])/g, "$1").trim() : "";
  return s && s !== "NC" ? s : null;
};

const TYPE_RENAMES = { Terraced: "Terraced house" };
function typeLabel(item) {
  const label =
    text(item.immotype?.label) ?? text(item.propertySubType) ?? "Property";
  return TYPE_RENAMES[label] ?? label;
}

/**
 * Maps an athome listing onto the app's Listing shape, minus the commune
 * fields (filled in by the caller). Returns null for entries the map can't
 * show: no price (new-build projects that only list a price range for their
 * units), no coordinates, or sold.
 */
export function normalize(item, scrapedAt) {
  const price = positive(item.price ?? item.transaction?.price?.value);
  const lat = num(item.geo?.lat);
  const lng = num(item.geo?.lon);
  if (!price || lat == null || lng == null) return null;
  if (item.isSoldProperty || item.hasConfidentialPrice) return null;

  const livingArea = positive(item.propertySurface);
  const pricePerSqm =
    positive(item.transaction?.prix_m2_calculated) ??
    (livingArea ? price / livingArea : null);
  const year = positive(item.buildingYear);
  const energy = text(item.energy?.lu_energy_class ?? item.energyClass);
  const street = text(item.display_address);
  const city = text(item.geo?.cityName);
  const description =
    text(item.descriptions?.en) ??
    text(typeof item.description === "string" ? item.description : null) ??
    text(item.description?.en) ??
    text(item.description?.fr) ??
    "";
  const permalink = item.meta?.permalink?.en ?? item.meta?.permalink?.fr;

  return {
    id: `athome-${item.id}`,
    source: SOURCE,
    url: permalink ? `${ORIGIN}/en${permalink}` : `${ORIGIN}/en/buy`,
    type: typeLabel(item),
    city,
    price,
    pricePerSqm: pricePerSqm ? Math.round(pricePerSqm) : null,
    livingArea: livingArea ? Math.round(livingArea) : null,
    landArea: positive(item.characteristic?.ground_surface),
    // 0 is how athome records "not given" for bedrooms/bathrooms on most
    // listings, except studios, which genuinely have no separate bedroom.
    bedrooms: positive(item.bedroomsCount) ?? (/studio/i.test(item.immotype?.label ?? "") ? 0 : null),
    bathrooms: positive(item.bathroomsCount),
    yearBuilt: year && year >= 1500 && year <= 2100 ? year : null,
    energyClass: energy,
    address: [street, city].filter(Boolean).join(", ") || null,
    listedDate: null, // not exposed on result pages
    scrapedAt,
    lat,
    lng,
    description,
    photos: (item.media?.items ?? [])
      .filter((m) => m.type === "photo" && m.uri)
      .map((m) =>
        PHOTO_BASE + m.uri.replace(/\.(\w+)$/, `_${PHOTO_SIZE}.$1`)
      ),
  };
}
