import { CalendarClock, SearchX } from "lucide-react";
import { Link } from "react-router";
import { Button } from "../../../components/ui/Button";
import { EmptyState } from "../../../components/ui/EmptyState";
import { buttonClassNames } from "../../../components/ui/buttonStyles";

interface CampaignEmptyStateProps {
  hasActiveFilters: boolean;
  onClear: () => void;
}

export function CampaignEmptyState({ hasActiveFilters, onClear }: CampaignEmptyStateProps) {
  if (!hasActiveFilters) {
    return (
      <EmptyState
        actions={(
          <>
            <Link className={buttonClassNames("primary", "sm")} to="/#featured-drives">See sample drives</Link>
            <Link className={buttonClassNames("secondary", "sm")} to="/sign-up?role=organizer">Organize a drive</Link>
          </>
        )}
        description="Drives appear here once an organizer publishes them and an administrator approves them. Check back soon, or start one for your community."
        icon={CalendarClock}
        title="No live drives are published yet."
      />
    );
  }

  return (
    <EmptyState
      actions={(
        <>
          <Button onClick={onClear} size="sm" type="button">Clear all filters</Button>
          <Link className={buttonClassNames("secondary", "sm")} to="/#featured-drives">See sample drives</Link>
        </>
      )}
      description="Try another search, date, location or category — or clear the filters to see every published drive."
      icon={SearchX}
      title="No drives match those filters."
    />
  );
}
