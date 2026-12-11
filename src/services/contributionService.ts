import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export interface ContributionRecord {
  id: string;
  campaign_id: string;
  amount_pkr: number | null;
  resource_description: string;
  status: string;
  created_at: string;
}

export async function submitInKindContribution(input: {
  campaignId: string;
  organizationId?: string;
  contributorUserId: string;
  offerType: "food" | "grocery" | "goods" | "surplus_food";
  description: string;
  quantity?: string;
  privateContact?: string;
}): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("in_kind_contributions").insert({
    campaign_id: input.campaignId,
    organization_id: input.organizationId ?? null,
    contributor_user_id: input.contributorUserId,
    offer_type: input.offerType,
    description: input.description,
    quantity: input.quantity ?? null,
    private_contact: input.privateContact ?? null,
  });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Contribution could not be submitted.") }
    : { data: true, error: null };
}

export async function submitDonationOffer(input: {
  campaignId: string;
  organizationId?: string;
  donorUserId: string;
  amountPkr: number;
  note?: string;
}): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase.from("donations").insert({
    campaign_id: input.campaignId,
    organization_id: input.organizationId ?? null,
    donor_user_id: input.donorUserId,
    amount_pkr: input.amountPkr,
    coordination_note: input.note ?? null,
  });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Donation offer could not be submitted.") }
    : { data: true, error: null };
}

export async function listCampaignContributions(campaignIds: string[]): Promise<ServiceResult<ContributionRecord[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!campaignIds.length) return { data: [], error: null };
  const { data, error } = await supabase
    .from("contributions")
    .select("*")
    .in("campaign_id", campaignIds)
    .order("created_at", { ascending: false });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Contributions could not be loaded.") }
    : { data: (data ?? []) as ContributionRecord[], error: null };
}
