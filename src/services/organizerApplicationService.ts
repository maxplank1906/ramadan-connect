import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export interface OrganizerApplicationValues {
  organizationName: string;
  city: string;
  contactEmail: string;
  contactPhone: string;
  description: string;
  reason: string;
}

export async function submitOrganizerApplication(userId: string, values: OrganizerApplicationValues): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data: existing, error: lookupError } = await supabase
    .from("organizer_applications")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();
  if (lookupError) return { data: null, error: getSupabaseErrorMessage(lookupError, "Organizer application could not be loaded.") };
  const fields = {
    organization_name: values.organizationName.trim(),
    city: values.city,
    contact_email: values.contactEmail.trim(),
    contact_phone: values.contactPhone.trim() || null,
    description: values.description.trim(),
    submitted_reason: values.reason.trim(),
  };
  const { error } = existing
    ? await supabase.from("organizer_applications").update(fields).eq("id", existing.id)
    : await supabase.from("organizer_applications").insert({ ...fields, user_id: userId, status: "pending" });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Organizer application could not be submitted.") }
    : { data: true, error: null };
}
