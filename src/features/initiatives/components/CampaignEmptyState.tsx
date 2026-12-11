import { SearchX } from "lucide-react";
import { Button } from "../../../components/ui/Button";

interface CampaignEmptyStateProps {
  onClear: () => void;
}

export function CampaignEmptyState({ onClear }: CampaignEmptyStateProps) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed border-forest/20 bg-white px-5 py-12 text-center sm:py-16">
      <span className="flex size-12 items-center justify-center rounded-full bg-cream text-forest">
        <SearchX aria-hidden="true" size={23} />
      </span>
      <h2 className="mt-4 font-display text-2xl text-forest">No campaigns match those filters.</h2>
      <p className="mt-2 max-w-md text-sm leading-6 text-ink/65">
        Try another search, date, location, or category. You can also clear all filters to see every published campaign.
      </p>
      <Button className="mt-5" onClick={onClear} size="sm" type="button" variant="secondary">
        Clear all filters
      </Button>
    </div>
  );
}
