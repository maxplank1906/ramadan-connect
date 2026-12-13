import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Clock3, MapPin, Package } from "lucide-react";
import { Button } from "../../components/ui/Button";
import { buttonClassNames } from "../../components/ui/buttonStyles";
import { Card } from "../../components/ui/Card";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Loading } from "../../components/ui/Loading";
import { PageHero } from "../../components/ui/PageHero";
import { useAuth } from "../auth/AuthProvider";
import { CampaignMap, foodTypeLabels } from "../initiatives/components/CampaignMap";
import { directionsUrl } from "../map/mapCategories";
import { listPublishedCampaigns } from "../../services/campaignService";
import {
  claimRescueListing, decideRescueClaim, FOOD_RESCUE_NOT_ENABLED, listOpenRescueListings, listRescueClaims,
  type FoodRescueListing, type RescueClaim,
} from "../../services/foodRescueService";
import type { Campaign } from "../campaigns/types";
import { FoodRescueNotEnabled, FoodSafetyNotice } from "./FoodRescueNotices";

const dateTime = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

function timeLeft(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes <= 0) return "deadline passed";
  if (minutes < 60) return `${minutes} min left`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${minutes % 60} min left`;
}

function ClaimForm({ listing, onDone }: { listing: FoodRescueListing; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const contact = String(new FormData(event.currentTarget).get("contact") ?? "").trim();
    if (contact.length < 3) { setError("Add a phone number or email so the publisher can coordinate pickup."); return; }
    setBusy(true); setError("");
    const result = await claimRescueListing(listing.id, contact);
    setBusy(false);
    if (result.error) setError(result.error);
    else onDone("Pickup requested. The publisher will accept or decline it — check \"Your pickup requests\" below.");
  }

  return (
    <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]" onSubmit={(event) => void submit(event)}>
      <label className="text-xs font-semibold text-ink">Your contact for pickup (shared only with the publisher)
        <input className="mt-1 min-h-10 w-full rounded-md border border-forest/20 px-3 text-sm" maxLength={500} name="contact" placeholder="0300 1234567 or email" required />
      </label>
      <div className="flex items-end"><Button disabled={busy} size="sm" type="submit">{busy ? "Requesting..." : "Request pickup"}</Button></div>
      {error ? <p className="text-sm text-red-800 sm:col-span-2" role="alert">{error}</p> : null}
    </form>
  );
}

export function FoodRescuePage() {
  const { user, roles } = useAuth();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [listings, setListings] = useState<FoodRescueListing[]>([]);
  const [myClaims, setMyClaims] = useState<RescueClaim[]>([]);
  const [listingsEnabled, setListingsEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setLoading(true); setError("");
    const [campaignResult, listingResult] = await Promise.all([listPublishedCampaigns(), listOpenRescueListings()]);
    if (campaignResult.error) setError(campaignResult.error);
    setCampaigns((campaignResult.data ?? []).filter((campaign) => campaign.categorySlug === "food-rescue" && campaign.status !== "Closed" && campaign.status !== "Completed"));
    if (listingResult.error === FOOD_RESCUE_NOT_ENABLED) setListingsEnabled(false);
    else if (listingResult.error) setError(listingResult.error);
    else setListings(listingResult.data ?? []);
    if (user) {
      const claims = await listRescueClaims();
      if (!claims.error) setMyClaims((claims.data ?? []).filter((claim) => claim.claimantUserId === user.id));
    }
    setLoading(false);
  }

  useEffect(() => { void load(); }, [user?.id]);

  async function withdraw(claim: RescueClaim) {
    const result = await decideRescueClaim(claim.id, "withdrawn");
    if (result.error) setError(result.error); else { setNotice("Pickup request withdrawn."); await load(); }
  }

  const claimedListingIds = new Set(myClaims.filter((claim) => claim.status !== "withdrawn").map((claim) => claim.listingId));

  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "Food rescue" }]}
        description="Surplus food from iftars, bakeries and wedding halls, shown at its public pickup point with a collection deadline — plus food rescue drives you can support."
        eyebrow="Food rescue map"
        title="Good food should reach a table, not a bin."
      >
        <div className="flex flex-wrap gap-3">
          {roles.includes("organizer") ? <Link className={buttonClassNames("gold", "md")} to="/organizer?tab=rescue">List surplus food</Link> : null}
          <Link className={buttonClassNames("light", "md")} to="/initiatives?category=food-rescue&view=map">All food rescue drives</Link>
        </div>
      </PageHero>
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <FoodSafetyNotice />
        {error ? <div className="mt-5"><ErrorMessage message={error} title="Food rescue data could not be loaded" /></div> : null}
        {notice ? <p className="mt-5 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{notice}</p> : null}
        {loading ? <div className="mt-8"><Loading label="Loading food rescue map..." /></div> : (
          <>
            <div className="mt-6">
              <CampaignMap campaigns={campaigns} rescueListings={listings} title="Surplus pickups and food rescue drives" />
            </div>
            {!listingsEnabled ? <div className="mt-6"><FoodRescueNotEnabled /></div> : null}

            <h2 className="mt-10 font-display text-3xl text-forest">Surplus food available now</h2>
            {listingsEnabled && !listings.length ? (
              <Card className="mt-4"><p className="text-sm text-ink/70">No surplus food is listed right now. Listings disappear automatically when their pickup deadline passes or once a pickup is accepted.</p></Card>
            ) : null}
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {listings.map((listing) => (
                <Card className="scroll-mt-24" id={`listing-${listing.id}`} key={listing.id}>
                  <p className="text-xs font-bold uppercase tracking-wide text-red-700">{foodTypeLabels[listing.foodType ?? "other"]} · open</p>
                  <h3 className="mt-1 font-display text-xl text-forest">{listing.title}</h3>
                  <p className="mt-2 text-sm text-ink/70">{listing.description}</p>
                  <ul className="mt-3 grid gap-1.5 text-sm text-ink/80">
                    {listing.quantity ? <li className="flex items-center gap-2"><Package aria-hidden="true" size={15} /> {listing.quantity}</li> : null}
                    <li className="flex items-center gap-2"><MapPin aria-hidden="true" size={15} /> {listing.publicArea ?? "Public pickup point on map"}{listing.city ? `, ${listing.city}` : ""}</li>
                    <li className="flex items-center gap-2 font-semibold text-red-800"><Clock3 aria-hidden="true" size={15} /> Collect by {dateTime.format(new Date(listing.availableUntil))} ({timeLeft(listing.availableUntil)})</li>
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-4">
                    {listing.coordinates ? <a className="text-sm font-semibold text-forest underline underline-offset-2" href={directionsUrl(listing.coordinates[0], listing.coordinates[1])} rel="noopener noreferrer" target="_blank">Get directions</a> : null}
                  </div>
                  {!user ? <p className="mt-3 text-sm text-ink/70"><Link className="font-semibold text-forest underline" state={{ from: { pathname: "/food-rescue" } }} to="/sign-in">Sign in</Link> to request this pickup.</p>
                    : claimedListingIds.has(listing.id) ? <p className="mt-3 text-sm font-semibold text-forest">You have requested this pickup.</p>
                    : <ClaimForm listing={listing} onDone={(message) => { setNotice(message); void load(); }} />}
                </Card>
              ))}
            </div>

            {user && myClaims.length ? (
              <Card className="mt-8">
                <h2 className="font-display text-2xl text-forest">Your pickup requests</h2>
                <ul className="mt-3 divide-y divide-forest/10">
                  {myClaims.map((claim) => (
                    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between" key={claim.id}>
                      <div>
                        <p className="font-semibold text-forest">{claim.listingTitle}</p>
                        <p className="text-sm text-ink/65">Status: <span data-testid="claim-status">{claim.status}</span>{claim.status === "accepted" ? " — the publisher expects you at the pickup point before the deadline." : ""}</p>
                      </div>
                      {claim.status === "submitted" || claim.status === "accepted" ? <Button onClick={() => void withdraw(claim)} size="sm" type="button" variant="secondary">Withdraw</Button> : null}
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            <h2 className="mt-10 font-display text-3xl text-forest">Food rescue drives</h2>
            {!campaigns.length ? <Card className="mt-4"><p className="text-sm text-ink/70">No food rescue drives are published right now.</p></Card> : (
              <ul className="mt-4 grid gap-3 md:grid-cols-2">
                {campaigns.map((campaign) => (
                  <li key={campaign.id}>
                    <Card>
                      <p className="text-xs font-bold uppercase text-forest-secondary">{campaign.location}{campaign.isSample ? " · sample drive" : ""}</p>
                      <Link className="mt-1 block font-display text-xl text-forest underline-offset-2 hover:underline" to={`/campaigns/${campaign.id}`}>{campaign.title}</Link>
                      <p className="mt-1 text-sm text-ink/65">By {campaign.organizer} · {campaign.eventDate}</p>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </>
  );
}
