import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ConfirmationDialog } from "../../components/ui/ConfirmationDialog";
import { useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { listCampaignOpportunities, submitVolunteerApplication } from "../../services/volunteerService";
import type { DemoCampaign } from "./demoCampaigns";

const volunteerSchema = z.object({
  shiftId: z.string().min(1, "Choose an available shift."),
  note: z.string().max(240, "Keep the note under 240 characters.").optional(),
});

type VolunteerValues = z.infer<typeof volunteerSchema>;

interface VolunteerPanelProps {
  campaign: DemoCampaign;
  isDemo?: boolean;
}

export function VolunteerPanel({ campaign, isDemo = false }: VolunteerPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingShift, setPendingShift] = useState("");
  const [registrationStatus, setRegistrationStatus] = useState("Not submitted");
  const [opportunities, setOpportunities] = useState<{ id: string; title: string; description: string; slots: number; starts_at: string | null; ends_at: string | null }[]>([]);
  const { user } = useAuth();
  const form = useForm<VolunteerValues>({
    resolver: zodResolver(volunteerSchema),
    defaultValues: { shiftId: "", note: "" },
  });
  useEffect(() => {
    if (isDemo) {
      setOpportunities(campaign.availableShifts.map((shift) => ({ id: shift.id, title: shift.label, description: "", slots: shift.availableSpots, starts_at: shift.time, ends_at: null })));
      return;
    }
    void listCampaignOpportunities(campaign.id).then((result) => {
      if (result.data) setOpportunities(result.data as typeof opportunities);
    });
  }, [campaign.id, campaign.availableShifts, isDemo]);
  const acceptingVolunteers = campaign.status === "Open" || campaign.status === "Filling fast";

  function reviewApplication(values: VolunteerValues) {
    const shift = opportunities.find((item) => item.id === values.shiftId && item.slots > 0);
    if (!shift) {
      form.setError("shiftId", { message: "That shift is no longer available. Choose another option." });
      return;
    }
    setPendingShift(`${shift.title}${shift.starts_at ? ` (${shift.starts_at})` : ""}`);
    setDialogOpen(true);
  }

  async function confirmPreview() {
    if (isDemo) {
      setRegistrationStatus("This is a demo campaign. No application was submitted.");
      setDialogOpen(false);
      return;
    }
    if (!user) {
      setRegistrationStatus("Sign in to submit an application.");
      setDialogOpen(false);
      return;
    }
    const result = await submitVolunteerApplication(form.getValues("shiftId"), user.id, form.getValues("note"));
    setRegistrationStatus(result.error ?? "Application submitted.");
    setDialogOpen(false);
    if (!result.error) form.reset();
  }

  return (
    <section aria-labelledby="volunteer-heading" className="rounded-lg border border-forest/15 bg-white p-5 shadow-[0_8px_24px_rgba(18,61,50,0.05)] sm:p-7" id="volunteer">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Give your time</p>
          <h2 className="mt-2 font-display text-2xl text-forest sm:text-3xl" id="volunteer-heading">Volunteer for this campaign</h2>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2 border-y border-forest/10 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-ink/55">Registration status</p>
          <p aria-live="polite" className="mt-1 text-sm font-semibold text-forest" role="status">{registrationStatus}</p>
        </div>
        <p className="text-xs leading-5 text-ink/60">Your application status is stored privately.</p>
      </div>

      <p className="mt-4 text-sm leading-6 text-ink/70">
        A live application requires a registered account. Sign in before submitting your volunteer registration.
      </p>
      <p className="mt-2 text-sm text-ink/70">
        Already registered? <Link className="font-semibold text-forest underline underline-offset-2" to="/sign-in">Sign in</Link>
      </p>

      {!acceptingVolunteers || opportunities.length === 0 ? (
        <p className="mt-5 rounded-md bg-cream px-4 py-3 text-sm leading-6 text-ink/70" role="status">
          This campaign is {campaign.status.toLowerCase()} and is not accepting volunteer applications.
        </p>
      ) : (
        <form className="mt-5 grid gap-5" noValidate onSubmit={form.handleSubmit(reviewApplication)}>
          <fieldset aria-describedby={form.formState.errors.shiftId ? "shift-error" : undefined}>
            <legend className="mb-3 text-sm font-semibold text-ink">Choose an available shift</legend>
            <div className="grid gap-2">
              {opportunities.map((shift) => (
                <label className="flex cursor-pointer items-start gap-3 rounded-md border border-forest/15 p-3.5 transition-colors hover:border-forest/35 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest-secondary" key={shift.id}>
                  <input className="mt-1 accent-forest" type="radio" value={shift.id} {...form.register("shiftId")} />
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-forest">{shift.title}</span>
                    <span className="mt-1 block text-xs leading-5 text-ink/60">{shift.description} · {shift.slots} places available</span>
                  </span>
                </label>
              ))}
            </div>
            {form.formState.errors.shiftId?.message ? <p className="mt-2 text-sm text-red-800" id="shift-error" role="alert">{form.formState.errors.shiftId.message}</p> : null}
          </fieldset>

          <div className="grid gap-1.5">
            <label className="text-sm font-semibold text-ink" htmlFor="volunteer-note">Short note <span className="font-normal text-ink/55">(optional)</span></label>
            <textarea
              aria-describedby={form.formState.errors.note ? "volunteer-note-error" : "volunteer-note-help"}
              aria-invalid={form.formState.errors.note ? true : undefined}
              className="min-h-24 w-full resize-y rounded-md border border-forest/20 bg-white px-3.5 py-2.5 text-base text-ink focus:border-forest-secondary focus:outline-2 focus:outline-offset-2 focus:outline-forest-secondary"
              id="volunteer-note"
              maxLength={240}
              {...form.register("note")}
            />
            {form.formState.errors.note?.message ? (
              <p className="text-sm text-red-800" id="volunteer-note-error" role="alert">{form.formState.errors.note.message}</p>
            ) : (
              <p className="text-xs leading-5 text-ink/55" id="volunteer-note-help">Do not include sensitive personal information. Keep notes brief and relevant.</p>
            )}
          </div>

          <button className="inline-flex min-h-11 w-fit items-center justify-center rounded-md bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary" type="submit">
            Submit volunteer application
          </button>
        </form>
      )}

      <ConfirmationDialog
        confirmLabel="Submit application"
        description={`Selected opportunity: ${pendingShift}. Confirming submits the application for organizer review.`}
        onClose={() => setDialogOpen(false)}
        onConfirm={confirmPreview}
        open={dialogOpen}
        title="Review volunteer application"
      />
    </section>
  );
}