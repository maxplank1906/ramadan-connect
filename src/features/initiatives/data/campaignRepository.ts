import type { DemoCampaign } from "../../campaigns/demoCampaigns";
import { listPublishedCampaigns as listSupabaseCampaigns } from "../../../services/campaignService";

export async function listPublishedCampaigns(): Promise<DemoCampaign[]> {
  const result = await listSupabaseCampaigns();
  if (result.error) throw new Error(result.error);
  return result.data ?? [];
}
