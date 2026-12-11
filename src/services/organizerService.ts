import { supabase } from "../lib/supabase";
import { getOwnOrganization, type OrganizationRecord } from "./organizationService";
import { listOwnCampaigns, type OrganizerCampaign } from "./campaignMutationService";
import { listCampaignContributions, type ContributionRecord } from "./contributionService";
import { listCampaignVolunteerRegistrations, type VolunteerRegistration } from "./volunteerService";

export interface OrganizerWorkspace {
  organization: OrganizationRecord | null;
  campaigns: OrganizerCampaign[];
  registrations: VolunteerRegistration[];
  contributions: ContributionRecord[];
}

export async function getOrganizerWorkspace(userId: string): Promise<{ data: OrganizerWorkspace | null; error: string | null }> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const organizationResult = await getOwnOrganization(userId);
  if (organizationResult.error) return { data: null, error: organizationResult.error };

  const campaignResult = await listOwnCampaigns(userId);
  if (campaignResult.error) return { data: null, error: campaignResult.error };

  const campaigns = campaignResult.data ?? [];
  const campaignIds = campaigns.map((campaign) => campaign.id);
  const [registrationsResult, contributionsResult] = await Promise.all([
    listCampaignVolunteerRegistrations(campaignIds),
    listCampaignContributions(campaignIds),
  ]);
  if (registrationsResult.error) return { data: null, error: registrationsResult.error };
  if (contributionsResult.error) return { data: null, error: contributionsResult.error };

  return {
    data: {
      organization: organizationResult.data,
      campaigns,
      registrations: registrationsResult.data ?? [],
      contributions: contributionsResult.data ?? [],
    },
    error: null,
  };
}
