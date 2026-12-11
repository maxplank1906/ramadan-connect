import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "../../../components/ui/Button";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Input } from "../../../components/ui/Input";
import { AuthPageShell } from "../components/AuthPageShell";
import { AuthServiceNotice } from "../components/AuthServiceNotice";
import { useAuth } from "../AuthProvider";
import { passwordResetSchema } from "../authSchemas";

type PasswordResetValues = z.infer<typeof passwordResetSchema>;

export function PasswordResetPage() {
  const { updatePassword, user } = useAuth();
  const [errorMessage, setErrorMessage] = useState("");
  const [updated, setUpdated] = useState(false);
  const form = useForm<PasswordResetValues>({
    resolver: zodResolver(passwordResetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: PasswordResetValues) {
    setErrorMessage("");
    const error = await updatePassword(values.password);
    if (error) {
      setErrorMessage(error);
      return;
    }
    setUpdated(true);
    form.reset();
  }

  return (
    <AuthPageShell
      description="Choose a new password for your Ramadan Connect account."
      eyebrow="Password recovery"
      title="Set a new password"
    >
      <AuthServiceNotice />
      {errorMessage ? <div className="mb-5"><ErrorMessage message={errorMessage} title="Password was not updated" /></div> : null}
      {updated ? (
        <div className="grid gap-4" role="status">
          <p className="rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm leading-6 text-forest">Your password has been updated.</p>
          <Link className="font-semibold text-forest underline underline-offset-2" to="/dashboard">Continue to your dashboard</Link>
        </div>
      ) : !user ? (
        <div className="grid gap-4">
          <p className="rounded-md bg-cream px-4 py-3 text-sm leading-6 text-ink/70">This reset link is invalid or has expired. Request a new link to continue.</p>
          <Link className="font-semibold text-forest underline underline-offset-2" to="/forgot-password">Request a new reset link</Link>
        </div>
      ) : (
        <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <Input autoComplete="new-password" error={form.formState.errors.password?.message} helpText="Use at least 10 characters." label="New password" required type="password" {...form.register("password")} />
          <Input autoComplete="new-password" error={form.formState.errors.confirmPassword?.message} label="Confirm new password" required type="password" {...form.register("confirmPassword")} />
          <Button className="w-full sm:w-fit" type="submit">Update password</Button>
        </form>
      )}
    </AuthPageShell>
  );
}
