import { supabase } from "../lib/supabase";
import type { LoginValues, SignUpValues } from "../features/auth/authSchemas";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export async function signUp(values: SignUpValues): Promise<ServiceResult<{ needsEmailConfirmation: boolean }>> {
  if (!supabase) return { data: null, error: "Authentication is not configured." };
  const { data, error } = await supabase.auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      emailRedirectTo: `${window.location.origin}/profile-setup`,
      data: {
        full_name: values.fullName,
        phone: values.phone || null,
        preferred_city: values.preferredCity,
        intended_activities: values.intendedActivities,
      },
    },
  });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Sign up could not be completed.") };
  return { data: { needsEmailConfirmation: !data.session }, error: null };
}

export async function signIn(values: LoginValues): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Authentication is not configured." };
  const { error } = await supabase.auth.signInWithPassword(values);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Login could not be completed.") }
    : { data: true, error: null };
}

export async function resendEmailConfirmation(email: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Authentication is not configured." };
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${window.location.origin}/profile-setup` },
  });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Confirmation email could not be sent.") }
    : { data: true, error: null };
}

export async function sendPasswordReset(email: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Authentication is not configured." };
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/password-reset`,
  });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Password reset could not be requested.") }
    : { data: true, error: null };
}

export async function updatePassword(password: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Authentication is not configured." };
  const { error } = await supabase.auth.updateUser({ password });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Password could not be updated.") }
    : { data: true, error: null };
}

export async function signOut(): Promise<ServiceResult<true>> {
  if (!supabase) return { data: true, error: null };
  const { error } = await supabase.auth.signOut();
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Sign out could not be completed.") }
    : { data: true, error: null };
}
