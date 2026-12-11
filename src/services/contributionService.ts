import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

export type PaymentMethod = "jazzcash" | "easypaisa" | "card" | "bank_transfer";
export type InKindOfferType = "food" | "grocery" | "goods" | "surplus_food";

export const paymentMethodLabels: Record<PaymentMethod, string> = {
  jazzcash: "JazzCash",
  easypaisa: "EasyPaisa",
  card: "Debit or credit card",
  bank_transfer: "Bank transfer",
};

export const inKindLabels: Record<InKindOfferType, string> = {
  food: "Cooked or packed food",
  grocery: "Groceries and ration",
  goods: "Clothes, gifts or supplies",
  surplus_food: "Surplus food",
};

export interface ContributionRecord {
  id: string;
  campaign_id: string;
  amount_pkr: number | null;
  resource_description: string;
  status: string;
  created_at: string;
}

export interface DonationReceipt {
  kind: "money";
  id: string;
  referenceCode: string;
  campaignId: string | null;
  campaignTitle: string;
  organizationName: string | null;
  amountPkr: number;
  paymentMethod: PaymentMethod | null;
  paymentLast4: string | null;
  isAnonymous: boolean;
  message: string | null;
  items: DonationPlanReceiptItem[];
  status: string;
  createdAt: string;
}

export interface DonationPlan {
  id: string;
  campaign_id: string;
  name: string;
  description: string;
  price_pkr: number;
  meals_provided: number;
  icon: "utensils" | "cooking-pot" | "package" | "gift" | "truck" | "droplets";
  active: boolean;
}

export interface DonationPlanReceiptItem {
  planName: string;
  quantity: number;
  unitPricePkr: number;
  mealsProvided: number;
}

export interface CampaignDonationRecord {
  id: string;
  campaign_id: string;
  amount_pkr: number;
  status: string;
  created_at: string;
  items: DonationPlanReceiptItem[];
}

export interface InKindReceipt {
  kind: "in_kind";
  id: string;
  referenceCode: string;
  campaignId: string | null;
  campaignTitle: string;
  organizationName: string | null;
  offerType: InKindOfferType;
  description: string;
  quantity: string | null;
  availability: string | null;
  status: string;
  createdAt: string;
}

export type GivingReceipt = DonationReceipt | InKindReceipt;

interface DonationRow {
  id: string;
  reference_code: string;
  campaign_id: string | null;
  amount_pkr: number | string;
  payment_method: PaymentMethod | null;
  payment_last4: string | null;
  is_anonymous: boolean;
  donor_message: string | null;
  status: string;
  created_at: string;
  donation_line_items: {
    plan_name: string;
    quantity: number;
    unit_price_pkr: number;
    meals_provided: number;
  }[] | null;
  campaigns: { title: string; organizations: { name: string } | null } | null;
}

interface InKindRow {
  id: string;
  reference_code: string;
  campaign_id: string | null;
  offer_type: InKindOfferType;
  description: string;
  quantity: string | null;
  availability: string | null;
  status: string;
  created_at: string;
  campaigns: { title: string; organizations: { name: string } | null } | null;
}

const DONATION_COLUMNS = "id,reference_code,campaign_id,amount_pkr,payment_method,payment_last4,is_anonymous,donor_message,status,created_at,campaigns(title,organizations(name)),donation_line_items(plan_name,quantity,unit_price_pkr,meals_provided)";
const IN_KIND_COLUMNS = "id,reference_code,campaign_id,offer_type,description,quantity,availability,status,created_at,campaigns(title,organizations(name))";

function toDonationReceipt(row: DonationRow): DonationReceipt {
  return {
    kind: "money",
    id: row.id,
    referenceCode: row.reference_code,
    campaignId: row.campaign_id,
    campaignTitle: row.campaigns?.title ?? "Campaign no longer listed",
    organizationName: row.campaigns?.organizations?.name ?? null,
    amountPkr: Number(row.amount_pkr),
    paymentMethod: row.payment_method,
    paymentLast4: row.payment_last4,
    isAnonymous: row.is_anonymous,
    message: row.donor_message,
    items: (row.donation_line_items ?? []).map((item) => ({
      planName: item.plan_name,
      quantity: item.quantity,
      unitPricePkr: item.unit_price_pkr,
      mealsProvided: item.meals_provided,
    })),
    status: row.status,
    createdAt: row.created_at,
  };
}

