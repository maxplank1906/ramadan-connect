import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { Button } from "../../../components/ui/Button";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Input } from "../../../components/ui/Input";
import { Loading } from "../../../components/ui/Loading";
import { AuthPageShell } from "../components/AuthPageShell";
import { AuthServiceNotice } from "../components/AuthServiceNotice";
import { ActivitySelector } from "../components/ActivitySelector";
import { useAuth } from "../AuthProvider";
import { cityValues, signUpSchema } from "../authSchemas";
import type { RequestedActivity, SignUpValues } from "../authSchemas";

const validRoleParams = new Set<RequestedActivity>(["donor", "volunteer", "organizer", "assistance_seeker"]);

export function SignUpPage() {
  const { isLoading, signUp, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectFrom = (location.state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from;
  const returnPath = redirectFrom?.pathname?.startsWith("/") ? `${redirectFrom.pathname}${redirectFrom.search ?? ""}${redirectFrom.hash ?? ""}` : null;
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get("role");
  const initialActivities: RequestedActivity[] =
    roleParam && validRoleParams.has(roleParam as RequestedActivity)
      ? [roleParam as RequestedActivity]
      : [];
  const [formError, setFormError] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      preferredCity: "Other",
      intendedActivities: initialActivities,
    },
  });
  const selectedActivities = form.watch("intendedActivities");

  if (isLoading) return <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8"><Loading label="Checking session..." /></div>;
  if (user) return <Navigate replace to={returnPath ?? "/dashboard"} />;

  async function onSubmit(values: SignUpValues) {
    setFormError("");
    setConfirmationMessage("");
    const result = await signUp(values);
    if (result.error) {
      setFormError(result.error);
      return;
    }
    if (result.needsEmailConfirmation) {
      setConfirmationMessage(returnPath
        ? "Check your email for a confirmation link, then sign in. Your saved donation will be waiting on the drive page."
        : "Check your email for a confirmation link. Your profile setup will continue after confirmation.");
      return;
    }
    navigate(returnPath ?? "/profile-setup");
  }

  return (
    <AuthPageShell
      description="Create an account to coordinate contributions, volunteer opportunities, or community initiatives."
      eyebrow="Create account"
      title="Join Ramadan Connect"
    >
      <AuthServiceNotice />
      {formError ? <div className="mb-5"><ErrorMessage message={formError} title="Sign up could not be completed" /></div> : null}
      {confirmationMessage ? <p aria-live="polite" className="mb-5 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm leading-6 text-forest" role="status">{confirmationMessage}</p> : null}

      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <Input autoComplete="name" error={form.formState.errors.fullName?.message} label="Full name" required {...form.register("fullName")} />
        <Input autoComplete="email" error={form.formState.errors.email?.message} label="Email" required type="email" {...form.register("email")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input autoComplete="new-password" error={form.formState.errors.password?.message} helpText="At least 10 characters." label="Password" required type="password" {...form.register("password")} />
          <Input autoComplete="new-password" error={form.formState.errors.confirmPassword?.message} label="Confirm password" required type="password" {...form.register("confirmPassword")} />
        </div>
        <Input autoComplete="tel" error={form.formState.errors.phone?.message} label="Phone number (optional)" type="tel" {...form.register("phone")} />

        <label className="grid gap-1.5 text-sm font-semibold text-ink" htmlFor="signup-city">
          Preferred city
          <select
            className="min-h-11 rounded-md border border-forest/20 bg-white px-3.5 text-base font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary"
            id="signup-city"
            {...form.register("preferredCity")}
          >
            {cityValues.map((city) => <option key={city} value={city}>{city}</option>)}
          </select>
          {form.formState.errors.preferredCity?.message ? <span className="text-sm font-normal text-red-800" role="alert">{form.formState.errors.preferredCity.message}</span> : null}
        </label>

        <ActivitySelector
          error={form.formState.errors.intendedActivities?.message}
          onChange={(activities) => form.setValue("intendedActivities", activities, { shouldValidate: true })}
          selected={selectedActivities}
        />

        <p className="rounded-md bg-cream px-4 py-3 text-xs leading-5 text-ink/65">
          Activity selections are private preferences. Organizer access stays pending until an administrator verifies it. Assistance-seeker preferences are never public.
        </p>

        <Button className="mt-1 w-full sm:w-fit" disabled={isLoading} type="submit">Create account</Button>
      </form>

      <p className="mt-6 text-sm text-ink/70">
        Already have an account? <Link className="font-semibold text-forest underline underline-offset-2" state={location.state} to="/sign-in">Log in</Link>
      </p>
    </AuthPageShell>
  );
}
