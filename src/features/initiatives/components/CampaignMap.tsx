import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Link } from "react-router";
import type { DemoCampaign } from "../../campaigns/demoCampaigns";

interface CampaignMapProps {
  campaigns: DemoCampaign[];
  center?: [number, number];
  zoom?: number;
}

const campaignIcon = L.divIcon({
  className: "ramadan-campaign-marker",
  html: "<span aria-hidden='true'></span>",
  iconSize: [26, 26],
  iconAnchor: [13, 13],
});

export function CampaignMap({ campaigns, center = [30.6, 70.7], zoom = 5 }: CampaignMapProps) {
  const publishedWithCoordinates = campaigns.filter(
    (campaign) => campaign.isPublished && campaign.coordinates !== null,
  );

  return (
    <div className="overflow-hidden rounded-lg border border-forest/15 bg-white">
      <div className="flex flex-col gap-2 border-b border-forest/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm font-semibold text-forest">Published campaign areas</p>
        <p className="text-xs leading-5 text-ink/60">Only published campaigns are shown. Pins are not exact event addresses.</p>
      </div>
      <div aria-label="Map of published campaigns" className="h-[420px] sm:h-[520px]" role="region">
        <MapContainer
          center={center}
          className="h-full w-full"
          scrollWheelZoom={false}
          zoom={zoom}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {publishedWithCoordinates.map((campaign) => (
            <Marker
              icon={campaignIcon}
              key={campaign.id}
              position={campaign.coordinates!}
              title={`Campaign area for ${campaign.title}`}
            >
              <Popup>
                <div className="grid max-w-56 gap-2">
                  <p className="font-semibold text-forest">{campaign.title}</p>
                  <p className="text-xs text-ink/70">{campaign.location}</p>
                  <Link className="text-sm font-semibold text-forest underline underline-offset-2" to={`/campaigns/${campaign.id}`}>
                    View campaign details
                  </Link>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
      <p className="border-t border-forest/10 px-4 py-3 text-xs leading-5 text-ink/55">
        Map data &copy; OpenStreetMap contributors. Pins represent approximate published areas, not verified addresses.
      </p>
    </div>
  );
}
