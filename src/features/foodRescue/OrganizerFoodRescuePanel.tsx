import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "../../components/ui/Button";
import { Card } from "../../components/ui/Card";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { LocationPicker } from "../map/LocationPicker";
import { surplusListingCategory } from "../map/mapCategories";
import { foodTypeLabels } from "../initiatives/components/CampaignMap";
import {
  cancelRescueListing, createRescueListing, decideRescueClaim, FOOD_RESCUE_NOT_ENABLED, listMyRescueListings, listRescueClaims,
  type FoodRescueListing, type FoodType, type RescueClaim,
} from "../../services/foodRescueService";
import { FoodRescueNotEnabled, FoodSafetyNotice } from "./FoodRescueNotices";

const fieldClass = "mt-2 min-h-11 w-full rounded-md border border-forest/20 bg-white px-3 text-sm text-ink outline-none focus:border-forest-secondary focus:ring-2 focus:ring-forest-secondary/20";
const labelClass = "text-sm font-semibold text-ink";
const cities = ["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Other"];
const dateTime = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

function defaultDeadline() {
  const date = new Date(Date.now() + 3 * 60 * 60 * 1000);
  date.setSeconds(0, 0);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 16);
}

export function OrganizerFoodRescuePanel({ userId, organizationId, defaultCity }: { userId: string; organizationId: string | null; defaultCity: string }) {
  const [listings, setListings] = useState<FoodRescueListing[]>([]);
  const [claims, setClaims] = useState<RescueClaim[]>([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [city, setCity] = useState(cities.includes(defaultCity) ? defaultCity : "Islamabad");
  const [point, setPoint] = useState<{ latitude: number | null; longitude: number | null }>({ latitude: null, longitude: null });
  const [pointError, setPointError] = useState("");
  const [pickerKey, setPickerKey] = useState(0);

  async function load() {
    setLoading(true);
    const [mine, claimResult] = await Promise.all([listMyRescueListings(userId), listRescueClaims()]);
    if (mine.error === FOOD_RESCUE_NOT_ENABLED) { setEnabled(false); setLoading(false); return; }
    if (mine.error) setError(mine.error); else setListings(mine.data ?? []);
    if (claimResult.error) setError(claimResult.error); else setClaims((claimResult.data ?? []).filter((claim) => claim.claimantUserId !== userId));
    setLoading(false);
  }

  useEffect(() => { void load(); }, [userId]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    if (point.latitude === null || point.longitude === null) { setPointError("Drop a pin on the public pickup point before publishing."); return; }
    const deadline = new Date(String(form.get("available_until") ?? ""));
    if (Number.isNaN(deadline.getTime()) || deadline.getTime() <= Date.now()) { setError("Choose a pickup deadline in the future."); return; }
    if (deadline.getTime() > Date.now() + 72 * 3600 * 1000) { setError("Surplus food can be listed for at most 72 hours."); return; }
    if (form.get("safety") !== "on") { setError("Confirm the food-safety checklist before publishing."); return; }
    setBusy(true); setError(""); setNotice(""); setPointError("");
    const result = await createRescueListing(userId, {
      organizationId,
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      quantity: String(form.get("quantity") ?? ""),
      foodType: String(form.get("food_type") ?? "other") as FoodType,
      publicArea: String(form.get("public_area") ?? ""),
      city,
      availableUntil: deadline.toISOString(),
      latitude: point.latitude,
      longitude: point.longitude,
    });
    if (result.error === FOOD_RESCUE_NOT_ENABLED) setEnabled(false);
    else if (result.error) setError(result.error);
    else {
      setNotice("Surplus food listing published. It appears on the Food Rescue map until the pickup deadline.");
      formElement.reset(); setPoint({ latitude: null, longitude: null }); setPickerKey((key) => key + 1);
      await load();
    }
    setBusy(false);
  }

  async function act(action: () => Promise<{ error: string | null }>, success: string) {
    setBusy(true); setError(""); setNotice("");
    const result = await action();
    if (result.error) setError(result.error); else { setNotice(success); await load(); }
    setBusy(false);
  }

  if (!enabled) return <FoodRescueNotEnabled />;

  return (
    <div className="grid gap-5">
      {error ? <ErrorMessage message={error} title="Food rescue action failed" /> : null}
      {notice ? <p className="rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{notice}</p> : null}
      <Card>
        <h2 className="font-display text-2xl text-forest">List surplus food for pickup</h2>
        <p className="mt-2 text-sm text-ink/65">Publish surplus from a kitchen, bakery, wedding hall or iftar. It shows on the public <Link className="font-semibold text-forest underline" to="/food-rescue">Food Rescue map</Link> until the pickup deadline.</p>
        <div className="mt-4"><FoodSafetyNotice /></div>
        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void publish(event)}>
          <label className={labelClass}>What is available<input className={fieldClass} maxLength={140} minLength={3} name="title" placeholder="e.g. 40 boxes of biryani from an iftar" required /></label>
          <label className={labelClass}>Food type<select className={fieldClass} defaultValue="cooked_meals" name="food_type">{Object.entries(foodTypeLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
          <label className={labelClass}>Quantity<input className={fieldClass} maxLength={500} name="quantity" placeholder="e.g. 40 sealed boxes (~40 meals)" required /></label>
          <label className={labelClass}>Collect by (pickup deadline)<input className={fieldClass} defaultValue={defaultDeadline()} name="available_until" required type="datetime-local" /></label>
          <label className={`sm:col-span-2 ${labelClass}`}>Details and handling<textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={3000} minLength={3} name="description" placeholder="Packaging, when it was cooked, allergens, who to ask for at the gate." required /></label>
          <label className={labelClass}>Public pickup point<input className={fieldClass} maxLength={200} name="public_area" placeholder="e.g. Gate 2, Shalimar Marquee, Canal Road" required /></label>
          <label className={labelClass}>City<select className={fieldClass} onChange={(event) => setCity(event.target.value)} value={city}>{cities.map((item) => <option key={item}>{item}</option>)}</select></label>
          <div className="sm:col-span-2">
            <p className={labelClass}>Pickup location on the map</p>
            <div className="mt-2">
              <LocationPicker city={city} color={surplusListingCategory.color} error={pointError} key={pickerKey} latitude={point.latitude} longitude={point.longitude} onChange={(latitude, longitude) => { setPoint({ latitude, longitude }); setPointError(""); }} />
            </div>
          </div>
          <label className="sm:col-span-2 flex items-start gap-3 text-sm text-ink/80"><input className="mt-1 size-4" name="safety" type="checkbox" /> I confirm the food was stored safely, is within its safe holding time, and I will tell the collector about allergens.</label>
          <div className="sm:col-span-2"><Button disabled={busy} type="submit">{busy ? "Publishing..." : "Publish listing"}</Button></div>
        </form>
      </Card>

      <Card>
        <h2 className="font-display text-xl text-forest">Pickup requests on your listings</h2>
        {loading ? <p className="mt-3 text-sm text-ink/60">Loading...</p> : !claims.length ? <p className="mt-3 text-sm text-ink/65">No pickup requests yet.</p> : (
          <ul className="mt-3 divide-y divide-forest/10">
            {claims.map((claim) => (
              <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between" key={claim.id}>
                <div>
                  <p className="font-semibold text-forest">{claim.listingTitle}</p>
                  <p className="text-sm text-ink/65">Status: {claim.status} · Contact: {claim.privateContact ?? "—"}</p>
                  <p className="text-xs text-ink/50">Requested {dateTime.format(new Date(claim.createdAt))}</p>
                </div>
                <div className="flex gap-2">
                  {claim.status === "submitted" ? <>
                    <Button disabled={busy} onClick={() => void act(() => decideRescueClaim(claim.id, "accepted"), "Pickup accepted. The listing is now marked claimed and leaves the public map.")} size="sm" type="button">Accept</Button>
                    <Button disabled={busy} onClick={() => void act(() => decideRescueClaim(claim.id, "rejected"), "Pickup request declined.")} size="sm" type="button" variant="secondary">Decline</Button>
                  </> : null}
                  {claim.status === "accepted" ? <Button disabled={busy} onClick={() => void act(() => decideRescueClaim(claim.id, "completed"), "Pickup recorded as collected.")} size="sm" type="button">Mark collected</Button> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="font-display text-xl text-forest">Your listings</h2>
        {loading ? <p className="mt-3 text-sm text-ink/60">Loading...</p> : !listings.length ? <p className="mt-3 text-sm text-ink/65">No listings yet.</p> : (
          <ul className="mt-3 divide-y divide-forest/10">
            {listings.map((listing) => {
              const expired = listing.status === "open" && new Date(listing.availableUntil).getTime() <= Date.now();
              return (
                <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between" key={listing.id}>
                  <div>
                    <p className="font-semibold text-forest">{listing.title}</p>
                    <p className="text-sm text-ink/65">{listing.quantity} · {expired ? "expired" : listing.status} · collect by {dateTime.format(new Date(listing.availableUntil))}</p>
                  </div>
                  {listing.status === "open" && !expired ? <Button disabled={busy} onClick={() => void act(() => cancelRescueListing(listing.id), "Listing cancelled and removed from the map.")} size="sm" type="button" variant="secondary">Cancel listing</Button> : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
