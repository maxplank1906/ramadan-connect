import { supabase } from "../lib/supabase";
import { getOwnOrganization, type OrganizationRecord } from "./organizationService";
import { listOwnCampaigns, type OrganizerCampaign } from "./campaignMutationService";
import { listCampaignContributions, listCampaignDonations, type CampaignDonationRecord, type ContributionRecord } from "./contributionService";
import { listCampaignVolunteerApplications, listCampaignVolunteerRegistrations, type OrganizerVolunteerApplication, type VolunteerRegistration } from "./volunteerService";

export interface OrganizerWorkspace {
  organization: OrganizationRecord | null;
  campaigns: OrganizerCampaign[];
  registrations: VolunteerRegistration[];
  volunteerApplications: OrganizerVolunteerApplication[];
  contributions: ContributionRecord[];
  donations: CampaignDonationRecord[];
}

export async function getOrganizerWorkspace(userId: string): Promise<{ data: OrganizerWorkspace | null; error: string | null }> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  try {
    const organizationResult = await getOwnOrganization(userId);
    if (organizationResult.error) return { data: null, error: organizationResult.error };

    const campaignResult = await listOwnCampaigns(userId);
    if (campaignResult.error) return { data: null, error: campaignResult.error };

    const campaigns = campaignResult.data ?? [];
    const campaignIds = campaigns.map((campaign) => campaign.id);
    const [registrationsResult, applicationsResult, contributionsResult, donationsResult] = await Promise.all([
      listCampaignVolunteerRegistrations(campaignIds),
      listCampaignVolunteerApplications(campaignIds),
      listCampaignContributions(campaignIds),
      listCampaignDonations(campaignIds),
    ]);
    if (registrationsResult.error) return { data: null, error: registrationsResult.error };
    if (applicationsResult.error) return { data: null, error: applicationsResult.error };
    if (contributionsResult.error) return { data: null, error: contributionsResult.error };
    if (donationsResult.error) return { data: null, error: donationsResult.error };

    return {
      data: {
        organization: organizationResult.data,
        campaigns,
        registrations: registrationsResult.data ?? [],
        volunteerApplications: applicationsResult.data ?? [],
        contributions: contributionsResult.data ?? [],
        donations: donationsResult.data ?? [],
      },
      error: null,
    };
  } catch {
    return { data: null, error: "We could not reach Supabase to load the organizer workspace. Check the connection and try again." };
  }
}
