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
import { forgotPasswordSchema } from "../authSchemas";

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export function ForgotPasswordPage() {
  const { sendPasswordReset } = useAuth();
  const [errorMessage, setErrorMessage] = useState("");
  const [sent, setSent] = useState(false);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setErrorMessage("");
    const error = await sendPasswordReset(values.email);
    if (error) {
      setErrorMessage(error);
      return;
    }
    setSent(true);
  }

  return (
    <AuthPageShell
      description="Enter your account email and we will send a password reset link if it matches an account."
      eyebrow="Account recovery"
      title="Forgot your password?"
    >
      <AuthServiceNotice />
      {errorMessage ? <div className="mb-5"><ErrorMessage message={errorMessage} title="Reset link could not be sent" /></div> : null}
      {sent ? (
        <div className="rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm leading-6 text-forest" role="status">
          If an account matches that email, password reset instructions have been sent. Check your inbox and spam folder.
        </div>
      ) : (
        <form className="grid gap-4" noValidate onSubmit={form.handleSubmit(onSubmit)}>
          <Input autoComplete="email" error={form.formState.errors.email?.message} label="Email" required type="email" {...form.register("email")} />
          <Button className="w-full sm:w-fit" type="submit">Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-sm"><Link className="font-semibold text-forest underline underline-offset-2" to="/sign-in">Return to login</Link></p>
    </AuthPageShell>
  );
}
