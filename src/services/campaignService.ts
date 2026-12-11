import { supabase } from "../lib/supabase";
import type { Campaign, CampaignStatus } from "../features/campaigns/types";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export interface CampaignRecord {
  id: string;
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
  confirmed_meals_distributed: number;
  required_volunteers: number;
  required_resources: string;
  contact_details: string;
  status: string;
  visibility: string;
  created_at: string;
  organization_id: string;
  funding_target_pkr: number;
  latitude: number | string | null;
  longitude: number | string | null;
  is_sample: boolean;
  organizations: { name: string; verified: boolean } | null;
}

interface FundingTotalRecord {
  campaign_id: string;
  raised_pkr: number | string;
  donation_count: number;
}

export interface CampaignUpdate {
  id: string;
  title: string;
  message: string;
  created_at: string;
}

export interface CampaignSupporter {
  id: string;
  display_name: string | null;
  is_anonymous: boolean;
  amount_pkr: number;
  donor_message: string | null;
  created_at: string;
}

const CAMPAIGN_COLUMNS = "id,title,category,description,cover_image_url,location,city,event_date,start_time,end_time,meal_target,confirmed_meals_distributed,required_volunteers,required_resources,contact_details,status,visibility,created_at,organization_id,funding_target_pkr,latitude,longitude,is_sample,organizations(name,verified)";

const FALLBACK_COVER = "https://images.pexels.com/photos/20475775/pexels-photo-20475775/free-photo-of-food-and-drinks-served-on-ramadan.jpeg?auto=compress&cs=tinysrgb&w=1400";

function campaignStatus(row: CampaignRecord, raised: number): CampaignStatus {
  if (row.status === "Completed") return "Completed";
  if (row.status === "Cancelled" || row.status === "Rejected") return "Closed";
  if (new Date(`${row.event_date}T23:59:59`).getTime() < Date.now()) return "Closed";
  if (row.funding_target_pkr > 0 && raised / row.funding_target_pkr >= 0.8) return "Filling fast";
  return "Open";
}

function categorySlug(category: string) {
  const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || "other";
}

export function formatTime(time: string) {
  if (!time) return "";
  const [hours, minutes] = time.slice(0, 5).split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat("en-PK", { hour: "numeric", minute: "2-digit" }).format(date);
}

function toSafeContactHref(contact: string): string | null {
  const trimmed = contact.trim();
  if (!trimmed) return null;
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return `mailto:${trimmed}`;
  if (/^[+\d][\d\s()-]{6,}$/.test(trimmed)) return `tel:${trimmed.replace(/[^\d+]/g, "")}`;
  return null;
}

export function toPublicCampaign(row: CampaignRecord, totals?: FundingTotalRecord): Campaign {
  const raised = Number(totals?.raised_pkr ?? 0);
  const safeContactHref = toSafeContactHref(row.contact_details ?? "");
  const latitude = row.latitude === null ? null : Number(row.latitude);
  const longitude = row.longitude === null ? null : Number(row.longitude);
  const hasMeals = row.meal_target > 0;

  return {
    id: row.id,
    slug: row.id,
    organizationId: row.organization_id,
    title: row.title,
    description: row.description,
    organizer: row.organizations?.name ?? "Community organizer",
    organizerVerified: row.is_sample !== true && row.organizations?.verified === true,
    location: row.location,
    locationFilter: (["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Other"] as const).includes(row.city as "Islamabad") ? row.city as Campaign["locationFilter"] : "Other",
    category: row.category,
    categorySlug: categorySlug(row.category),
    eventDate: row.event_date,
    eventTime: formatTime(row.start_time),
    eventTimeRange: `${formatTime(row.start_time)} to ${formatTime(row.end_time)}`,
    endDate: row.event_date,
    publishedAt: row.created_at,
    targetMeals: hasMeals ? row.meal_target : null,
    confirmedMealsDistributed: hasMeals ? row.confirmed_meals_distributed : null,
    currency: "PKR",
    amountTarget: row.funding_target_pkr ?? 0,
    amountRaised: raised,
    donationCount: Number(totals?.donation_count ?? 0),
    requiredContributions: row.required_resources ? row.required_resources.split(/[,\n;]/).map((item) => item.trim()).filter(Boolean) : [],
    volunteerRequirements: row.required_volunteers ? [`${row.required_volunteers} volunteer places across the shifts below`, "Follow the organizer's food-safety and conduct guidance"] : [],
    requiredVolunteers: row.required_volunteers,
    approvedContactMethod: safeContactHref ? { label: "Campaign contact", href: safeContactHref } : null,
    status: campaignStatus(row, raised),
    isPublished: row.status === "Published" && row.visibility === "public",
    isSample: row.is_sample === true,
    coordinates: latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude) ? [latitude, longitude] : null,
    image: row.cover_image_url || FALLBACK_COVER,
    imageAlt: `${row.title} — ${row.category} drive in ${row.location}`,
    summary: row.description,
  };
}

async function loadFundingTotals(campaignIds: string[]) {
  if (!supabase || !campaignIds.length) return { data: new Map<string, FundingTotalRecord>(), error: null };
  const { data, error } = await supabase
    .from("campaign_funding_totals")
    .select("campaign_id,raised_pkr,donation_count")
    .in("campaign_id", campaignIds);
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Campaign totals could not be loaded.") };
  return { data: new Map(((data ?? []) as FundingTotalRecord[]).map((row) => [row.campaign_id, row])), error: null };
}

export async function listPublishedCampaigns(): Promise<ServiceResult<Campaign[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaigns")
    .select(CAMPAIGN_COLUMNS)
    .eq("visibility", "public")
    .eq("status", "Published")
    .order("event_date", { ascending: true });

  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Published campaigns could not be loaded.") };
  const rows = (data ?? []) as unknown as CampaignRecord[];
  const totals = await loadFundingTotals(rows.map((row) => row.id));
  if (totals.error) return { data: null, error: totals.error };
  return { data: rows.map((row) => toPublicCampaign(row, totals.data?.get(row.id))), error: null };
}

export async function getPublishedCampaign(campaignId: string): Promise<ServiceResult<Campaign | null>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!/^[0-9a-f-]{36}$/i.test(campaignId)) return { data: null, error: null };
  const { data, error } = await supabase
    .from("campaigns")
    .select(CAMPAIGN_COLUMNS)
    .eq("id", campaignId)
    .eq("visibility", "public")
    .eq("status", "Published")
    .maybeSingle();

  if (error) return { data: null, error: getSupabaseErrorMessage(error, "The campaign could not be loaded.") };
  if (!data) return { data: null, error: null };
  const totals = await loadFundingTotals([campaignId]);
  if (totals.error) return { data: null, error: totals.error };
  return { data: toPublicCampaign(data as unknown as CampaignRecord, totals.data?.get(campaignId)), error: null };
}

export async function listCampaignUpdates(campaignId: string): Promise<ServiceResult<CampaignUpdate[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaign_updates")
    .select("id,title,message,created_at")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false })
    .limit(10);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Campaign updates could not be loaded.") }
    : { data: (data ?? []) as CampaignUpdate[], error: null };
}

export async function listRecentSupporters(campaignId: string, limit = 6): Promise<ServiceResult<CampaignSupporter[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaign_recent_supporters")
    .select("id,display_name,is_anonymous,amount_pkr,donor_message,created_at")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Recent supporters could not be loaded.") }
    : { data: ((data ?? []) as CampaignSupporter[]).map((row) => ({ ...row, amount_pkr: Number(row.amount_pkr) })), error: null };
}
