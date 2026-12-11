import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export interface VolunteerRegistration {
  id: string;
  campaign_id: string;
  volunteer_id: string;
  status: string;
  message: string;
  created_at: string;
}

export async function listCampaignOpportunities(campaignId: string) {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("volunteer_opportunities")
    .select("id,title,description,slots,status,starts_at,ends_at")
    .eq("campaign_id", campaignId)
    .eq("status", "open")
    .order("starts_at", { ascending: true });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Volunteer opportunities could not be loaded.") }
    : { data: data ?? [], error: null };
}

export async function submitVolunteerApplication(opportunityId: string, applicantUserId: string, note?: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("volunteer_applications").insert({
    opportunity_id: opportunityId,
    applicant_user_id: applicantUserId,
    application_note: note ?? null,
  });
  if (error?.code === "23505") return { data: null, error: "You have already submitted an application for this opportunity." };
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Volunteer application could not be submitted.") }
    : { data: true, error: null };
}

export async function listCampaignVolunteerRegistrations(campaignIds: string[]): Promise<ServiceResult<VolunteerRegistration[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!campaignIds.length) return { data: [], error: null };
  const { data, error } = await supabase
    .from("volunteer_registrations")
    .select("*")
    .in("campaign_id", campaignIds)
    .order("created_at", { ascending: false });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Volunteer registrations could not be loaded.") }
    : { data: (data ?? []) as VolunteerRegistration[], error: null };
}

export async function decideVolunteerRegistration(registrationId: string, status: "accepted" | "rejected"): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase
    .from("volunteer_registrations")
    .update({ status })
    .eq("id", registrationId);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Volunteer status could not be updated.") }
    : { data: true, error: null };
}