function toInKindReceipt(row: InKindRow): InKindReceipt {
  return {
    kind: "in_kind",
    id: row.id,
    referenceCode: row.reference_code,
    campaignId: row.campaign_id,
    campaignTitle: row.campaigns?.title ?? "Campaign no longer listed",
    organizationName: row.campaigns?.organizations?.name ?? null,
    offerType: row.offer_type,
    description: row.description,
    quantity: row.quantity,
    availability: row.availability,
    status: row.status,
    createdAt: row.created_at,
  };
}

/** Records a simulated, already-confirmed checkout. No money moves. */
export async function createCampaignDonation(input: {
  campaignId: string;
  selectedPlans: { planId: string; quantity: number }[];
  method: PaymentMethod;
  anonymous: boolean;
  message?: string;
  last4?: string;
}): Promise<ServiceResult<{ referenceCode: string }>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase.rpc("create_campaign_donation", {
    target_campaign_id: input.campaignId,
    selected_plans: input.selectedPlans.map(({ planId, quantity }) => ({ plan_id: planId, quantity })),
    method: input.method,
    anonymous: input.anonymous,
    message: input.message?.trim() || null,
    last4: input.last4 ?? null,
  });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Your donation could not be recorded.") };
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.reference_code) return { data: null, error: "Your donation could not be recorded." };
  return { data: { referenceCode: row.reference_code as string }, error: null };
}

export async function listCampaignDonationPlans(campaignId: string): Promise<ServiceResult<DonationPlan[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaign_donation_plans")
    .select("id,campaign_id,name,description,price_pkr,meals_provided,icon,active")
    .eq("campaign_id", campaignId)
    .eq("active", true)
    .order("created_at", { ascending: true });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Donation plans could not be loaded.") }
    : { data: (data ?? []) as DonationPlan[], error: null };
}

export async function listOrganizerDonationPlans(campaignId: string): Promise<ServiceResult<DonationPlan[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase
    .from("campaign_donation_plans")
    .select("id,campaign_id,name,description,price_pkr,meals_provided,icon,active")
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: true });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Campaign plans could not be loaded.") }
    : { data: (data ?? []) as DonationPlan[], error: null };
}

export async function saveCampaignDonationPlan(input: {
  id?: string;
  campaignId: string;
  name: string;
  description: string;
  pricePkr: number;
  mealsProvided: number;
  icon: DonationPlan["icon"];
}): Promise<ServiceResult<DonationPlan>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const values = {
    campaign_id: input.campaignId,
    name: input.name.trim(),
    description: input.description.trim(),
    price_pkr: input.pricePkr,
    meals_provided: input.mealsProvided,
    icon: input.icon,
    active: true,
  };
  const query = input.id
    ? supabase.from("campaign_donation_plans").update(values).eq("id", input.id).eq("campaign_id", input.campaignId)
    : supabase.from("campaign_donation_plans").insert(values);
  const { data, error } = await query.select("id,campaign_id,name,description,price_pkr,meals_provided,icon,active").single();
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Donation plan could not be saved.") };
  return { data: data as DonationPlan, error: null };
}

export async function setCampaignDonationPlanActive(planId: string, campaignId: string, active: boolean): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { error } = await supabase
    .from("campaign_donation_plans")
    .update({ active })
    .eq("id", planId)
    .eq("campaign_id", campaignId);
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Donation plan could not be updated.") }
    : { data: true, error: null };
}

export async function listCampaignDonations(campaignIds: string[]): Promise<ServiceResult<CampaignDonationRecord[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!campaignIds.length) return { data: [], error: null };
  const { data, error } = await supabase
    .from("donations")
    .select("id,campaign_id,amount_pkr,status,created_at,donation_line_items(plan_name,quantity,unit_price_pkr,meals_provided)")
    .in("campaign_id", campaignIds)
    .order("created_at", { ascending: false });
  if (error) return { data: null, error: getSupabaseErrorMessage(error, "Campaign donations could not be loaded.") };
  type Row = {
    id: string; campaign_id: string; amount_pkr: number | string; status: string; created_at: string;
    donation_line_items: { plan_name: string; quantity: number; unit_price_pkr: number; meals_provided: number }[] | null;
  };
  return {
    data: ((data ?? []) as unknown as Row[]).map((row) => ({
      id: row.id,
      campaign_id: row.campaign_id,
      amount_pkr: Number(row.amount_pkr),
      status: row.status,
      created_at: row.created_at,
      items: (row.donation_line_items ?? []).map((item) => ({
        planName: item.plan_name,
        quantity: item.quantity,
        unitPricePkr: item.unit_price_pkr,
        mealsProvided: item.meals_provided,
      })),
    })),
    error: null,
  };
}

