import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";

export const campaignCategoryOptions = [
  { value: "all", label: "All" },
  { value: "iftar", label: "Iftar" },
  { value: "sehri", label: "Sehri" },
  { value: "food-distribution", label: "Food Distribution" },
  { value: "ration", label: "Ration" },
  { value: "eid-support", label: "Eid Support" },
  { value: "food-rescue", label: "Food Rescue" },
] as const;

const locationOptions = ["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Other"];
const statusOptions = ["Open", "Filling fast", "Closed", "Completed"];

interface CampaignFiltersProps {
  category: string;
  search: string;
  location: string;
  eventDate: string;
  status: string;
  sort: string;
  hasActiveFilters: boolean;
  onCategoryChange: (value: string) => void;
  onSearchChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSortChange: (value: string) => void;
  onClear: () => void;
}

export function CampaignFilters({
  category,
  eventDate,
  hasActiveFilters,
  location,
  onCategoryChange,
  onClear,
  onDateChange,
  onLocationChange,
  onSearchChange,
  onSortChange,
  onStatusChange,
  search,
  sort,
  status,
}: CampaignFiltersProps) {
  return (
    <section aria-label="Filter campaigns" className="rounded-3xl border border-forest/8 bg-white p-6 shadow-lift">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-xl">
          <Input
            autoComplete="off"
            label="Search campaigns"
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Campaign, organization, or location"
            type="search"
            value={search}
          />
          
        </div>
        <Button disabled={!hasActiveFilters} onClick={onClear} size="sm" type="button" variant="secondary">
          Clear filters
        </Button>
      </div>

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-semibold text-ink">Category</legend>
        <div className="flex flex-wrap gap-2">
          {campaignCategoryOptions.map((option) => (
            <button
              aria-pressed={category === option.value}
              className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary ${category === option.value ? "border-forest bg-forest text-white shadow-[0_6px_16px_rgb(15_59_48/22%)]" : "border-forest/12 bg-cream/70 text-forest hover:-translate-y-0.5 hover:border-gold hover:bg-white"}`}
              key={option.value}
              onClick={() => onCategoryChange(option.value)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 grid gap-4 border-t border-forest/8 pt-6 sm:grid-cols-2 lg:grid-cols-4">
        <label className="grid content-start gap-1.5 text-sm font-semibold text-ink" htmlFor="campaign-location">
          Location
          <select
            className="min-h-12 rounded-xl border border-forest/15 bg-white px-3.5 text-base font-normal text-ink transition hover:border-forest/30 focus:border-forest-secondary focus:outline-none focus:ring-4 focus:ring-forest-secondary/12"
            id="campaign-location"
            onChange={(event) => onLocationChange(event.target.value)}
            value={location}
          >
            <option value="all">All locations</option>
            {locationOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>

        <Input
          label="Event date"
          onChange={(event) => onDateChange(event.target.value)}
          type="date"
          value={eventDate}
        />

        <label className="grid content-start gap-1.5 text-sm font-semibold text-ink" htmlFor="campaign-status">
          Campaign status
          <select
            className="min-h-12 rounded-xl border border-forest/15 bg-white px-3.5 text-base font-normal text-ink transition hover:border-forest/30 focus:border-forest-secondary focus:outline-none focus:ring-4 focus:ring-forest-secondary/12"
            id="campaign-status"
            onChange={(event) => onStatusChange(event.target.value)}
            value={status}
          >
            <option value="all">All statuses</option>
            {statusOptions.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </label>

        <label className="grid content-start gap-1.5 text-sm font-semibold text-ink" htmlFor="campaign-sort">
          Sort by
          <select
            className="min-h-12 rounded-xl border border-forest/15 bg-white px-3.5 text-base font-normal text-ink transition hover:border-forest/30 focus:border-forest-secondary focus:outline-none focus:ring-4 focus:ring-forest-secondary/12"
            id="campaign-sort"
            onChange={(event) => onSortChange(event.target.value)}
            value={sort}
          >
            <option value="upcoming">Upcoming</option>
            <option value="recent">Recently published</option>
            <option value="ending">Ending soon</option>
          </select>
        </label>
      </div>
    </section>
  );
}
