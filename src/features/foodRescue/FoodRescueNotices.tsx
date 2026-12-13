import { ShieldAlert } from "lucide-react";

export function FoodSafetyNotice() {
  return (
    <div className="flex gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
      <ShieldAlert aria-hidden="true" className="mt-0.5 shrink-0" size={18} />
      <p>
        <strong>Food safety:</strong> Ramadan Connect does not inspect food. A listing is not a guarantee that food is safe.
        Collect cooked food within 2 hours of the deadline, keep it covered and hot (or chilled), check smell and packaging on pickup,
        and do not distribute anything you are unsure about.
      </p>
    </div>
  );
}

export function FoodRescueNotEnabled() {
  return (
    <div className="rounded-lg border border-forest/15 bg-white px-5 py-4 text-sm leading-6 text-ink/75" role="status">
      <p className="font-semibold text-forest">Surplus food listings are not switched on yet.</p>
      <p className="mt-1">
        This database has not received the food rescue update (migration <code>20261214090000_qa_security_and_food_rescue.sql</code>).
        Food rescue drives published as campaigns are still shown on the map.
      </p>
    </div>
  );
}