export async function submitInKindContribution(input: {
  campaignId: string;
  organizationId?: string;
  contributorUserId: string;
  offerType: InKindOfferType;
  description: string;
  quantity?: string;
  availability?: string;
  privateContact?: string;
}): Promise<ServiceResult<{ referenceCode: string }>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const { data, error } = await supabase.from("in_kind_contributions").insert({
    campaign_id: input.campaignId,
    organization_id: input.organizationId ?? null,
    contributor_user_id: input.contributorUserId,
    offer_type: input.offerType,
    description: input.description,
    quantity: input.quantity || null,
    availability: input.availability || null,
    private_contact: input.privateContact || null,
  }).select("reference_code").single();
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "Your in-kind offer could not be submitted.") }
    : { data: { referenceCode: (data as { reference_code: string }).reference_code }, error: null };
}

export async function listMyGiving(userId: string): Promise<ServiceResult<GivingReceipt[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const [donations, inKind] = await Promise.all([
    supabase.from("donations").select(DONATION_COLUMNS).eq("donor_user_id", userId).order("created_at", { ascending: false }),
    supabase.from("in_kind_contributions").select(IN_KIND_COLUMNS).eq("contributor_user_id", userId).order("created_at", { ascending: false }),
  ]);
  if (donations.error) return { data: null, error: getSupabaseErrorMessage(donations.error, "Your donations could not be loaded.") };
  if (inKind.error) return { data: null, error: getSupabaseErrorMessage(inKind.error, "Your in-kind offers could not be loaded.") };
  const receipts: GivingReceipt[] = [
    ...((donations.data ?? []) as unknown as DonationRow[]).map(toDonationReceipt),
    ...((inKind.data ?? []) as unknown as InKindRow[]).map(toInKindReceipt),
  ];
  return { data: receipts.sort((a, b) => b.createdAt.localeCompare(a.createdAt)), error: null };
}

export async function getMyReceipt(userId: string, referenceCode: string): Promise<ServiceResult<GivingReceipt | null>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const [donation, inKind] = await Promise.all([
    supabase.from("donations").select(DONATION_COLUMNS).eq("donor_user_id", userId).eq("reference_code", referenceCode).maybeSingle(),
    supabase.from("in_kind_contributions").select(IN_KIND_COLUMNS).eq("contributor_user_id", userId).eq("reference_code", referenceCode).maybeSingle(),
  ]);
  if (donation.error) return { data: null, error: getSupabaseErrorMessage(donation.error, "The receipt could not be loaded.") };
  if (inKind.error) return { data: null, error: getSupabaseErrorMessage(inKind.error, "The receipt could not be loaded.") };
  if (donation.data) return { data: toDonationReceipt(donation.data as unknown as DonationRow), error: null };
  if (inKind.data) return { data: toInKindReceipt(inKind.data as unknown as InKindRow), error: null };
  return { data: null, error: null };
}

/** Loads in-kind offers for the organizer workspace. */
export async function listCampaignContributions(campaignIds: string[]): Promise<ServiceResult<ContributionRecord[]>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  if (!campaignIds.length) return { data: [], error: null };
  const { data, error } = await supabase
    .from("in_kind_contributions")
    .select("id,campaign_id,description,status,created_at")
    .in("campaign_id", campaignIds)
    .order("created_at", { ascending: false });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "In-kind offers could not be loaded.") }
    : {
        data: (data ?? []).map((row) => ({
          id: row.id,
          campaign_id: row.campaign_id ?? "",
          amount_pkr: null,
          resource_description: row.description,
          status: row.status,
          created_at: row.created_at,
        })),
        error: null,
      };
}
