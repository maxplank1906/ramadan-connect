import { useCallback, useEffect, useState } from "react";
import { CalendarClock, CheckCircle2, Loader2, LockKeyhole, Users } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../auth/AuthProvider";
import { Button } from "../../components/ui/Button";
import { buttonClassNames } from "../../components/ui/buttonStyles";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { useToast } from "../../components/ui/Toast";
import {
  formatShiftWindow,
  listCampaignOpportunities,
  listMyVolunteerApplications,
  submitVolunteerApplication,
  type MyVolunteerApplication,
  type VolunteerOpportunity,
} from "../../services/volunteerService";
import type { Campaign } from "./types";

interface VolunteerPanelProps {
  campaign: Campaign;
}

const applicationStatusLabels: Record<string, string> = {
  submitted: "Application sent",
  confirmed: "Confirmed",
  declined: "Not selected",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

const volunteerDraftKey = (campaignId: string) => `rc.volunteer.${campaignId}`;

export function VolunteerPanel({ campaign }: VolunteerPanelProps) {
  const { user } = useAuth();
  const location = useLocation();
  const { notify } = useToast();
  const [opportunities, setOpportunities] = useState<VolunteerOpportunity[] | null>(null);
  const [myApplications, setMyApplications] = useState<MyVolunteerApplication[]>([]);
  const [loadError, setLoadError] = useState("");
  const [selected, setSelected] = useState("");
  const [note, setNote] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(async () => {
    const [shifts, mine] = await Promise.all([
      listCampaignOpportunities(campaign.id),
      user ? listMyVolunteerApplications(user.id) : Promise.resolve({ data: [] as MyVolunteerApplication[], error: null }),
    ]);
    if (shifts.error) { setLoadError(shifts.error); return; }
    if (mine.error) { setLoadError(mine.error); return; }
    setLoadError("");
    setOpportunities(shifts.data ?? []);
    setMyApplications((mine.data ?? []).filter((item) => item.campaignId === campaign.id && item.status !== "withdrawn"));
  }, [campaign.id, user]);

  useEffect(() => { void refresh(); }, [refresh]);

  useEffect(() => {
    if (!user || !opportunities) return;
    try {
      const raw = window.sessionStorage.getItem(volunteerDraftKey(campaign.id));
      if (!raw) return;
      const saved = JSON.parse(raw) as { opportunityId?: string; expiresAt?: number };
      const shift = opportunities.find((item) => item.id === saved.opportunityId);
      const stillOpen = Boolean(saved.expiresAt && saved.expiresAt > Date.now() && shift && shift.remaining > 0);
      if (stillOpen && shift && !myApplications.some((item) => item.opportunity_id === shift.id)) setSelected(shift.id);
      else window.sessionStorage.removeItem(volunteerDraftKey(campaign.id));
    } catch {
      window.sessionStorage.removeItem(volunteerDraftKey(campaign.id));
    }
  }, [campaign.id, myApplications, opportunities, user]);

  const accepting = campaign.status === "Open" || campaign.status === "Filling fast";
  const appliedIds = new Set(myApplications.map((item) => item.opportunity_id));
  const returnState = { from: { pathname: location.pathname, search: location.search, hash: "#volunteer" } };

  useEffect(() => {
    if (!selected || !opportunities) return;
    const shift = opportunities.find((item) => item.id === selected);
    if (shift && shift.remaining > 0 && !myApplications.some((item) => item.opportunity_id === selected)) return;
    setSelected("");
    try { window.sessionStorage.removeItem(volunteerDraftKey(campaign.id)); } catch { /* Selection recovery is optional. */ }
  }, [campaign.id, myApplications, opportunities, selected]);

  async function submit() {
    setSubmitError("");
    if (!selected) { setFieldError("Choose a shift to apply for."); return; }
    if (note.length > 240) { setFieldError("Keep the note under 240 characters."); return; }
    if (!user) return;
    setSubmitting(true);
    const result = await submitVolunteerApplication(selected, user.id, note.trim() || undefined);
    setSubmitting(false);
    if (result.error) { setSubmitError(result.error); await refresh(); return; }
    try { window.sessionStorage.removeItem(volunteerDraftKey(campaign.id)); } catch { /* Selection is optional recovery data. */ }
    const shift = opportunities?.find((item) => item.id === selected);
    notify({ tone: "success", title: "Application sent", description: `You applied for “${shift?.title ?? "the shift"}”. The organizer will confirm your place.` });
    setSelected("");
    setNote("");
    await refresh();
  }

  return (
    <section aria-labelledby="volunteer-heading" className="scroll-mt-24 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft sm:p-8" id="volunteer">
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Give your time</p>
      <h2 className="mt-2 font-display text-3xl text-forest" id="volunteer-heading">Volunteer</h2>

      {myApplications.length ? (
        <ul className="mt-5 grid gap-2" aria-label="Your applications for this drive">
          {myApplications.map((application) => (
            <li className="flex items-start gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900" key={application.id}>
              <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0" size={16} />
              <span>
                <strong>{applicationStatusLabels[application.status] ?? application.status}</strong> · {application.opportunityTitle}
                <span className="block text-xs text-emerald-900/70">{formatShiftWindow(application.startsAt, application.endsAt)}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {loadError ? (
        <div className="mt-5 grid gap-3">
          <ErrorMessage message={loadError} title="Shifts could not be loaded" />
          <Button className="w-fit" onClick={() => void refresh()} type="button" variant="secondary">Try again</Button>
        </div>
      ) : opportunities === null ? (
        <div className="mt-5 grid gap-2" role="status" aria-label="Loading shifts">
          {[0, 1].map((item) => <div className="skeleton h-20 rounded-2xl" key={item} />)}
        </div>
      ) : !accepting || opportunities.length === 0 ? (
        <p className="mt-5 rounded-2xl bg-cream px-5 py-4 text-sm leading-6 text-ink/70" role="status">
          {accepting ? "The organizer has not opened volunteer shifts yet." : `This drive is ${campaign.status.toLowerCase()} and is not taking volunteers.`}
        </p>
      ) : (
        <div className="mt-5 grid gap-5">
          <fieldset aria-describedby={fieldError ? "shift-error" : undefined}>
            <legend className="mb-3 text-sm font-semibold text-ink">Choose a shift</legend>
            <div className="grid gap-2.5">
              {opportunities.map((shift) => {
                const full = shift.remaining <= 0;
                const applied = appliedIds.has(shift.id);
                const disabled = full || applied;
                const active = selected === shift.id;
                return (
                  <label
                    className={`flex items-start gap-3 rounded-2xl border p-4 transition ${disabled ? "cursor-not-allowed border-forest/8 bg-cream/40 opacity-70" : active ? "cursor-pointer border-forest bg-cream shadow-soft" : "cursor-pointer border-forest/12 hover:border-forest/30"}`}
                    key={shift.id}
                  >
                    <input
                      checked={active}
                      className="mt-1 accent-forest"
                      disabled={disabled}
                      name="volunteer-shift"
                      onChange={() => {
                        setSelected(shift.id);
                        setFieldError("");
                        try {
                          window.sessionStorage.setItem(volunteerDraftKey(campaign.id), JSON.stringify({ opportunityId: shift.id, expiresAt: Date.now() + 30 * 60 * 1000 }));
                        } catch { /* The sign-in flow still works without stored selection. */ }
                      }}
                      type="radio"
                      value={shift.id}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-forest">{shift.title}</span>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${full ? "bg-slate-100 text-slate-600" : shift.remaining <= 2 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
                          <Users aria-hidden="true" size={12} />
                          {applied ? "You applied" : full ? "Full" : `${shift.remaining} of ${shift.slots} places left`}
                        </span>
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-xs text-ink/60"><CalendarClock aria-hidden="true" size={13} /> {formatShiftWindow(shift.starts_at, shift.ends_at)} PKT</span>
                      {shift.description ? <span className="mt-1 block text-xs leading-5 text-ink/60">{shift.description}</span> : null}
                    </span>
                  </label>
                );
              })}
            </div>
            {fieldError ? <p className="mt-2 text-sm font-medium text-red-800" id="shift-error" role="alert">{fieldError}</p> : null}
          </fieldset>

          {user ? (
            <>
              <div className="grid gap-1.5">
                <label className="text-sm font-semibold text-ink" htmlFor="volunteer-note">Note for the organizer <span className="font-normal text-ink/55">(optional)</span></label>
                <textarea
                  className="min-h-20 w-full resize-y rounded-xl border border-forest/15 bg-white px-4 py-3 text-base text-ink transition hover:border-forest/30 focus:border-forest-secondary focus:outline-none focus:ring-4 focus:ring-forest-secondary/12"
                  id="volunteer-note"
                  maxLength={240}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="e.g. I can bring my own motorbike."
                  value={note}
                />
                <p className="text-xs text-ink/55">{note.length}/240 · Only the organizer sees this.</p>
              </div>
              {submitError ? <ErrorMessage message={submitError} title="Application not sent" /> : null}
              <Button className="w-fit" disabled={submitting} onClick={() => void submit()} type="button">
                {submitting ? <Loader2 aria-hidden="true" className="animate-spin" size={16} /> : null}
                {submitting ? "Sending..." : "Apply for this shift"}
              </Button>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream px-5 py-4">
              <p className="flex items-center gap-2 text-sm text-ink/70"><LockKeyhole aria-hidden="true" size={15} /> Sign in to apply for a shift.</p>
              <div className="flex gap-2">
                <Link className={buttonClassNames("primary", "sm")} state={returnState} to="/sign-in">Sign in</Link>
                <Link className={buttonClassNames("secondary", "sm")} state={returnState} to="/sign-up">Create account</Link>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
