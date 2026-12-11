import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../../components/ui/Button";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import {
  listOrganizerDonationPlans,
  saveCampaignDonationPlan,
  setCampaignDonationPlanActive,
  type DonationPlan,
} from "../../../services/contributionService";
import { pkr } from "../../campaigns/checkout/checkoutModel";

interface DonationPlanManagerProps {
  campaignId: string;
}

type PlanForm = {
  name: string;
  description: string;
  price: string;
  meals: string;
  icon: DonationPlan["icon"];
};

const emptyPlan: PlanForm = { name: "", description: "", price: "", meals: "0", icon: "utensils" };
const inputClass = "mt-1.5 min-h-10 w-full rounded-md border border-forest/20 bg-white px-3 text-sm text-ink outline-none focus:border-forest-secondary focus:ring-2 focus:ring-forest-secondary/20";
const labelClass = "text-xs font-semibold text-ink";

export function DonationPlanManager({ campaignId }: DonationPlanManagerProps) {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState<DonationPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<DonationPlan | null>(null);
  const [form, setForm] = useState<PlanForm>(emptyPlan);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function refresh() {
    setLoading(true);
    const result = await listOrganizerDonationPlans(campaignId);
    if (result.error) setError(result.error);
    else { setError(""); setPlans(result.data ?? []); }
    setLoading(false);
  }

  useEffect(() => { if (open) void refresh(); }, [campaignId, open]);

  function beginEdit(plan: DonationPlan) {
    setEditing(plan);
    setForm({ name: plan.name, description: plan.description, price: String(plan.price_pkr), meals: String(plan.meals_provided), icon: plan.icon });
    setNotice("");
  }

  function resetForm() {
    setEditing(null);
    setForm(emptyPlan);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    const result = await saveCampaignDonationPlan({
      id: editing?.id,
      campaignId,
      name: form.name.trim(),
      description: form.description.trim(),
      pricePkr: Number(form.price),
      mealsProvided: Number(form.meals),
      icon: form.icon,
    });
    if (result.error) setError(result.error);
    else {
      setNotice(editing ? "Plan updated." : "Plan added.");
      resetForm();
      await refresh();
    }
    setSaving(false);
  }

  async function toggleActive(plan: DonationPlan) {
    setError(""); setNotice("");
    const result = await setCampaignDonationPlanActive(plan.id, campaignId, !plan.active);
    if (result.error) setError(result.error);
    else { setNotice(plan.active ? "Plan hidden from donors." : "Plan is available to donors."); await refresh(); }
  }

  return (
    <section className="mt-5 border-t border-forest/10 pt-4">
      <Button onClick={() => setOpen((current) => !current)} size="sm" type="button" variant="secondary">
        {open ? "Close donation plans" : "Manage donation plans"}
      </Button>
      {open ? (
        <div className="mt-4 grid gap-4 rounded-2xl bg-cream/60 p-4">
          <div>
            <h3 className="font-display text-lg text-forest">Plans for this campaign</h3>
            <p className="mt-1 text-xs text-ink/60">Set a fixed PKR price for each pledge. Hidden plans stay saved and can be reactivated.</p>
          </div>
          {error ? <ErrorMessage message={error} title="Donation plan action failed" /> : null}
          {notice ? <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-900" role="status">{notice}</p> : null}
          {loading ? <p className="text-sm text-ink/60" role="status">Loading plans…</p> : null}
          {!loading && plans.length === 0 ? <p className="text-sm text-ink/60">No plans yet. Add the first one below.</p> : null}
          <ul className="grid gap-2">
            {plans.map((plan) => (
              <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-forest/10 bg-white p-3" key={plan.id}>
                <div>
                  <p className="font-semibold text-forest">{plan.name} <span className="font-normal text-ink/55">· {pkr.format(plan.price_pkr)}</span></p>
                  <p className="mt-0.5 text-xs text-ink/60">{plan.meals_provided ? `${plan.meals_provided} meals per item · ` : ""}{plan.active ? "Visible to donors" : "Hidden"}</p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => beginEdit(plan)} size="sm" type="button" variant="subtle">Edit</Button>
                  <Button onClick={() => void toggleActive(plan)} size="sm" type="button" variant="secondary">{plan.active ? "Hide" : "Show"}</Button>
                </div>
              </li>
            ))}
          </ul>
          <form className="grid gap-3 border-t border-forest/10 pt-4 sm:grid-cols-2" onSubmit={(event) => void save(event)}>
            <h4 className="font-semibold text-forest sm:col-span-2">{editing ? `Edit ${editing.name}` : "Add a plan"}</h4>
            <label className={labelClass}>Plan name<input className={inputClass} maxLength={100} minLength={3} onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} /></label>
            <label className={labelClass}>Price (PKR)<input className={inputClass} max={5000000} min={1} onChange={(event) => setForm({ ...form, price: event.target.value })} required type="number" value={form.price} /></label>
            <label className={labelClass}>Meals provided per item<input className={inputClass} max={100000} min={0} onChange={(event) => setForm({ ...form, meals: event.target.value })} required type="number" value={form.meals} /></label>
            <label className={labelClass}>Icon<select className={inputClass} onChange={(event) => setForm({ ...form, icon: event.target.value as DonationPlan["icon"] })} value={form.icon}>
              <option value="utensils">Meal</option><option value="cooking-pot">Cooking pot</option><option value="package">Package</option><option value="gift">Gift</option><option value="truck">Delivery</option><option value="droplets">Water</option>
            </select></label>
            <label className="sm:col-span-2">
              <span className={labelClass}>Short description</span>
              <textarea className={`${inputClass} min-h-16 resize-y`} maxLength={500} onChange={(event) => setForm({ ...form, description: event.target.value })} value={form.description} />
            </label>
            <div className="flex gap-2 sm:col-span-2">
              <Button disabled={saving} size="sm" type="submit">{saving ? "Saving…" : editing ? "Save plan" : "Add plan"}</Button>
              {editing ? <Button onClick={resetForm} size="sm" type="button" variant="secondary">Cancel</Button> : null}
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
