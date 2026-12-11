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

export interface VolunteerOpportunity {
  id: string;
  title: string;
  description: string;
  slots: number;
  remaining: number;
  starts_at: string | null;
  ends_at: string | null;
}

export interface MyVolunteerApplication {
  id: string;
  opportunity_id: string;
  status: string;
  created_at: string;
  opportunityTitle: string;
  startsAt: string | null;
  endsAt: string | null;
  campaignId: string | null;
  campaignTitle: string;
}

export function formatShiftWindow(startsAt: string | null, endsAt: string | null) {
  if (!startsAt) return "Time to be confirmed";
  const options = { timeZone: "Asia/Karachi" } as const;
  const day = new Intl.DateTimeFormat("en-PK", { ...options, weekday: "short", day: "numeric", month: "short" }).format(new Date(startsAt));
  const time = new Intl.DateTimeFormat("en-PK", { ...options, hour: "numeric", minute: "2-digit" });
  return `${day} · ${time.format(new Date(startsAt))}${endsAt ? ` to ${time.format(new Date(endsAt))}` : ""}`;
}

export async function listCampaignOpportunities(campaignId: string): Promise<ServiceResult<VolunteerOpportunity[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const [opportunities, availability] = await Promise.all([
    supabase
      .from("volunteer_opportunities")
      .select("id,title,description,slots,status,starts_at,ends_at")
      .eq("campaign_id", campaignId)
      .eq("status", "open")
      .order("starts_at", { ascending: true }),
    supabase
      .from("volunteer_opportunity_availability")
      .select("opportunity_id,remaining")
      .eq("campaign_id", campaignId),
  ]);
  if (opportunities.error) return { data: null, error: getSupabaseErrorMessage(opportunities.error, "Volunteer shifts could not be loaded.") };
  if (availability.error) return { data: null, error: getSupabaseErrorMessage(availability.error, "Volunteer availability could not be loaded.") };
  const remaining = new Map((availability.data ?? []).map((row) => [row.opportunity_id as string, Number(row.remaining)]));
  return {
    data: (opportunities.data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      description: row.description,
      slots: row.slots,
      remaining: remaining.get(row.id) ?? row.slots,
      starts_at: row.starts_at,
      ends_at: row.ends_at,
    })),
    error: null,
  };
}

export async function listMyVolunteerApplications(userId: string): Promise<ServiceResult<MyVolunteerApplication[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("volunteer_applications")
    .select("id,opportunity_id,status,created_at,volunteer_opportunities(title,starts_at,ends_at,campaign_id,campaigns(title))")
    .eq("applicant_user_id", userId)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Your volunteer applications could not be loaded.") };
  type Row = {
    id: string; opportunity_id: string; status: string; created_at: string;
    volunteer_opportunities: { title: string; starts_at: string | null; ends_at: string | null; campaign_id: string; campaigns: { title: string } | null } | null;
  };
  return {
    data: ((data ?? []) as unknown as Row[]).map((row) => ({
      id: row.id,
      opportunity_id: row.opportunity_id,
      status: row.status,
      created_at: row.created_at,
      opportunityTitle: row.volunteer_opportunities?.title ?? "Volunteer shift",
      startsAt: row.volunteer_opportunities?.starts_at ?? null,
      endsAt: row.volunteer_opportunities?.ends_at ?? null,
      campaignId: row.volunteer_opportunities?.campaign_id ?? null,
      campaignTitle: row.volunteer_opportunities?.campaigns?.title ?? "Campaign no longer listed",
    })),
    error: null,
  };
}

export async function submitVolunteerApplication(opportunityId: string, applicantUserId: string, note?: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("volunteer_applications").insert({
    opportunity_id: opportunityId,
    applicant_user_id: applicantUserId,
    application_note: note ?? null,
  });
  if (error?.code === "23505") return { data: null, error: "You have already applied for this shift." };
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
