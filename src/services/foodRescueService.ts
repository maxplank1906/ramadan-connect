import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export type FoodType = "cooked_meals" | "bakery" | "raw_produce" | "packaged" | "other";

export interface FoodRescueListing {
  id: string;
  organizationId: string | null;
  title: string;
  description: string;
  quantity: string | null;
  publicArea: string | null;
  city: string | null;
  foodType: FoodType | null;
  availableFrom: string | null;
  availableUntil: string;
  status: "open" | "claimed" | "expired" | "cancelled";
  coordinates: [number, number] | null;
  createdAt: string;
}

export interface RescueClaim {
  id: string;
  listingId: string;
  listingTitle: string;
  claimantUserId: string;
  privateContact: string | null;
  status: "submitted" | "accepted" | "rejected" | "withdrawn" | "completed";
  createdAt: string;
}

/** Returned when the food rescue migration has not been applied to the database yet. */
export const FOOD_RESCUE_NOT_ENABLED = "FOOD_RESCUE_NOT_ENABLED";

const PUBLIC_COLUMNS = "id,organization_id,title,description,quantity,public_area,city,food_type,available_from,available_until,status,latitude,longitude,created_at";

interface ListingRow {
  id: string; organization_id: string | null; title: string; description: string; quantity: string | null;
  public_area: string | null; city: string | null; food_type: FoodType | null; available_from: string | null;
  available_until: string; status: FoodRescueListing["status"]; latitude: number | string | null;
  longitude: number | string | null; created_at: string;
}

function isMissingSchema(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" || error.code === "PGRST202"
    || /column .* does not exist|could not find the function|schema cache/i.test(error.message ?? "");
}

function toListing(row: ListingRow): FoodRescueListing {
  const latitude = row.latitude === null ? null : Number(row.latitude);
  const longitude = row.longitude === null ? null : Number(row.longitude);
  return {
    id: row.id,
    organizationId: row.organization_id,
    title: row.title,
    description: row.description,
    quantity: row.quantity,
    publicArea: row.public_area,
    city: row.city,
    foodType: row.food_type,
    availableFrom: row.available_from,
    availableUntil: row.available_until,
    status: row.status,
    coordinates: latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude) ? [latitude, longitude] : null,
    createdAt: row.created_at,
  };
}

/** Open listings whose pickup deadline has not passed. */
export async function listOpenRescueListings(): Promise<ServiceResult<FoodRescueListing[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("food_rescue_listings")
    .select(PUBLIC_COLUMNS)
    .eq("status", "open")
    .gt("available_until", new Date().toISOString())
    .order("available_until", { ascending: true });
  if (isMissingSchema(error)) return { data: null, error: FOOD_RESCUE_NOT_ENABLED };
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Food rescue listings could not be loaded.") };
  return { data: ((data ?? []) as unknown as ListingRow[]).map(toListing), error: null };
}

export async function listMyRescueListings(userId: string): Promise<ServiceResult<FoodRescueListing[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("food_rescue_listings")
    .select(PUBLIC_COLUMNS)
    .eq("publisher_user_id", userId)
    .order("created_at", { ascending: false });
  if (isMissingSchema(error)) return { data: null, error: FOOD_RESCUE_NOT_ENABLED };
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Your food rescue listings could not be loaded.") };
  return { data: ((data ?? []) as unknown as ListingRow[]).map(toListing), error: null };
}

export interface NewRescueListing {
  organizationId: string | null;
  title: string;
  description: string;
  quantity: string;
  foodType: FoodType;
  publicArea: string;
  city: string;
  availableUntil: string;
  latitude: number;
  longitude: number;
}

export async function createRescueListing(userId: string, values: NewRescueListing): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("food_rescue_listings").insert({
    publisher_user_id: userId,
    organization_id: values.organizationId,
    title: values.title.trim(),
    description: values.description.trim(),
    quantity: values.quantity.trim() || null,
    food_type: values.foodType,
    public_area: values.publicArea.trim() || null,
    city: values.city,
    available_from: new Date().toISOString(),
    available_until: values.availableUntil,
    latitude: Number(values.latitude.toFixed(5)),
    longitude: Number(values.longitude.toFixed(5)),
  });
  if (isMissingSchema(error)) return { data: null, error: FOOD_RESCUE_NOT_ENABLED };
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "The listing could not be published.") }
    : { data: true, error: null };
}

export async function cancelRescueListing(listingId: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("food_rescue_listings").update({ status: "cancelled" }).eq("id", listingId);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "The listing could not be cancelled.") }
    : { data: true, error: null };
}

export async function claimRescueListing(listingId: string, contact: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("claim_food_rescue_listing", { target_listing_id: listingId, contact });
  if (isMissingSchema(error)) return { data: null, error: FOOD_RESCUE_NOT_ENABLED };
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "The pickup could not be requested.") }
    : { data: true, error: null };
}

export async function decideRescueClaim(claimId: string, decision: "accepted" | "rejected" | "completed" | "withdrawn"): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.rpc("decide_food_rescue_claim", { target_claim_id: claimId, decision });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "The pickup request could not be updated.") }
    : { data: true, error: null };
}

interface ClaimRow {
  id: string; listing_id: string; claimant_user_id: string; private_contact: string | null;
  status: RescueClaim["status"]; created_at: string; food_rescue_listings: { title: string } | null;
}

/** Claims visible to the caller: their own, plus claims on listings they publish (enforced by RLS). */
export async function listRescueClaims(): Promise<ServiceResult<RescueClaim[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("food_rescue_claims")
    .select("id,listing_id,claimant_user_id,private_contact,status,created_at,food_rescue_listings(title)")
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Pickup requests could not be loaded.") };
  return {
    data: ((data ?? []) as unknown as ClaimRow[]).map((row) => ({
      id: row.id,
      listingId: row.listing_id,
      listingTitle: row.food_rescue_listings?.title ?? "Food rescue listing",
      claimantUserId: row.claimant_user_id,
      privateContact: row.private_contact,
      status: row.status,
      createdAt: row.created_at,
    })),
    error: null,
  };
}
