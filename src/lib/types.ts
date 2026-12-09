export type Listing = {
  id: string;
  /** Which portal the listing was scraped from, e.g. "athome.lu". */
  source: string;
  /** Link to the original listing on the source site. */
  url: string;
  communeSlug: string;
  communeName: string;
  title: string;
  type: string;
  price: number;
  // Real listings often omit some details, so these may be null.
  pricePerSqm: number | null;
  livingArea: number | null;
  landArea: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  yearBuilt: number | null;
  energyClass: string | null;
  address: string | null;
  listedDate: string | null;
  /** When the scraper last saw this listing (ISO date). */
  scrapedAt: string;
  lat: number;
  lng: number;
  description: string;
  photos: string[];
};

export type CommuneProperties = {
  name: string;
  slug: string;
};

export type CommuneFeature = GeoJSON.Feature<
  GeoJSON.Polygon | GeoJSON.MultiPolygon,
  CommuneProperties
>;

export type CommuneFeatureCollection = GeoJSON.FeatureCollection<
  GeoJSON.Polygon | GeoJSON.MultiPolygon,
  CommuneProperties
>;
