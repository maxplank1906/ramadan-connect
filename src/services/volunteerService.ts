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

export interface OpenVolunteerOpportunity extends VolunteerOpportunity {
  campaign_id: string;
  campaignTitle: string;
  city: string;
  eventDate: string;
  mealTarget: number;
  mealsDistributed: number;
}

export interface OrganizerVolunteerApplication {
  id: string;
  campaign_id: string;
  campaign_title: string;
  opportunity_title: string;
  applicant_user_id: string;
  application_note: string | null;
  status: string;
  created_at: string;
  starts_at: string | null;
  ends_at: string | null;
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

export async function listOpenVolunteerOpportunities(): Promise<ServiceResult<OpenVolunteerOpportunity[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const [opportunities, availability] = await Promise.all([
    supabase
      .from("volunteer_opportunities")
      .select("id,campaign_id,title,description,slots,status,starts_at,ends_at,campaigns!inner(title,city,event_date,status,visibility,meal_target,confirmed_meals_distributed)")
      .eq("status", "open")
      .eq("campaigns.status", "Published")
      .eq("campaigns.visibility", "public")
      .order("starts_at", { ascending: true }),
    supabase.from("volunteer_opportunity_availability").select("opportunity_id,remaining"),
  ]);
  if (opportunities.error) return { data: null, error: getSupabaseErrorMessage(opportunities.error, "Open volunteer shifts could not be loaded.") };
  if (availability.error) return { data: null, error: getSupabaseErrorMessage(availability.error, "Volunteer availability could not be loaded.") };
  type Row = {
    id: string; campaign_id: string; title: string; description: string; slots: number;
    starts_at: string | null; ends_at: string | null;
    campaigns: { title: string; city: string; event_date: string; meal_target: number; confirmed_meals_distributed: number } | null;
  };
  const remaining = new Map((availability.data ?? []).map((row) => [row.opportunity_id as string, Number(row.remaining)]));
  return {
    data: ((opportunities.data ?? []) as unknown as Row[])
      .filter((row) => row.campaigns !== null)
      .map((row) => ({
        id: row.id,
        campaign_id: row.campaign_id,
        title: row.title,
        description: row.description,
        slots: row.slots,
        remaining: remaining.get(row.id) ?? row.slots,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
        campaignTitle: row.campaigns?.title ?? "Campaign",
        city: row.campaigns?.city ?? "",
        eventDate: row.campaigns?.event_date ?? "",
        mealTarget: Number(row.campaigns?.meal_target ?? 0),
        mealsDistributed: Number(row.campaigns?.confirmed_meals_distributed ?? 0),
      }))
      .filter((opportunity) => opportunity.remaining > 0),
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
  if (error?.code === "P0001") {
    const message = String(error.message ?? "").toLowerCase();
    if (message.includes("full")) return { data: null, error: "This shift is full and no longer has places available." };
    if (message.includes("not accepting")) return { data: null, error: "This shift is closed and is no longer accepting applications." };
  }
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Volunteer application could not be submitted.") }
    : { data: true, error: null };
}

export async function listCampaignVolunteerApplications(campaignIds: string[]): Promise<ServiceResult<OrganizerVolunteerApplication[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!campaignIds.length) return { data: [], error: null };
  const { data, error } = await supabase
    .from("volunteer_applications")
    .select("id,applicant_user_id,application_note,status,created_at,volunteer_opportunities!inner(campaign_id,title,starts_at,ends_at,campaigns(title))")
    .in("volunteer_opportunities.campaign_id", campaignIds)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Volunteer shift applications could not be loaded.") };
  type Row = {
    id: string; applicant_user_id: string; application_note: string | null; status: string; created_at: string;
    volunteer_opportunities: {
      campaign_id: string; title: string; starts_at: string | null; ends_at: string | null;
      campaigns: { title: string } | null;
    } | null;
  };
  return {
    data: ((data ?? []) as unknown as Row[]).map((row) => ({
      id: row.id,
      applicant_user_id: row.applicant_user_id,
      application_note: row.application_note,
      status: row.status,
      created_at: row.created_at,
      campaign_id: row.volunteer_opportunities?.campaign_id ?? "",
      campaign_title: row.volunteer_opportunities?.campaigns?.title ?? "Campaign",
      opportunity_title: row.volunteer_opportunities?.title ?? "Volunteer shift",
      starts_at: row.volunteer_opportunities?.starts_at ?? null,
      ends_at: row.volunteer_opportunities?.ends_at ?? null,
    })),
    error: null,
  };
}

export async function decideVolunteerApplication(applicationId: string, status: "confirmed" | "rejected"): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("volunteer_applications")
    .update({ status })
    .eq("id", applicationId)
    .eq("status", "submitted")
    .select("id")
    .maybeSingle();
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Volunteer application could not be updated.") };
  return data
    ? { data: true, error: null }
    : { data: null, error: "This application has already been updated. Refresh the workspace and try again." };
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

export interface ManagedOpportunity {
  id: string;
  campaign_id: string;
  title: string;
  description: string;
  slots: number;
  status: "open" | "closed" | "cancelled";
  starts_at: string | null;
  ends_at: string | null;
}

/** Shifts on the organizer's own campaigns (RLS limits rows to campaigns the caller manages). */
export async function listManagedOpportunities(campaignIds: string[]): Promise<ServiceResult<ManagedOpportunity[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!campaignIds.length) return { data: [], error: null };
  const { data, error } = await supabase
    .from("volunteer_opportunities")
    .select("id,campaign_id,title,description,slots,status,starts_at,ends_at")
    .in("campaign_id", campaignIds)
    .order("starts_at", { ascending: true, nullsFirst: false });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Volunteer shifts could not be loaded.") }
    : { data: (data ?? []) as ManagedOpportunity[], error: null };
}

export async function createVolunteerOpportunity(input: {
  campaignId: string;
  organizationId: string;
  title: string;
  description: string;
  slots: number;
  startsAt: string;
  endsAt: string;
}): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!Number.isInteger(input.slots) || input.slots < 1 || input.slots > 500) return { data: null, error: "Volunteer places must be a whole number between 1 and 500." };
  if (new Date(input.endsAt).getTime() <= new Date(input.startsAt).getTime()) return { data: null, error: "The shift must end after it starts." };
  const { error } = await supabase.from("volunteer_opportunities").insert({
    campaign_id: input.campaignId,
    organization_id: input.organizationId,
    title: input.title.trim(),
    description: input.description.trim(),
    slots: input.slots,
    status: "open",
    starts_at: input.startsAt,
    ends_at: input.endsAt,
  });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "The volunteer shift could not be created.") }
    : { data: true, error: null };
}

export async function setOpportunityStatus(opportunityId: string, status: "open" | "closed"): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase.from("volunteer_opportunities").update({ status }).eq("id", opportunityId).select("id").maybeSingle();
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "The shift could not be updated.") };
  return data ? { data: true, error: null } : { data: null, error: "The shift was not updated. Refresh and try again." };
}
