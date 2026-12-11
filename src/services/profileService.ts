import { supabase } from "../lib/supabase";
import type { ProfileSetupValues } from "../features/auth/authSchemas";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export async function getProfile(userId: string) {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("profiles")
    .select("user_id,full_name,phone,preferred_city,requested_activities,organizer_status,created_at")
    .eq("user_id", userId)
    .maybeSingle();
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Profile could not be loaded.") }
    : { data, error: null };
}

export async function getRoles(userId: string) {
  if (!supabase) return { data: [] as string[], error: "Supabase is not configured." };
  const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", userId);
  return error
    ? { data: [] as string[], error: getSupabaseErrorMessage(error, "Account roles could not be loaded.") }
    : { data: (data ?? []).map((row) => row.role as string), error: null };
}

export async function updateProfile(userId: string, values: ProfileSetupValues): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: values.fullName,
      phone: values.phone || null,
      preferred_city: values.preferredCity,
      requested_activities: values.intendedActivities,
    })
    .eq("user_id", userId)
    .select("user_id")
    .maybeSingle();
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Profile could not be updated.") };
  if (!data) return { data: null, error: "Your profile record is unavailable." };
  return { data: true, error: null };
}
