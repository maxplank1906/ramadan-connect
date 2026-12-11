import { supabase } from "../lib/supabase";
import type { CampaignStatus, DemoCampaign, VolunteerShift } from "../features/campaigns/demoCampaigns";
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
  organizations: { name: string; verified: boolean } | null;
}

function campaignStatus(status: string, eventDate: string): CampaignStatus {
  if (status === "Completed") return "Completed";
  if (status === "Cancelled" || status === "Rejected") return "Closed";
  if (new Date(`${eventDate}T23:59:59`).getTime() < Date.now()) return "Closed";
  return "Open";
}

function categorySlug(category: string) {
  const slug = category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return slug || "other";
}

function formatTime(time: string) {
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

export function toPublicCampaign(row: CampaignRecord): DemoCampaign {
  const shifts: VolunteerShift[] = row.required_volunteers > 0 ? [{
    id: `${row.id}-shift`,
    label: "Community volunteer shift",
    time: `${formatTime(row.start_time)} to ${formatTime(row.end_time)}`,
    availableSpots: Math.max(0, row.required_volunteers),
  }] : [];
  const safeContactHref = toSafeContactHref(row.contact_details ?? "");

  return {
    id: row.id,
    slug: row.id,
    title: row.title,
    description: row.description,
    organizer: row.organizations?.name ?? "Community organizer",
    organizerVerifiedDemo: row.organizations?.verified === true,
    location: row.location,
    locationFilter: (["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Other"] as const).includes(row.city as "Islamabad") ? row.city as DemoCampaign["locationFilter"] : "Other",
    category: row.category,
    categorySlug: categorySlug(row.category),
    eventDate: row.event_date,
    eventTime: formatTime(row.start_time),
    endDate: row.event_date,
    publishedAt: row.created_at,
    targetMeals: row.meal_target || null,
    confirmedMealsDistributed: row.confirmed_meals_distributed,
    currency: "PKR",
    amountTarget: 0,
    amountPledged: 0,
    amountReceived: 0,
    requiredContributions: row.required_resources ? row.required_resources.split(/[,\n;]/).map((item) => item.trim()).filter(Boolean) : [],
    volunteerRequirements: row.required_volunteers ? [`${row.required_volunteers} volunteer spots requested`] : [],
    availableShifts: shifts,
    approvedContactMethod: row.contact_details ? { label: "Campaign contact", href: row.contact_details } : null,
    status: campaignStatus(row.status, row.event_date),
    isPublished: row.status === "Published" && row.visibility === "public",
    coordinates: null,
    image: row.cover_image_url ?? "",
    imageAlt: `${row.title} campaign cover`,
    summary: row.description,
  };
}

export async function listPublishedCampaigns(): Promise<ServiceResult<DemoCampaign[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaigns")
    .select("id,title,category,description,cover_image_url,location,city,event_date,start_time,end_time,meal_target,confirmed_meals_distributed,required_volunteers,required_resources,contact_details,status,visibility,created_at,organization_id,organizations(name,verified)")
    .eq("visibility", "public")
    .eq("status", "Published")
    .order("event_date", { ascending: true });

  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Published campaigns could not be loaded.") };
  return { data: ((data ?? []) as unknown as CampaignRecord[]).map(toPublicCampaign), error: null };
}

export async function getPublishedCampaign(campaignId: string): Promise<ServiceResult<DemoCampaign | null>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaigns")
    .select("id,title,category,description,cover_image_url,location,city,event_date,start_time,end_time,meal_target,confirmed_meals_distributed,required_volunteers,required_resources,contact_details,status,visibility,created_at,organization_id,organizations(name,verified)")
    .eq("id", campaignId)
    .eq("visibility", "public")
    .eq("status", "Published")
    .maybeSingle();

  if (error) return { data: null, error: getSupabaseErrorMessage(error, "The campaign could not be loaded.") };
  return { data: data ? toPublicCampaign(data as unknown as CampaignRecord) : null, error: null };
}
