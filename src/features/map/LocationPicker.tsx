import "leaflet/dist/leaflet.css";
import { useEffect, useState } from "react";
import type L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { LocateFixed, Trash2 } from "lucide-react";
import { cityCenters, isValidCoordinate, markerIcon, PAKISTAN_CENTER } from "./mapCategories";

interface LocationPickerProps {
  latitude: number | null;
  longitude: number | null;
  city: string;
  color?: string;
  onChange: (latitude: number | null, longitude: number | null) => void;
  error?: string;
}

function round(value: number) {
  return Math.round(value * 100000) / 100000;
}

function ClickToPlace({ onPick }: { onPick: (point: [number, number]) => void }) {
  useMapEvents({ click: (event) => onPick([event.latlng.lat, event.latlng.lng]) });
  return null;
}

function Recenter({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap();
  const key = `${center.join(",")}@${zoom}`;
  useEffect(() => { map.setView(center, zoom); }, [key, map]);
  return null;
}

/**
 * Interactive public-location picker. The organizer clicks the map or drags the pin;
 * nothing is assigned automatically, so a campaign never gets a guessed coordinate.
 */
export function LocationPicker({ latitude, longitude, city, color = "#1F7A5A", onChange, error }: LocationPickerProps) {
  const hasPoint = latitude !== null && longitude !== null;
  const [focus, setFocus] = useState<{ center: [number, number]; zoom: number }>(() => (
    hasPoint ? { center: [latitude!, longitude!], zoom: 15 } : { center: cityCenters[city] ?? PAKISTAN_CENTER, zoom: city in cityCenters && city !== "Other" ? 12 : 5 }
  ));
  const [geoMessage, setGeoMessage] = useState("");
  const [latText, setLatText] = useState(hasPoint ? String(latitude) : "");
  const [lngText, setLngText] = useState(hasPoint ? String(longitude) : "");

  function place(point: [number, number], recenter = false) {
    const next: [number, number] = [round(point[0]), round(point[1])];
    setLatText(String(next[0]));
    setLngText(String(next[1]));
    onChange(next[0], next[1]);
    if (recenter) setFocus({ center: next, zoom: 16 });
  }

  function useMyLocation() {
    if (!("geolocation" in navigator)) { setGeoMessage("Location is not available in this browser. Click the map instead."); return; }
    setGeoMessage("Finding your location...");
    navigator.geolocation.getCurrentPosition(
      (position) => { setGeoMessage("Pin placed at your current location — drag it to the exact public meeting point."); place([position.coords.latitude, position.coords.longitude], true); },
      (geoError) => setGeoMessage(geoError.code === geoError.PERMISSION_DENIED ? "Location permission was denied. Click the map to place the pin instead." : "Your location could not be found. Click the map to place the pin instead."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  function applyTyped(nextLat: string, nextLng: string) {
    setLatText(nextLat); setLngText(nextLng);
    if (isValidCoordinate(nextLat, nextLng)) {
      onChange(round(Number(nextLat)), round(Number(nextLng)));
      setFocus({ center: [Number(nextLat), Number(nextLng)], zoom: 15 });
    } else if (!nextLat && !nextLng) {
      onChange(null, null);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-forest/20 bg-white px-3 text-xs font-semibold text-forest hover:bg-cream" onClick={useMyLocation} type="button">
          <LocateFixed aria-hidden="true" size={15} /> Use my current location
        </button>
        <button className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-forest/20 bg-white px-3 text-xs font-semibold text-forest hover:bg-cream" onClick={() => setFocus({ center: cityCenters[city] ?? PAKISTAN_CENTER, zoom: 12 })} type="button">
          Go to {city}
        </button>
        {hasPoint ? (
          <button className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-red-200 bg-white px-3 text-xs font-semibold text-red-800 hover:bg-red-50" onClick={() => { setLatText(""); setLngText(""); onChange(null, null); }} type="button">
            <Trash2 aria-hidden="true" size={14} /> Remove pin
          </button>
        ) : null}
      </div>
      {geoMessage ? <p className="text-xs text-ink/65" role="status">{geoMessage}</p> : null}
      <div aria-label="Pick the public location on the map" className="h-72 overflow-hidden rounded-lg border border-forest/15 sm:h-80" data-testid="location-picker-map" role="application">
        <MapContainer center={focus.center} className="h-full w-full" scrollWheelZoom zoom={focus.zoom}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Recenter center={focus.center} zoom={focus.zoom} />
          <ClickToPlace onPick={(point) => place(point)} />
          {hasPoint ? (
            <Marker
              draggable
              eventHandlers={{ dragend: (event) => { const position = (event.target as L.Marker).getLatLng(); place([position.lat, position.lng]); } }}
              icon={markerIcon(color, true)}
              position={[latitude!, longitude!]}
              title="Selected public location (drag to adjust)"
            />
          ) : null}
        </MapContainer>
      </div>
      <p className="text-xs text-ink/60">Click the map to drop a pin, then drag it to the exact public meeting or pickup point. Do not pin a private home address.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-semibold text-ink">Latitude
          <input className="mt-2 min-h-11 w-full rounded-md border border-forest/20 bg-white px-3 text-sm" inputMode="decimal" name="latitude" onChange={(event) => applyTyped(event.target.value, lngText)} placeholder="e.g. 33.69260" value={latText} />
        </label>
        <label className="text-sm font-semibold text-ink">Longitude
          <input className="mt-2 min-h-11 w-full rounded-md border border-forest/20 bg-white px-3 text-sm" inputMode="decimal" name="longitude" onChange={(event) => applyTyped(latText, event.target.value)} placeholder="e.g. 73.02830" value={lngText} />
        </label>
      </div>
      {error ? <p className="text-sm text-red-800" role="alert">{error}</p> : null}
    </div>
  );
}
