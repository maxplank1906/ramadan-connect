import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export interface OrganizerCampaign {
  id: string;
  organization_id: string;
  title: string;
  category: string;
  description: string;
  cover_image_url: string | null;
  location: string;
  city: string;
  event_date: string;
  start_time: string;
  end_time: string;
  meal_target: number;
  required_volunteers: number;
  required_resources: string;
  contact_details: string;
  visibility: "private" | "public";
  status: "Draft" | "Pending approval" | "Published" | "Active" | "Completed" | "Rejected" | "Cancelled";
  confirmed_meals_distributed: number;
  review_note: string | null;
}

export async function listOwnCampaigns(userId: string): Promise<ServiceResult<OrganizerCampaign[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaigns")
    .select("*")
    .eq("owner_id", userId)
    .order("event_date", { ascending: true });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Campaigns could not be loaded.") }
    : { data: (data ?? []) as OrganizerCampaign[], error: null };
}

export async function saveCampaign(editingId: string | null, userId: string, organizationId: string, values: Omit<OrganizerCampaign, "id" | "organization_id" | "confirmed_meals_distributed" | "review_note" | "status">): Promise<ServiceResult<OrganizerCampaign>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const payload = { ...values, organization_id: organizationId, owner_id: userId, visibility: "private" };
  const query = editingId
    ? supabase.from("campaigns").update(payload).eq("id", editingId).select("*").maybeSingle()
    : supabase.from("campaigns").insert({ ...payload, status: "Draft" }).select("*").maybeSingle();
  const { data, error } = await query;
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Campaign could not be saved.") };
  if (!data) return { data: null, error: "Campaign record was not returned." };
  return { data: data as unknown as OrganizerCampaign, error: null };
}

export async function uploadCampaignCover(userId: string, campaignId: string, file: File): Promise<ServiceResult<string>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (file.size > 5 * 1024 * 1024) return { data: null, error: "The cover image must be 5 MB or smaller." };
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return { data: null, error: "Use a JPG, PNG, or WebP cover image." };
  const extension = file.name.split(".").pop()?.replace(/[^a-z0-9]/gi, "") || "jpg";
  const path = `${userId}/${campaignId}/cover.${extension}`;
  const { error } = await supabase.storage.from("campaign-covers").upload(path, file, { upsert: true, contentType: file.type });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Cover image could not be uploaded.") };
  return { data: supabase.storage.from("campaign-covers").getPublicUrl(path).data.publicUrl, error: null };
}

export async function submitCampaignForReview(campaignId: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("submit_campaign_for_review", { target_campaign_id: campaignId });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Campaign could not be submitted.") }
    : { data: true, error: null };
}

export async function updateCampaignStatus(campaignId: string, status: "Active" | "Completed" | "Cancelled"): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("campaigns").update({ status }).eq("id", campaignId);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Campaign status could not be updated.") }
    : { data: true, error: null };
}

export async function updateDistributionProgress(campaignId: string, distributed: number): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("campaigns").update({ confirmed_meals_distributed: distributed }).eq("id", campaignId);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Distribution progress could not be updated.") }
    : { data: true, error: null };
}

export async function postCampaignUpdate(campaignId: string, authorId: string, title: string, message: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("campaign_updates").insert({ campaign_id: campaignId, author_id: authorId, title, message });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Campaign update could not be posted.") }
    : { data: true, error: null };
}
