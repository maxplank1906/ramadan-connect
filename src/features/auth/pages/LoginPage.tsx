import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, Navigate, useLocation } from "react-router";
import { useForm } from "react-hook-form";
import { Button } from "../../../components/ui/Button";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Input } from "../../../components/ui/Input";
import { Loading } from "../../../components/ui/Loading";
import { AuthPageShell } from "../components/AuthPageShell";
import { AuthServiceNotice } from "../components/AuthServiceNotice";
import { useAuth } from "../AuthProvider";
import { loginSchema } from "../authSchemas";
import type { LoginValues } from "../authSchemas";

interface RedirectState {
  from?: { pathname?: string; search?: string; hash?: string };
}

export function LoginPage() {
  const { accountError, isLoading, signIn, resendEmailConfirmation, user } = useAuth();
  const location = useLocation();
  const redirectFrom = (location.state as RedirectState | null)?.from;
  const redirectPath = redirectFrom?.pathname ? `${redirectFrom.pathname}${redirectFrom.search ?? ""}${redirectFrom.hash ?? ""}` : undefined;
  const [formError, setFormError] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [canResendConfirmation, setCanResendConfirmation] = useState(false);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  if (isLoading) return <div className="mx-auto max-w-3xl px-5 py-20 sm:px-8"><Loading label="Checking session..." /></div>;
  if (user && !accountError) return <Navigate replace to={redirectPath?.startsWith("/") ? redirectPath : "/dashboard"} />;

  async function onSubmit(values: LoginValues) {
    setFormError("");
    setConfirmationMessage("");
    setCanResendConfirmation(false);
    const error = await signIn(values);
    if (error) {
      setFormError(error);
      setCanResendConfirmation(error.toLowerCase().includes("confirm your email"));
    }
  }

  async function resendConfirmation() {
    setConfirmationMessage("");
    setFormError("");
    const email = form.getValues("email").trim();
    if (!email) {
      setFormError("Enter your email address first.");
      return;
    }
    const error = await resendEmailConfirmation(email);
    if (error) setFormError(error);
    else setConfirmationMessage("A new confirmation link was sent. Check your inbox and spam folder.");
  }

  return (
    <AuthPageShell
      description="Sign in to manage your own activity or access an organization dashboard you are authorized to use."
      eyebrow="Welcome back"
      title="Log in"
    >
      <AuthServiceNotice />
      {accountError ? <div className="mb-5"><ErrorMessage message={accountError} title="Account permissions unavailable" /></div> : null}
      {formError ? <div className="mb-5"><ErrorMessage message={formError} title="Login failed" /></div> : null}
      {confirmationMessage ? <p aria-live="polite" className="mb-5 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{confirmationMessage}</p> : null}
      <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
        <Input autoComplete="email" error={form.formState.errors.email?.message} label="Email" required type="email" {...form.register("email")} />
        <Input autoComplete="current-password" error={form.formState.errors.password?.message} label="Password" required type="password" {...form.register("password")} />
        <div className="flex justify-end">
          <Link className="text-sm font-semibold text-forest underline underline-offset-2" to="/forgot-password">Forgot password?</Link>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button className="w-full sm:w-fit" type="submit">Log in</Button>
          {canResendConfirmation ? <Button className="w-full sm:w-fit" onClick={() => void resendConfirmation()} type="button" variant="secondary">Resend confirmation email</Button> : null}
        </div>
      </form>
      <p className="mt-6 text-sm text-ink/70">
        New to Ramadan Connect? <Link className="font-semibold text-forest underline underline-offset-2" state={location.state} to="/sign-up">Create an account</Link>
      </p>
    </AuthPageShell>
  );
}
