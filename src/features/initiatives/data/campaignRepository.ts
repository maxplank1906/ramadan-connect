import type { Campaign } from "../../campaigns/types";
import { listPublishedCampaigns as listSupabaseCampaigns } from "../../../services/campaignService";

export async function listPublishedCampaigns(): Promise<Campaign[]> {
  const result = await listSupabaseCampaigns();
  if (result.error) throw new Error(result.error);
  return result.data ?? [];
}
