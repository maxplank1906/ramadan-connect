import { useEffect, useState } from "react";
import L from "leaflet";
import { LocateFixed } from "lucide-react";
import { useMap } from "react-leaflet";
import type { MapCategory } from "./mapCategories";

/** Fits the map to the given points whenever the set of points changes. */
export function FitToPoints({ points, maxZoom = 13 }: { points: [number, number][]; maxZoom?: number }) {
  const map = useMap();
  const key = points.map((point) => point.join(",")).join("|");
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) {
      map.setView(points[0], Math.min(maxZoom, 13));
      return;
    }
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom });
  }, [key, map, maxZoom]);
  return null;
}

/** Centres the map on the visitor's position. The position is never stored or sent anywhere. */
export function LocateMeButton({ onLocated }: { onLocated?: (position: [number, number]) => void }) {
  const map = useMap();
  const [state, setState] = useState<"idle" | "locating" | "denied" | "unavailable">("idle");

  function locate() {
    if (!("geolocation" in navigator)) { setState("unavailable"); return; }
    setState("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point: [number, number] = [position.coords.latitude, position.coords.longitude];
        map.setView(point, 13);
        onLocated?.(point);
        setState("idle");
      },
      (error) => setState(error.code === error.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  }

  return (
    <div className="leaflet-top leaflet-right">
      <div className="leaflet-control flex flex-col items-end gap-1">
        <button
          aria-label="Show my location"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-forest/20 bg-white px-3 text-xs font-semibold text-forest shadow-soft hover:bg-cream focus-visible:outline-2 focus-visible:outline-forest-secondary"
          disabled={state === "locating"}
          onClick={(event) => { event.stopPropagation(); locate(); }}
          type="button"
        >
          <LocateFixed aria-hidden="true" size={15} /> {state === "locating" ? "Locating..." : "My location"}
        </button>
        {state === "denied" ? <p className="max-w-48 rounded bg-white px-2 py-1 text-[11px] text-red-800 shadow-soft" role="status">Location permission was denied. You can still pan the map.</p> : null}
        {state === "unavailable" ? <p className="max-w-48 rounded bg-white px-2 py-1 text-[11px] text-red-800 shadow-soft" role="status">Your location is unavailable right now.</p> : null}
      </div>
    </div>
  );
}

export function MapLegend({ categories }: { categories: MapCategory[] }) {
  if (!categories.length) return null;
  return (
    <ul aria-label="Map legend" className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink/75">
      {categories.map((category) => (
        <li className="inline-flex items-center gap-1.5" key={category.slug}>
          <span aria-hidden="true" className="inline-block size-3 rounded-full border-2 border-white shadow" style={{ background: category.color }} />
          {category.label}
        </li>
      ))}
    </ul>
  );
}
