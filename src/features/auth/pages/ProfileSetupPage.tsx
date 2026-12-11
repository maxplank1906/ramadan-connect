import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Input } from "../../../components/ui/Input";
import { Loading } from "../../../components/ui/Loading";
import { AuthPageShell } from "../components/AuthPageShell";
import { ActivitySelector } from "../components/ActivitySelector";
import { StepWizard } from "../components/StepWizard";
import { clearWizardDraft, readWizardDraft, writeWizardDraft } from "../components/wizardDraft";
import { useAuth } from "../AuthProvider";
import { cityValues, profileSetupSchema } from "../authSchemas";
import type { PreferredCity, ProfileSetupValues } from "../authSchemas";

function safeCity(value: string | undefined): PreferredCity {
  return cityValues.includes(value as PreferredCity) ? value as PreferredCity : "Other";
}

export function ProfileSetupPage() {
  const { accountError, isLoading, profile, updateProfile, user } = useAuth();
  const [formError, setFormError] = useState("");
  const [saved, setSaved] = useState(false);
  const draftKey = `ramadan-connect-profile-draft-${user?.id ?? "guest"}`;
  const [draft] = useState(() => readWizardDraft<ProfileSetupValues>(draftKey));
  const [step, setStep] = useState(() => Math.min(draft?.step ?? 0, 2));
  const form = useForm<ProfileSetupValues>({
    resolver: zodResolver(profileSetupSchema),
    defaultValues: {
      fullName: draft?.values.fullName ?? "",
      phone: draft?.values.phone ?? "",
      preferredCity: draft?.values.preferredCity ?? "Other",
      intendedActivities: draft?.values.intendedActivities ?? [],
    },
  });
  const { reset } = form;
  const selectedActivities = form.watch("intendedActivities");

  useEffect(() => {
    const subscription = form.watch((values) => {
      writeWizardDraft(draftKey, step, values as ProfileSetupValues);
    });
    return () => subscription.unsubscribe();
  }, [draftKey, form, step]);

  useEffect(() => {
    if (!profile || (draft && Object.keys(draft.values).length > 0)) return;
    reset({
      fullName: profile.full_name,
      phone: profile.phone ?? "",
      preferredCity: safeCity(profile.preferred_city),
      intendedActivities: profile.requested_activities,
    });
  }, [draft, profile, reset]);

  if (isLoading) return <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8"><Loading label="Loading your profile..." /></div>;
  if (!user) return <AuthPageShell eyebrow="Profile setup" title="Sign in to continue" description="Profile setup is available after you create an account or confirm your email."><Link className="font-semibold text-forest underline underline-offset-2" to="/sign-in">Go to login</Link></AuthPageShell>;

  async function onSubmit(values: ProfileSetupValues) {
    setFormError("");
    setSaved(false);
    const error = await updateProfile(values);
    if (error) {
      setFormError(error);
      return;
    }
    clearWizardDraft(draftKey);
    setSaved(true);
  }

  return (
    <AuthPageShell
      description="Complete the basic details used for your account and preferred community activity."
      eyebrow="Profile setup"
      title="A little about you"
    >
      {accountError ? <div className="mb-5"><ErrorMessage message={accountError} title="Profile permissions unavailable" /></div> : null}
      {formError ? <div className="mb-5"><ErrorMessage message={formError} title="Profile was not saved" /></div> : null}
      {saved ? <p aria-live="polite" className="mb-5 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">Profile saved.</p> : null}
      {profile?.organizer_status === "pending" ? (
        <p className="mb-5 rounded-md border border-gold/50 bg-cream px-4 py-3 text-sm leading-6 text-ink/70" role="status">
          Organizer access is pending review. Selecting Organizer does not grant publishing permissions.
        </p>
      ) : null}

      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <StepWizard
          busy={Boolean(accountError) || form.formState.isSubmitting}
          onNext={async () => {
            const fields = [["fullName", "phone"], ["preferredCity", "intendedActivities"], []][step] as (keyof ProfileSetupValues)[];
            if (fields.length && !(await form.trigger(fields, { shouldFocus: true }))) return;
            if (step < 2) setStep((current) => current + 1);
          }}
          onStepChange={setStep}
          saved={Boolean(draft)}
          step={step}
          steps={["Personal details", "Preferences", "Review"]}
          submitLabel="Save profile"
        >
          {step === 0 ? <div className="grid gap-4">
            <p className="text-sm leading-6 text-ink/65">These details help organizers and community teams coordinate with you.</p>
            <Input autoComplete="name" error={form.formState.errors.fullName?.message} label="Full name" required {...form.register("fullName")} />
            <Input autoComplete="tel" error={form.formState.errors.phone?.message} label="Phone number (optional)" type="tel" {...form.register("phone")} />
          </div> : null}
          {step === 1 ? <div className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-ink" htmlFor="profile-city">
              Preferred city
              <select className="min-h-11 rounded-md border border-forest/20 bg-white px-3.5 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary" id="profile-city" {...form.register("preferredCity")}>
                {cityValues.map((city) => <option key={city} value={city}>{city}</option>)}
              </select>
            </label>
            <ActivitySelector
              error={form.formState.errors.intendedActivities?.message}
              onChange={(activities) => form.setValue("intendedActivities", activities, { shouldValidate: true })}
              selected={selectedActivities}
            />
            <p className="rounded-md bg-cream px-4 py-3 text-xs leading-5 text-ink/65">Activity preferences are private to your profile. Assistance-seeker preferences do not create a public profile or assistance request.</p>
          </div> : null}
          {step === 2 ? <div className="grid gap-3 rounded-xl bg-cream p-5 text-sm">
            <h2 className="font-display text-xl text-forest">Review your profile</h2>
            <p><strong>Name:</strong> {form.watch("fullName") || "Not entered"}</p>
            <p><strong>Phone:</strong> {form.watch("phone") || "Not provided"}</p>
            <p><strong>City:</strong> {form.watch("preferredCity")}</p>
            <p><strong>Activities:</strong> {selectedActivities.join(", ") || "None selected"}</p>
            <p className="text-xs leading-5 text-ink/60">Your activity preferences are not public and do not grant administrator or organizer permissions.</p>
            <Link className="mt-2 inline-flex w-fit min-h-10 items-center text-sm font-semibold text-forest underline underline-offset-2" to="/dashboard">Go to dashboard</Link>
          </div> : null}
        </StepWizard>
      </form>
    </AuthPageShell>
  );
}
