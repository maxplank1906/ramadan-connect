import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage, type ServiceResult } from "./errors";

/** Files a moderation report. Only administrators can read reports (RLS). */
export async function reportCampaign(reporterId: string, campaignId: string, reason: string): Promise<ServiceResult<true>> {
  if (!supabase) return { data: null, error: "Supabase is not configured." };
  const trimmed = reason.trim();
  if (trimmed.length < 10) return { data: null, error: "Describe the problem in at least 10 characters." };
  const { error } = await supabase.from("reported_content").insert({
    reporter_id: reporterId,
    record_type: "campaign",
    record_id: campaignId,
    reason: trimmed.slice(0, 1000),
    status: "open",
  });
  return error
    ? { data: null, error: getSupabaseErrorMessage(error, "The report could not be sent.") }
    : { data: true, error: null };
}
