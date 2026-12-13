import { supabase } from "../lib/supabase";
import { getSupabaseErrorMessage } from "./errors";

export async function getAdminWorkspace() {
  if (!supabase) return { data: null, error: "Supabase is not configured." };

  try {
  const [profiles, pending, organizations, applications, documents, campaigns, reports, audit, donations, volunteers] = await Promise.all([
    supabase.from("profiles").select("user_id,full_name,preferred_city,organizer_status,suspended,suspension_reason,created_at").order("created_at", { ascending: false }),
    supabase.from("profiles").select("user_id,full_name,preferred_city,organizer_status,created_at").eq("organizer_status", "pending").order("created_at", { ascending: true }),
    supabase.from("organizations").select("id,name,city,contact_email,contact_phone,description,verified").order("name"),
    supabase.from("organizer_applications").select("id,user_id,organization_id,status,submitted_reason,admin_note,organization_name,city,contact_email,contact_phone,description,created_at").order("created_at", { ascending: false }),
    supabase.from("organizer_application_documents").select("id,application_id,document_name,storage_path"),
    supabase.from("campaigns").select("id,title,category,city,event_date,owner_id,status,description,location,start_time,end_time,meal_target,required_volunteers,contact_details,latitude,longitude,is_sample").order("created_at", { ascending: false }),
    supabase.from("reported_content").select("id,record_type,record_id,reason,status,resolution,created_at").order("created_at", { ascending: false }),
    supabase.from("admin_audit_log").select("id,admin_user_id,action,record_type,record_id,reason,created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("donations").select("id", { count: "exact", head: true }).eq("status", "received"),
    supabase.from("volunteer_applications").select("id", { count: "exact", head: true }),
  ]);

  const failed = [profiles, pending, organizations, applications, documents, campaigns, reports, audit, donations, volunteers].find((result) => result.error);
  if (failed?.error) return { data: null, error: getSupabaseErrorMessage(failed.error, "Administration data could not be loaded.") };

  return {
    data: {
      users: profiles.data ?? [],
      pendingOrganizers: pending.data ?? [],
      organizations: organizations.data ?? [],
      applications: applications.data ?? [],
      applicationDocuments: documents.data ?? [],
      campaigns: campaigns.data ?? [],
      reports: reports.data ?? [],
      auditLog: audit.data ?? [],
      donations: donations.count ?? 0,
      volunteers: volunteers.count ?? 0,
    },
    error: null,
  };
  } catch {
    return { data: null, error: "We could not reach Supabase to load administration data. Check the connection and try again." };
  }
}
