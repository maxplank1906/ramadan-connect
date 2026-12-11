import { List, Map } from "lucide-react";

export type CampaignView = "list" | "map";

interface CampaignViewToggleProps {
  value: CampaignView;
  onChange: (value: CampaignView) => void;
}

export function CampaignViewToggle({ value, onChange }: CampaignViewToggleProps) {
  return (
    <div aria-label="Campaign view" className="inline-flex rounded-full border border-forest/10 bg-white p-1 shadow-soft" role="group">
      <button
        aria-pressed={value === "list"}
        className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 transition text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest-secondary ${value === "list" ? "bg-forest text-white" : "text-forest hover:bg-cream"}`}
        onClick={() => onChange("list")}
        type="button"
      >
        <List aria-hidden="true" size={17} /> List
      </button>
      <button
        aria-pressed={value === "map"}
        className={`inline-flex min-h-9 items-center gap-2 rounded-full px-4 transition text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-forest-secondary ${value === "map" ? "bg-forest text-white" : "text-forest hover:bg-cream"}`}
        onClick={() => onChange("map")}
        type="button"
      >
        <Map aria-hidden="true" size={17} /> Map
      </button>
    </div>
  );
}
