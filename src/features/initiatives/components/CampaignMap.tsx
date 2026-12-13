import "leaflet/dist/leaflet.css";
import { Fragment } from "react";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Link } from "react-router";
import type { Campaign } from "../../campaigns/types";
import { FitToPoints, LocateMeButton, MapLegend } from "../../map/MapHelpers";
import { categoryForSlug, directionsUrl, markerIcon, PAKISTAN_CENTER, surplusListingCategory, type MapCategory } from "../../map/mapCategories";
import type { FoodRescueListing } from "../../../services/foodRescueService";

interface CampaignMapProps {
  campaigns: Campaign[];
  rescueListings?: FoodRescueListing[];
  center?: [number, number];
  zoom?: number;
  title?: string;
  heightClass?: string;
}

const dateFormat = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" });
const dateTimeFormat = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" });

export const foodTypeLabels: Record<string, string> = {
  cooked_meals: "Cooked meals",
  bakery: "Bakery items",
  raw_produce: "Fruit and vegetables",
  packaged: "Packaged food",
  other: "Other food",
};

function DirectionsLink({ point }: { point: [number, number] }) {
  return (
    <a
      className="inline-flex text-sm font-semibold text-forest underline underline-offset-2"
      href={directionsUrl(point[0], point[1])}
      rel="noopener noreferrer"
      target="_blank"
    >
      Get directions
    </a>
  );
}

export function CampaignMap({ campaigns, rescueListings = [], center = PAKISTAN_CENTER, zoom = 5, title = "Published campaign areas", heightClass = "h-[420px] sm:h-[520px]" }: CampaignMapProps) {
  const mapped = campaigns.filter((campaign) => campaign.isPublished && campaign.coordinates !== null);
  const unmappedCount = campaigns.length - mapped.length;
  const mappedListings = rescueListings.filter((listing) => listing.coordinates !== null);
  const points = [
    ...mapped.map((campaign) => campaign.coordinates!),
    ...mappedListings.map((listing) => listing.coordinates!),
  ];

  const legend: MapCategory[] = [];
  for (const campaign of mapped) {
    const category = categoryForSlug(campaign.categorySlug);
    if (!legend.some((item) => item.slug === category.slug)) legend.push(category);
  }
  if (mappedListings.length) legend.push(surplusListingCategory);

  return (
    <div className="overflow-hidden rounded-lg border border-forest/15 bg-white">
      <div className="flex flex-col gap-3 border-b border-forest/10 px-4 py-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-forest">{title}</p>
          <p className="text-xs leading-5 text-ink/60">
            {mapped.length + mappedListings.length} on the map
            {unmappedCount > 0 ? ` · ${unmappedCount} without a public map location` : ""}
          </p>
        </div>
        <MapLegend categories={legend} />
      </div>
      <div aria-label={title} className={heightClass} role="region">
        <MapContainer center={center} className="h-full w-full" scrollWheelZoom={false} zoom={zoom} zoomControl>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <FitToPoints points={points} />
          <LocateMeButton />
          {mapped.map((campaign) => {
            const category = categoryForSlug(campaign.categorySlug);
            return (
              <Marker
                icon={markerIcon(category.color)}
                key={campaign.id}
                position={campaign.coordinates!}
                title={`${category.label}: ${campaign.title}`}
              >
                <Popup>
                  <div className="grid max-w-64 gap-1.5 text-ink">
                    <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: category.color }}>{campaign.category} · {campaign.status}</p>
                    <p className="font-semibold text-forest">{campaign.title}</p>
                    <p className="text-xs text-ink/70">By {campaign.organizer}{campaign.isSample ? " (sample drive)" : ""}</p>
                    <p className="text-xs text-ink/70">{campaign.location}</p>
                    <p className="text-xs text-ink/70">{dateFormat.format(new Date(`${campaign.eventDate}T00:00:00`))} · {campaign.eventTimeRange}</p>
                    {campaign.targetMeals ? <p className="text-xs text-ink/70">{(campaign.confirmedMealsDistributed ?? 0).toLocaleString()} of {campaign.targetMeals.toLocaleString()} meals distributed</p> : null}
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <Link className="text-sm font-semibold text-forest underline underline-offset-2" to={`/campaigns/${campaign.id}`}>
                        View details{campaign.status === "Open" || campaign.status === "Filling fast" ? " · give or volunteer" : ""}
                      </Link>
                      <DirectionsLink point={campaign.coordinates!} />
                    </div>
                  </div>
                </Popup>
              </Marker>
            );
          })}
          {mappedListings.map((listing) => (
            <Fragment key={listing.id}>
              <Marker icon={markerIcon(surplusListingCategory.color, true)} position={listing.coordinates!} title={`Surplus food pickup: ${listing.title}`}>
                <Popup>
                  <div className="grid max-w-64 gap-1.5 text-ink">
                    <p className="text-[11px] font-bold uppercase tracking-wide" style={{ color: surplusListingCategory.color }}>Surplus food pickup · open</p>
                    <p className="font-semibold text-forest">{listing.title}</p>
                    <p className="text-xs text-ink/70">{foodTypeLabels[listing.foodType ?? "other"] ?? "Food"}{listing.quantity ? ` · ${listing.quantity}` : ""}</p>
                    {listing.publicArea ? <p className="text-xs text-ink/70">Pickup point: {listing.publicArea}</p> : null}
                    <p className="text-xs font-semibold text-red-800">Collect by {dateTimeFormat.format(new Date(listing.availableUntil))}</p>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                      <Link className="text-sm font-semibold text-forest underline underline-offset-2" to={`/food-rescue#listing-${listing.id}`}>Arrange pickup</Link>
                      <DirectionsLink point={listing.coordinates!} />
                    </div>
                  </div>
                </Popup>
              </Marker>
            </Fragment>
          ))}
        </MapContainer>
      </div>
      <p className="border-t border-forest/10 px-4 py-3 text-xs leading-5 text-ink/55">
        Map data &copy; OpenStreetMap contributors. Pins show the public meeting or pickup point chosen by the organizer — never a private home address.
      </p>
    </div>
  );
}
