import L from "leaflet";

export interface MapCategory {
  slug: string;
  label: string;
  color: string;
}

/** Category colours are shared by markers, legend and filter chips. */
export const mapCategories: MapCategory[] = [
  { slug: "iftar", label: "Iftar", color: "#1F7A5A" },
  { slug: "sehri", label: "Sehri", color: "#3B5BA9" },
  { slug: "food-distribution", label: "Food distribution", color: "#B5651D" },
  { slug: "ration", label: "Ration", color: "#7A4FA0" },
  { slug: "eid-support", label: "Eid support", color: "#C2185B" },
  { slug: "food-rescue", label: "Food rescue", color: "#D97706" },
];

export const surplusListingCategory: MapCategory = { slug: "surplus-listing", label: "Surplus food pickup", color: "#DC2626" };

const fallbackCategory: MapCategory = { slug: "other", label: "Other", color: "#4B5563" };

export function categoryForSlug(slug: string): MapCategory {
  return mapCategories.find((category) => category.slug === slug) ?? fallbackCategory;
}

const iconCache = new Map<string, L.DivIcon>();

export function markerIcon(color: string, selected = false): L.DivIcon {
  const key = `${color}-${selected}`;
  const cached = iconCache.get(key);
  if (cached) return cached;
  const size = selected ? 34 : 28;
  const icon = L.divIcon({
    className: "rc-map-marker",
    html: `<span style="--marker-color:${color};width:${size}px;height:${size}px" aria-hidden="true"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
  iconCache.set(key, icon);
  return icon;
}

/** Google Maps turn-by-turn directions to a public coordinate. */
export function directionsUrl(latitude: number, longitude: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${latitude.toFixed(5)},${longitude.toFixed(5)}`;
}

export const cityCenters: Record<string, [number, number]> = {
  Islamabad: [33.6844, 73.0479],
  Rawalpindi: [33.5651, 73.0169],
  Lahore: [31.5204, 74.3587],
  Karachi: [24.8607, 67.0011],
  Other: [30.3753, 69.3451],
};

export const PAKISTAN_CENTER: [number, number] = [30.6, 70.7];

export function isValidCoordinate(latitude: unknown, longitude: unknown) {
  const lat = Number(latitude);
  const lng = Number(longitude);
  return latitude !== null && latitude !== "" && longitude !== null && longitude !== ""
    && Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
}
