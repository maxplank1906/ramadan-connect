import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Input } from "../../../components/ui/Input";
import { cityValues } from "../authSchemas";
import { useAuth } from "../AuthProvider";
import { StepWizard } from "./StepWizard";
import { clearWizardDraft, readWizardDraft, writeWizardDraft } from "./wizardDraft";
import { submitOrganizerApplication } from "../../../services/organizerApplicationService";

const applicationSchema = z.object({
  organizationName: z.string().trim().min(2, "Enter your organization name.").max(120),
  city: z.enum(cityValues),
  contactEmail: z.string().trim().email("Enter a valid contact email.").max(254),
  contactPhone: z.string().trim().max(32, "Phone number must be 32 characters or fewer."),
  description: z.string().trim().min(20, "Add at least 20 characters about your organization.").max(2000),
  reason: z.string().trim().min(10, "Tell us briefly why your organization wants to join.").max(2000),
});
type ApplicationValues = z.infer<typeof applicationSchema>;

const steps = ["Organization", "Contact and mission", "Review"];

export function OrganizerApplicationWizard() {
  const { profile, user } = useAuth();
  const draftKey = `ramadan-connect-organizer-application-${user?.id ?? "guest"}`;
  const [draft] = useState(() => readWizardDraft<ApplicationValues>(draftKey));
  const [step, setStep] = useState(() => Math.min(draft?.step ?? 0, steps.length - 1));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const form = useForm<ApplicationValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      organizationName: draft?.values.organizationName ?? "",
      city: draft?.values.city ?? profile?.preferred_city as ApplicationValues["city"] ?? "Other",
      contactEmail: draft?.values.contactEmail ?? user?.email ?? "",
      contactPhone: draft?.values.contactPhone ?? profile?.phone ?? "",
      description: draft?.values.description ?? "",
      reason: draft?.values.reason ?? "",
    },
  });

  useEffect(() => {
    const persist = (values: ApplicationValues) => writeWizardDraft(draftKey, step, values);
    persist(form.getValues());
    const subscription = form.watch((values) => persist(values as ApplicationValues));
    return () => subscription.unsubscribe();
  }, [draftKey, form, step]);

  async function submit(values: ApplicationValues) {
    if (!user) return;
    setSaving(true);
    setError("");
    setNotice("");
    const result = await submitOrganizerApplication(user.id, values);
    if (result.error) setError(result.error);
    else {
      clearWizardDraft(draftKey);
      setNotice("Your organization information was sent for administrator review.");
    }
    setSaving(false);
  }

  return (
    <div className="mt-6 rounded-2xl border border-gold/40 bg-white p-5 shadow-soft sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-forest-secondary">Organizer verification</p>
      <h2 className="mt-2 font-display text-2xl text-forest">Tell us about your organization</h2>
      <p className="mt-2 text-sm leading-6 text-ink/65">An administrator reviews this information before organizer tools become available. Your progress saves on this device.</p>
      {error ? <div className="mt-4"><ErrorMessage message={error} title="Application was not submitted" /></div> : null}
      {notice ? <p aria-live="polite" className="mt-4 rounded-xl border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{notice}</p> : null}
      <form className="mt-5" noValidate onSubmit={form.handleSubmit(submit)}>
        <StepWizard
          busy={saving}
          onNext={async () => {
            const fields = [
              ["organizationName", "city"],
              ["contactEmail", "contactPhone", "description", "reason"],
              [],
            ][step] as (keyof ApplicationValues)[];
            if (fields.length && !(await form.trigger(fields, { shouldFocus: true }))) return;
            if (step < steps.length - 1) setStep((current) => current + 1);
          }}
          onStepChange={setStep}
          saved={Boolean(draft)}
          step={step}
          steps={steps}
          submitLabel="Send for review"
        >
          {step === 0 ? <div className="grid gap-4 sm:grid-cols-2">
            <Input autoComplete="organization" error={form.formState.errors.organizationName?.message} label="Organization name" required {...form.register("organizationName")} />
            <label className="grid gap-1.5 text-sm font-semibold text-ink">City
              <select className="min-h-11 rounded-md border border-forest/20 bg-white px-3.5 text-base font-normal" {...form.register("city")}>
                {cityValues.map((city) => <option key={city}>{city}</option>)}
              </select>
            </label>
          </div> : null}
          {step === 1 ? <div className="grid gap-4">
            <Input autoComplete="email" error={form.formState.errors.contactEmail?.message} label="Organization contact email" required type="email" {...form.register("contactEmail")} />
            <Input autoComplete="tel" error={form.formState.errors.contactPhone?.message} label="Contact phone (optional)" {...form.register("contactPhone")} />
            <label className="grid gap-1.5 text-sm font-semibold text-ink">Organization description
              <textarea className="min-h-24 rounded-md border border-forest/20 bg-white px-3 py-2 text-sm font-normal" maxLength={2000} {...form.register("description")} />
              {form.formState.errors.description?.message ? <span className="font-normal text-red-800" role="alert">{form.formState.errors.description.message}</span> : null}
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink">Why are you requesting organizer access?
              <textarea className="min-h-24 rounded-md border border-forest/20 bg-white px-3 py-2 text-sm font-normal" maxLength={2000} {...form.register("reason")} />
              {form.formState.errors.reason?.message ? <span className="font-normal text-red-800" role="alert">{form.formState.errors.reason.message}</span> : null}
            </label>
          </div> : null}
          {step === 2 ? <div className="grid gap-3 rounded-xl bg-cream p-5 text-sm">
            <h3 className="font-display text-xl text-forest">Review application</h3>
            <p><strong>Organization:</strong> {form.watch("organizationName") || "Not entered"} · {form.watch("city")}</p>
            <p><strong>Contact:</strong> {form.watch("contactEmail") || "Not entered"} · {form.watch("contactPhone") || "No phone provided"}</p>
            <p><strong>About:</strong> {form.watch("description") || "Not entered"}</p>
            <p><strong>Request:</strong> {form.watch("reason") || "Not entered"}</p>
            <p className="text-xs leading-5 text-ink/60">Submitting does not grant publishing access. You can edit and resubmit while the request is pending.</p>
          </div> : null}
        </StepWizard>
      </form>
    </div>
  );
}
