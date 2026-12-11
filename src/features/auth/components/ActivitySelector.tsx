import { activityLabels, activityValues } from "../authSchemas";
import type { RequestedActivity } from "../authSchemas";

interface ActivitySelectorProps {
  selected: RequestedActivity[];
  error?: string;
  onChange: (selected: RequestedActivity[]) => void;
}

export function ActivitySelector({ error, onChange, selected }: ActivitySelectorProps) {
  function toggleActivity(activity: RequestedActivity, checked: boolean) {
    const updated = checked
      ? [...new Set([...selected, activity])]
      : selected.filter((item) => item !== activity);
    onChange(updated);
  }

  return (
    <fieldset aria-describedby={error ? "activity-error" : "activity-help"}>
      <legend className="text-sm font-semibold text-ink">Intended activities</legend>
      <p className="mt-1 text-xs leading-5 text-ink/60" id="activity-help">
        Choose any that apply. These are private preferences, not access roles.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {activityValues.map((activity) => (
          <label className="flex min-h-11 items-center gap-3 rounded-md border border-forest/15 px-3 py-2.5 text-sm font-medium text-ink hover:border-forest/35 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest-secondary" key={activity}>
            <input
              checked={selected.includes(activity)}
              className="size-4 accent-forest"
              onChange={(event) => toggleActivity(activity, event.target.checked)}
              type="checkbox"
              value={activity}
            />
            {activityLabels[activity]}
          </label>
        ))}
      </div>
      {error ? <p className="mt-2 text-sm text-red-800" id="activity-error" role="alert">{error}</p> : null}
    </fieldset>
  );
}
