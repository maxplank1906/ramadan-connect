import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export async function approveOrganizer(userId: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("approve_organizer", { target_user_id: userId });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Organizer could not be approved.") } : { data: true, error: null };
}

export async function moderateCampaign(campaignId: string, decision: "Published" | "Rejected", note?: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("moderate_campaign", { target_campaign_id: campaignId, decision, note: note || null });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Campaign moderation failed.") } : { data: true, error: null };
}

export async function rejectOrganizerApplication(userId: string, reason: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("reject_organizer_application", { target_user_id: userId, reason });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Organizer application could not be rejected.") } : { data: true, error: null };
}

export async function requestOrganizerInformation(userId: string, note: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("request_organizer_information", { target_user_id: userId, request_note: note });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Additional information could not be requested.") } : { data: true, error: null };
}

export async function suspendCampaign(campaignId: string, reason: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("suspend_campaign", { target_campaign_id: campaignId, reason });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Campaign could not be suspended.") } : { data: true, error: null };
}

export async function suspendOrRestoreUser(userId: string, suspended: boolean, reason: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = suspended
    ? await supabase.rpc("restore_user_account", { target_user_id: userId })
    : await supabase.rpc("suspend_user_account", { target_user_id: userId, reason });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Account status could not be changed.") } : { data: true, error: null };
}

export async function getSignedOrganizerDocument(storagePath: string): Promise<ServiceResult<string>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase.storage.from("organizer-documents").createSignedUrl(storagePath, 300);
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Secure document link could not be created.") };
  return data?.signedUrl
    ? { data: data.signedUrl, error: null }
    : { data: null, error: "Secure document link was not returned." };
}

export async function resolveReport(reportId: string, resolution: string, status: "resolved" | "dismissed"): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("resolve_content_report", { target_report_id: reportId, resolution, status });
  return error ? { data: null, error: getSupabaseErrorMessage(error, "Report could not be resolved.") } : { data: true, error: null };
}
