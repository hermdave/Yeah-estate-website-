"use client";

import type { Listing } from "@/lib/types";
import { formatListedDate, formatPrice } from "@/lib/format";

type Props = {
  listing: Listing | null;
  onClose: () => void;
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-slate-50 px-3 py-2">
      <span className="text-xs text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-900">{value}</span>
    </div>
  );
}

export default function ListingPanel({ listing, onClose }: Props) {
  if (!listing) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center text-slate-400">
        <p className="text-sm">
          Select a listing on the map to see its details here.
        </p>
      </div>
    );
  }

  // Only show the details the source listing actually provided.
  const stats: { label: string; value: string }[] = [
    { label: "Type", value: listing.type },
  ];
  if (listing.livingArea != null)
    stats.push({ label: "Living area", value: `${listing.livingArea} m²` });
  if (listing.bedrooms != null)
    stats.push({ label: "Bedrooms", value: String(listing.bedrooms) });
  if (listing.bathrooms != null)
    stats.push({ label: "Bathrooms", value: String(listing.bathrooms) });
  if (listing.landArea != null)
    stats.push({ label: "Plot size", value: `${listing.landArea} m²` });
  if (listing.yearBuilt != null)
    stats.push({ label: "Year built", value: String(listing.yearBuilt) });
  if (listing.energyClass)
    stats.push({ label: "Energy class", value: listing.energyClass });

  const subline = [
    listing.pricePerSqm != null &&
      `€${listing.pricePerSqm.toLocaleString("en-LU")} / m²`,
    listing.listedDate && formatListedDate(listing.listedDate),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex items-start justify-between gap-3 border-b border-slate-200 p-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {listing.title}
          </h2>
          {listing.address && (
            <p className="text-sm text-slate-500">{listing.address}</p>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close listing details"
          className="shrink-0 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
        >
          ✕
        </button>
      </div>

      {listing.photos[0] && (
        // Remote photo from the source site; next/image can't optimize it
        // under a static export.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={listing.photos[0]}
          alt={listing.title}
          className="aspect-[4/3] w-full object-cover"
          loading="lazy"
          referrerPolicy="no-referrer"
          // Hide rather than show a broken image if the photo can't load.
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      )}

      <div className="flex flex-col gap-4 p-4">
        <div>
          <div className="text-2xl font-bold text-blue-900">
            {formatPrice(listing.price)}
          </div>
          {subline && <div className="text-xs text-slate-500">{subline}</div>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {stats.map((s) => (
            <Stat key={s.label} label={s.label} value={s.value} />
          ))}
        </div>

        {listing.description && (
          <div>
            <h3 className="mb-1 text-sm font-semibold text-slate-900">
              Description
            </h3>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {listing.description}
            </p>
          </div>
        )}

        <a
          href={listing.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-lg bg-blue-900 px-3 py-2 text-center text-sm font-medium text-white hover:bg-blue-800"
        >
          View on {listing.source} ↗
        </a>
      </div>
    </div>
  );
}
