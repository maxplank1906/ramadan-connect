import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export interface OrganizationRecord {
  id: string;
  owner_id?: string;
  name: string;
  city: string;
  contact_email: string;
  contact_phone: string | null;
  description: string;
  verified: boolean;
}

export async function getOwnOrganization(userId: string): Promise<ServiceResult<OrganizationRecord | null>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("organizations")
    .select("id,owner_id,name,city,contact_email,contact_phone,description,verified")
    .eq("owner_id", userId)
    .maybeSingle();
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Organization could not be loaded.") }
    : { data: (data as OrganizationRecord | null) ?? null, error: null };
}

export async function saveOwnOrganization(userId: string, organization: OrganizationRecord | null, values: Omit<OrganizationRecord, "id" | "owner_id" | "verified"> & { owner_id?: string }): Promise<ServiceResult<OrganizationRecord>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const payload = { ...values, owner_id: userId };
  const query = organization
    ? supabase.from("organizations").update(payload).eq("id", organization.id).select("*").maybeSingle()
    : supabase.from("organizations").insert(payload).select("*").maybeSingle();
  const { data, error } = await query;
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Organization could not be saved.") };
  if (!data) return { data: null, error: "Organization record was not returned." };
  return { data: data as OrganizationRecord, error: null };
}
