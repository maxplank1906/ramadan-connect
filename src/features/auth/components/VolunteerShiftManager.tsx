import { useEffect, useState, type FormEvent } from "react";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { createVolunteerOpportunity, formatShiftWindow, listManagedOpportunities, setOpportunityStatus, type ManagedOpportunity } from "../../../services/volunteerService";

interface ShiftCampaign { id: string; title: string; status: string; event_date: string; start_time: string; end_time: string }

const fieldClass = "mt-2 min-h-11 w-full rounded-md border border-forest/20 bg-white px-3 text-sm text-ink outline-none focus:border-forest-secondary focus:ring-2 focus:ring-forest-secondary/20";
const labelClass = "text-sm font-semibold text-ink";

/** Converts a Pakistan-local date and time to an ISO timestamp. */
function pktIso(date: string, time: string) {
  return new Date(`${date}T${time.slice(0, 5)}:00+05:00`).toISOString();
}

export function VolunteerShiftManager({ campaigns, organizationId }: { campaigns: ShiftCampaign[]; organizationId: string | null }) {
  const manageable = campaigns.filter((campaign) => !["Completed", "Cancelled"].includes(campaign.status));
  const [shifts, setShifts] = useState<ManagedOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [campaignId, setCampaignId] = useState(manageable[0]?.id ?? "");
  const selected = manageable.find((campaign) => campaign.id === campaignId) ?? null;
  const campaignKey = campaigns.map((campaign) => campaign.id).join(",");

  async function load() {
    setLoading(true);
    const result = await listManagedOpportunities(campaigns.map((campaign) => campaign.id));
    if (result.error) setError(result.error); else setShifts(result.data ?? []);
    setLoading(false);
  }

  useEffect(() => { void load(); }, [campaignKey]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !organizationId || busy) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const startTime = String(form.get("start") ?? "");
    const endTime = String(form.get("end") ?? "");
    setBusy(true); setError(""); setNotice("");
    const result = await createVolunteerOpportunity({
      campaignId: selected.id,
      organizationId,
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
      slots: Number(form.get("slots")),
      startsAt: pktIso(selected.event_date, startTime),
      endsAt: pktIso(selected.event_date, endTime),
    });
    if (result.error) setError(result.error);
    else { setNotice("Volunteer shift created. Volunteers can apply once the campaign is published."); formElement.reset(); await load(); }
    setBusy(false);
  }

  async function toggle(shift: ManagedOpportunity) {
    setBusy(true); setError(""); setNotice("");
    const result = await setOpportunityStatus(shift.id, shift.status === "open" ? "closed" : "open");
    if (result.error) setError(result.error); else { setNotice(shift.status === "open" ? "Shift closed to new applications." : "Shift reopened."); await load(); }
    setBusy(false);
  }

  return (
    <div className="grid gap-5">
      {error ? <ErrorMessage message={error} title="Shift action failed" /> : null}
      {notice ? <p className="rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{notice}</p> : null}
      <Card>
        <h2 className="font-display text-2xl text-forest">Create a volunteer shift</h2>
        {!organizationId ? <p className="mt-3 text-sm text-ink/65">Create your organization profile first.</p> : !manageable.length ? <p className="mt-3 text-sm text-ink/65">Create a campaign first. Shifts belong to a campaign and appear publicly once it is approved.</p> : (
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void create(event)}>
            <label className={`sm:col-span-2 ${labelClass}`}>Campaign
              <select className={fieldClass} onChange={(event) => setCampaignId(event.target.value)} value={campaignId}>
                {manageable.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.title} · {campaign.status} · {campaign.event_date}</option>)}
              </select>
            </label>
            <label className={labelClass}>Shift title<input className={fieldClass} maxLength={140} minLength={3} name="title" placeholder="e.g. Pickup riders" required /></label>
            <label className={labelClass}>Volunteer places<input className={fieldClass} defaultValue={5} max={500} min={1} name="slots" required type="number" /></label>
            <label className={labelClass}>Start time (on {selected?.event_date})<input className={fieldClass} defaultValue={selected?.start_time.slice(0, 5)} key={`s-${campaignId}`} name="start" required type="time" /></label>
            <label className={labelClass}>End time<input className={fieldClass} defaultValue={selected?.end_time.slice(0, 5)} key={`e-${campaignId}`} name="end" required type="time" /></label>
            <label className={`sm:col-span-2 ${labelClass}`}>What volunteers will do<textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={3000} minLength={3} name="description" required /></label>
            <div className="sm:col-span-2"><Button disabled={busy} type="submit">{busy ? "Saving..." : "Create shift"}</Button></div>
          </form>
        )}
      </Card>
      <Card>
        <h2 className="font-display text-xl text-forest">Your shifts</h2>
        {loading ? <p className="mt-3 text-sm text-ink/60">Loading shifts...</p> : !shifts.length ? <p className="mt-3 text-sm text-ink/65">No shifts yet.</p> : (
          <ul className="mt-3 divide-y divide-forest/10">
            {shifts.map((shift) => (
              <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between" key={shift.id}>
                <div>
                  <p className="font-semibold text-forest">{shift.title} <span className="text-xs font-normal text-ink/55">· {campaigns.find((campaign) => campaign.id === shift.campaign_id)?.title}</span></p>
                  <p className="text-sm text-ink/65">{formatShiftWindow(shift.starts_at, shift.ends_at)} · {shift.slots} places · {shift.status}</p>
                </div>
                {shift.status !== "cancelled" ? <Button disabled={busy} onClick={() => void toggle(shift)} size="sm" type="button" variant="secondary">{shift.status === "open" ? "Close shift" : "Reopen shift"}</Button> : null}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
