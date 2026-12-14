import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { BarChart3, Building2, Check, Flag, LayoutDashboard, Megaphone, Settings, ShieldCheck, Users, WalletCards } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ConfirmationDialog } from "../../../components/ui/ConfirmationDialog";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Loading } from "../../../components/ui/Loading";
import { getAdminWorkspace } from "../../../services/adminDataService";
import { approveOrganizer as approveOrganizerService, moderateCampaign as moderateCampaignService, suspendCampaign as suspendCampaignService, suspendOrRestoreUser, resolveReport as resolveReportService, getSignedOrganizerDocument, rejectOrganizerApplication, requestOrganizerInformation } from "../../../services/adminService";
import { useAuth } from "../AuthProvider";
import { DashboardFrame } from "../components/DashboardFrame";

type Tab = "overview" | "users" | "organizers" | "campaigns" | "reports" | "analytics" | "settings";

interface PendingCampaign {
  id: string; title: string; category: string; city: string; event_date: string; owner_id: string; status: string;
  description?: string; location?: string; start_time?: string; end_time?: string; meal_target?: number;
  required_volunteers?: number; contact_details?: string; latitude?: number | string | null; longitude?: number | string | null; is_sample?: boolean;
}
interface PendingOrganizer { user_id: string; full_name: string; preferred_city: string; organizer_status: string; created_at: string }
interface UserRecord { user_id: string; full_name: string; preferred_city: string; organizer_status: string; suspended: boolean; suspension_reason: string | null; created_at: string }
interface ReportRecord { id: string; record_type: string; record_id: string; reason: string; status: string; resolution: string | null; created_at: string }
interface AuditRecord { id: string; admin_user_id: string; action: string; record_type: string; record_id: string; reason: string | null; created_at: string }
interface ApplicationRecord {
  id: string; user_id: string; organization_id: string | null; status: string; submitted_reason: string | null;
  admin_note: string | null; organization_name: string | null; city: string | null; contact_email: string | null;
  contact_phone: string | null; description: string | null; created_at: string;
}
interface ApplicationDocument { id: string; application_id: string; document_name: string; storage_path: string }
interface OrganizationRecord { id: string; name: string; city: string; contact_email: string; contact_phone: string | null; description: string; verified: boolean }

const tabs: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users", icon: Users },
  { id: "organizers", label: "Organizer Verification", icon: ShieldCheck },
  { id: "campaigns", label: "Campaign Approvals", icon: Megaphone },
  { id: "reports", label: "Reports", icon: Flag },
  { id: "analytics", label: "Platform Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
];

const fieldClass = "mt-2 min-h-11 w-full rounded-md border border-forest/20 bg-white px-3 text-sm text-ink outline-none focus:border-forest-secondary focus:ring-2 focus:ring-forest-secondary/20";

export function AdminDashboardPage() {
  const { refreshAccount, user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [pendingOrganizers, setPendingOrganizers] = useState<PendingOrganizer[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [applicationDocuments, setApplicationDocuments] = useState<ApplicationDocument[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationRecord[]>([]);
  const [pendingCampaigns, setPendingCampaigns] = useState<PendingCampaign[]>([]);
  const [campaigns, setCampaigns] = useState<PendingCampaign[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [auditLog, setAuditLog] = useState<AuditRecord[]>([]);
  const [counts, setCounts] = useState({ users: 0, verified: 0, pendingOrganizers: 0, activeCampaigns: 0, pendingCampaigns: 0, donations: 0, volunteers: 0, reports: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [selectedOrganizer, setSelectedOrganizer] = useState<PendingOrganizer | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<PendingCampaign | null>(null);
  const [selectedReport, setSelectedReport] = useState<ReportRecord | null>(null);
  const [reason, setReason] = useState("");
  const [isActing, setIsActing] = useState(false);

  async function loadAdminData() {
    setIsLoading(true); setLoadError("");
    const result = await getAdminWorkspace();
    if (result.error || !result.data) {
      setLoadError(result.error ?? "Administration data could not be loaded.");
      setIsLoading(false); return;
    }

    const loadedUsers = result.data.users as unknown as UserRecord[];
    const loadedPending = result.data.pendingOrganizers as unknown as PendingOrganizer[];
    const loadedOrganizations = result.data.organizations as unknown as OrganizationRecord[];
    const loadedApplications = result.data.applications as unknown as ApplicationRecord[];
    const loadedCampaigns = result.data.campaigns as unknown as PendingCampaign[];
    const loadedReports = result.data.reports as unknown as ReportRecord[];

    setUsers(loadedUsers); setPendingOrganizers(loadedPending); setOrganizations(loadedOrganizations); setApplications(loadedApplications);
    setApplicationDocuments(result.data.applicationDocuments as unknown as ApplicationDocument[]);
    setCampaigns(loadedCampaigns); setPendingCampaigns(loadedCampaigns.filter((campaign) => campaign.status === "Pending approval"));
    setReports(loadedReports); setAuditLog(result.data.auditLog as unknown as AuditRecord[]);
    setCounts({
      users: loadedUsers.length,
      verified: loadedUsers.filter((item) => item.organizer_status === "verified").length,
      pendingOrganizers: loadedPending.length,
      activeCampaigns: loadedCampaigns.filter((item) => item.status === "Active" || item.status === "Published").length,
      pendingCampaigns: loadedCampaigns.filter((item) => item.status === "Pending approval").length,
      donations: result.data.donations,
      volunteers: result.data.volunteers,
      reports: loadedReports.filter((item) => item.status === "open" || item.status === "reviewing").length,
    });
    setIsLoading(false);
  }

  useEffect(() => { void loadAdminData(); }, []);

  async function approveOrganizer(organizer: PendingOrganizer) {
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await approveOrganizerService(organizer.user_id);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage(`${organizer.full_name || "Organizer"} was verified.`); setSelectedOrganizer(null); await loadAdminData(); await refreshAccount(); }
    setIsActing(false);
  }

  async function rejectOrganizer() {
    if (!selectedOrganizer) return;
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await rejectOrganizerApplication(selectedOrganizer.user_id, reason);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage("Organizer application rejected."); setSelectedOrganizer(null); setReason(""); await loadAdminData(); }
    setIsActing(false);
  }

  async function requestInformation(organizer: PendingOrganizer) {
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await requestOrganizerInformation(organizer.user_id, reason);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage("Additional information requested."); setReason(""); await loadAdminData(); }
    setIsActing(false);
  }

  async function moderateCampaign(campaign: PendingCampaign, decision: "Published" | "Rejected") {
    let note = "";
    if (decision === "Rejected") {
      note = window.prompt(`Why is "${campaign.title}" being returned? The organizer will see this note.`)?.trim() ?? "";
      if (!note) { setActionError("Add a short reason so the organizer knows what to fix."); return; }
    }
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await moderateCampaignService(campaign.id, decision, note);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage(decision === "Published" ? "Campaign approved and published." : "Campaign rejected."); setReason(""); await loadAdminData(); }
    setIsActing(false);
  }

  async function suspendCampaign() {
    if (!selectedCampaign) return;
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await suspendCampaignService(selectedCampaign.id, reason);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage("Campaign suspended."); setSelectedCampaign(null); setReason(""); await loadAdminData(); }
    setIsActing(false);
  }

  async function openDocument(documentRecord: ApplicationDocument) {
    const result = await getSignedOrganizerDocument(documentRecord.storage_path);
    if (result.error) { setActionError(result.error); return; }
    if (result.data) window.open(result.data, "_blank", "noopener,noreferrer");
  }

  async function setUserSuspension() {
    if (!selectedUser) return;
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await suspendOrRestoreUser(selectedUser.user_id, selectedUser.suspended, reason);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage(selectedUser.suspended ? "Account restored." : "Account suspended."); setSelectedUser(null); setReason(""); await loadAdminData(); }
    setIsActing(false);
  }

  async function resolveReport(resolutionStatus: "resolved" | "dismissed") {
    if (!selectedReport) return;
    setIsActing(true); setActionError(""); setSuccessMessage("");
    const result = await resolveReportService(selectedReport.id, reason, resolutionStatus);
    if (result.error) setActionError(result.error);
    else { setSuccessMessage("Report resolution recorded."); setSelectedReport(null); setReason(""); await loadAdminData(); }
    setIsActing(false);
  }

  const metricItems: { label: string; value: number | string; icon: LucideIcon }[] = [
    { label: "Registered users", value: counts.users, icon: Users },
    { label: "Verified organizers", value: counts.verified, icon: ShieldCheck },
    { label: "Pending organizer applications", value: counts.pendingOrganizers, icon: Building2 },
    { label: "Active campaigns", value: counts.activeCampaigns, icon: Megaphone },
    { label: "Campaigns awaiting approval", value: counts.pendingCampaigns, icon: Megaphone },
    { label: "Confirmed donations", value: counts.donations, icon: WalletCards },
    { label: "Volunteer registrations", value: counts.volunteers, icon: Users },
    { label: "Reported content", value: counts.reports, icon: Flag },
  ];

  return (
    <DashboardFrame activeSection={tab} description="Moderation, organizer verification, user governance and audit history in one place." eyebrow="Administrator control" onSectionChange={setTab} sections={tabs} title="Admin dashboard">
      {actionError ? <div className="mb-5"><ErrorMessage message={actionError} title="Action was not completed" /></div> : null}
      {successMessage ? <p aria-live="polite" className="mb-5 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{successMessage}</p> : null}

      <div className="min-w-0">
          {isLoading ? <Loading label="Loading administration data..." /> : null}
          {loadError ? <ErrorMessage message={loadError} title="Administration unavailable" /> : null}

          {!isLoading && !loadError && tab === "overview" ? <div className="space-y-5"><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{metricItems.map(({ label, value, icon: Icon }) => <Card className="p-4" key={label}><Icon aria-hidden="true" className="text-forest-secondary" size={20} /><p className="mt-3 text-xs font-bold uppercase text-ink/50">{label}</p><p className="mt-1 font-display text-2xl text-forest">{value}</p></Card>)}</div><div className="grid gap-4 xl:grid-cols-3"><Card><p className="text-xs font-bold uppercase tracking-wide text-forest-secondary">Organizer reviews</p><p className="mt-2 font-display text-3xl text-forest">{pendingOrganizers.length}</p><p className="mt-1 text-sm text-ink/60">Applications awaiting a decision</p><Button className="mt-4" onClick={() => setTab("organizers")} size="sm" type="button" variant="secondary">Review organizers</Button></Card><Card><p className="text-xs font-bold uppercase tracking-wide text-forest-secondary">Campaign approvals</p><p className="mt-2 font-display text-3xl text-forest">{pendingCampaigns.length}</p><p className="mt-1 text-sm text-ink/60">Campaigns waiting for moderation</p><Button className="mt-4" onClick={() => setTab("campaigns")} size="sm" type="button" variant="secondary">Review campaigns</Button></Card><Card><p className="text-xs font-bold uppercase tracking-wide text-forest-secondary">Open reports</p><p className="mt-2 font-display text-3xl text-forest">{counts.reports}</p><p className="mt-1 text-sm text-ink/60">Reports that need review</p><Button className="mt-4" onClick={() => setTab("reports")} size="sm" type="button" variant="secondary">Review reports</Button></Card></div></div> : null}

          {!isLoading && !loadError && tab === "users" ? <Card><h2 className="font-display text-2xl text-forest">Platform users</h2><p className="mt-2 text-sm text-ink/65">Private beneficiary information is not included in this view.</p><ul className="mt-5 divide-y divide-forest/10">{users.map((record) => <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={record.user_id}><div><p className="font-semibold text-forest">{record.full_name || "Name not provided"}</p><p className="mt-1 text-sm text-ink/65">{record.preferred_city} · {record.organizer_status} · {record.suspended ? "Suspended" : "Active"}</p></div><Button onClick={() => { setSelectedUser(record); setReason(""); }} size="sm" type="button" variant="secondary">{record.suspended ? "Restore account" : "Suspend account"}</Button></li>)}</ul></Card> : null}

          {!isLoading && !loadError && tab === "organizers" ? <div className="space-y-5"><Card><h2 className="font-display text-2xl text-forest">Organizer applications</h2>{pendingOrganizers.length === 0 ? <p className="mt-4 text-sm text-ink/65">No pending applications. New applications will appear here for review.</p> : <ul className="mt-4 divide-y divide-forest/10">{pendingOrganizers.map((organizer) => { const application = applications.find((item) => item.user_id === organizer.user_id); const organization = organizations.find((item) => item.id === application?.organization_id); const applicationName = organization?.name ?? application?.organization_name; const applicationCity = organization?.city ?? application?.city; const applicationEmail = organization?.contact_email ?? application?.contact_email; const applicationDescription = organization?.description ?? application?.description; return <li className="py-5" key={organizer.user_id}><div className="flex flex-col gap-3 sm:flex-row sm:justify-between"><div><p className="font-semibold text-forest">{organizer.full_name || "Name not provided"}</p><p className="mt-1 text-sm text-ink/65">Requested {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(organizer.created_at))}</p>{applicationName ? <div className="mt-3 rounded-md bg-cream px-3 py-3 text-sm text-ink/70"><p className="font-semibold text-forest">{applicationName}</p><p>{applicationCity} · {applicationEmail}</p>{application?.contact_phone ? <p>{application.contact_phone}</p> : null}<p className="mt-1">{applicationDescription || "No organization description"}</p>{application?.submitted_reason ? <p className="mt-2"><strong>Request:</strong> {application.submitted_reason}</p> : null}</div> : <p className="mt-3 text-sm text-ink/55">Organization details have not been submitted yet.</p>}{application ? applicationDocuments.filter((documentRecord) => documentRecord.application_id === application.id).map((documentRecord) => <button className="mt-2 block text-sm font-semibold text-forest underline underline-offset-2" key={documentRecord.id} onClick={() => void openDocument(documentRecord)} type="button">View {documentRecord.document_name}</button>) : null}</div><div className="flex flex-wrap items-start gap-2"><Button disabled={isActing} onClick={() => void approveOrganizer(organizer)} size="sm" type="button"><Check aria-hidden="true" size={16} /> Approve</Button><Button disabled={isActing} onClick={() => { setSelectedOrganizer(organizer); setReason(""); }} size="sm" type="button" variant="secondary">Reject</Button></div></div><label className="mt-3 block text-sm font-semibold text-ink">Request additional information<input className={fieldClass} defaultValue="" onChange={(event) => setReason(event.target.value)} /></label><Button className="mt-2" disabled={isActing || !reason.trim()} onClick={() => void requestInformation(organizer)} size="sm" type="button" variant="secondary">Send request</Button></li>; })}</ul>}</Card></div> : null}

          {!isLoading && !loadError && tab === "campaigns" ? <Card><h2 className="font-display text-2xl text-forest">Campaign moderation</h2>{pendingCampaigns.length === 0 ? <p className="mt-4 text-sm text-ink/65">No campaigns awaiting approval.</p> : <ul className="mt-4 divide-y divide-forest/10">{pendingCampaigns.map((campaign) => <li className="py-4" key={campaign.id}><div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><div className="min-w-0"><p className="font-semibold text-forest">{campaign.title}</p><p className="mt-1 text-sm text-ink/65">{campaign.category} · {campaign.city} · {campaign.event_date}{campaign.start_time ? ` · ${campaign.start_time.slice(0, 5)}–${campaign.end_time?.slice(0, 5)}` : ""}</p>{campaign.description ? <p className="mt-2 max-w-2xl text-sm text-ink/75">{campaign.description}</p> : null}<p className="mt-1 text-xs text-ink/60">Location: {campaign.location ?? "—"} · {campaign.meal_target ?? 0} meals · {campaign.required_volunteers ?? 0} volunteers · Contact: {campaign.contact_details ?? "—"}</p><p className="mt-1 text-xs text-ink/60">{campaign.latitude !== null && campaign.latitude !== undefined && campaign.longitude !== null && campaign.longitude !== undefined ? <a className="font-semibold text-forest underline" href={`https://www.openstreetmap.org/?mlat=${campaign.latitude}&mlon=${campaign.longitude}#map=17/${campaign.latitude}/${campaign.longitude}`} rel="noopener noreferrer" target="_blank">Check map pin ({Number(campaign.latitude).toFixed(4)}, {Number(campaign.longitude).toFixed(4)})</a> : "No map pin — it will not appear on the public map."}</p></div><div className="flex gap-2"><Button disabled={isActing} onClick={() => void moderateCampaign(campaign, "Published")} size="sm" type="button">Approve</Button><Button disabled={isActing} onClick={() => void moderateCampaign(campaign, "Rejected")} size="sm" type="button" variant="secondary">Reject</Button><Button disabled={isActing} onClick={() => { setSelectedCampaign(campaign); setReason(""); }} size="sm" type="button" variant="secondary">Suspend</Button></div></div></li>)}</ul>}<h3 className="mt-6 text-sm font-bold uppercase text-forest-secondary">Other active campaigns</h3>{campaigns.filter((campaign) => campaign.status !== "Pending approval").slice(0, 12).map((campaign) => <div className="mt-2 flex justify-between border-t border-forest/10 py-3 text-sm" key={campaign.id}><span><strong className="text-forest">{campaign.title}</strong> · {campaign.status}</span>{campaign.status !== "Cancelled" ? <button className="font-semibold text-forest underline underline-offset-2" onClick={() => { setSelectedCampaign(campaign); setReason(""); }} type="button">Suspend</button> : null}</div>)}</Card> : null}

          {!isLoading && !loadError && tab === "reports" ? <Card><h2 className="font-display text-2xl text-forest">Reported content</h2>{reports.length === 0 ? <p className="mt-4 text-sm text-ink/65">No reports have been submitted.</p> : <ul className="mt-4 divide-y divide-forest/10">{reports.map((report) => <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={report.id}><div><p className="font-semibold text-forest">{report.record_type}: {report.record_type === "campaign" ? (campaigns.find((campaign) => campaign.id === report.record_id)?.title ?? report.record_id) : report.record_id}</p><p className="mt-1 text-sm text-ink/65">{report.reason}</p><p className="mt-1 text-xs uppercase text-ink/45">{report.status}</p></div>{report.status === "open" || report.status === "reviewing" ? <Button onClick={() => { setSelectedReport(report); setReason(""); }} size="sm" type="button" variant="secondary">Resolve</Button> : null}</li>)}</ul>}</Card> : null}

          {!isLoading && !loadError && tab === "analytics" ? <Card><h2 className="font-display text-2xl text-forest">Platform analytics</h2><div className="mt-5 grid gap-3 sm:grid-cols-2">{metricItems.map(({ label, value }) => <div className="border-b border-forest/10 py-3" key={label}><p className="text-sm text-ink/60">{label}</p><p className="mt-1 font-display text-2xl text-forest">{value}</p></div>)}</div></Card> : null}

          {!isLoading && !loadError && tab === "settings" ? <Card><h2 className="font-display text-2xl text-forest">Audit log</h2><p className="mt-2 text-sm text-ink/65">Signed-in administrator: {user?.email}</p>{auditLog.length === 0 ? <p className="mt-4 text-sm text-ink/65">No administrative actions have been recorded.</p> : <ul className="mt-4 divide-y divide-forest/10">{auditLog.map((item) => <li className="py-3 text-sm" key={item.id}><p className="font-semibold text-forest">{item.action} · {item.record_type}</p><p className="mt-1 text-ink/65">Record {item.record_id} · {new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.created_at))}</p>{item.reason ? <p className="mt-1 text-ink/65">Reason: {item.reason}</p> : null}</li>)}</ul>}</Card> : null}
      </div>

      <ConfirmationDialog confirmLabel={isActing ? "Rejecting..." : "Reject application"} description="Reject this organizer application with a clear reason. The reason will be recorded in the audit trail." onClose={() => setSelectedOrganizer(null)} onConfirm={() => void rejectOrganizer()} open={selectedOrganizer !== null} title="Reject organizer application"><label className="mt-4 block text-sm font-semibold text-ink">Rejection reason<textarea className={`${fieldClass} min-h-24 resize-y`} minLength={3} value={reason} onChange={(event) => setReason(event.target.value)} /></label></ConfirmationDialog>

      <ConfirmationDialog confirmLabel={isActing ? "Suspending..." : "Suspend campaign"} description="Suspending makes the campaign private and cancelled, and records the administrator reason." onClose={() => setSelectedCampaign(null)} onConfirm={() => void suspendCampaign()} open={selectedCampaign !== null} title="Suspend campaign"><label className="mt-4 block text-sm font-semibold text-ink">Suspension reason<textarea className={`${fieldClass} min-h-24 resize-y`} minLength={3} value={reason} onChange={(event) => setReason(event.target.value)} /></label></ConfirmationDialog>

      <ConfirmationDialog confirmLabel={isActing ? "Updating..." : selectedUser?.suspended ? "Restore account" : "Suspend account"} description={selectedUser?.suspended ? "Restore authentication and account access for this user." : "Suspend authentication and record a reason for this account."} onClose={() => setSelectedUser(null)} onConfirm={() => void setUserSuspension()} open={selectedUser !== null} title={selectedUser?.suspended ? "Restore user account" : "Suspend user account"}>{selectedUser && !selectedUser.suspended ? <label className="mt-4 block text-sm font-semibold text-ink">Suspension reason<textarea className={`${fieldClass} min-h-24 resize-y`} minLength={3} value={reason} onChange={(event) => setReason(event.target.value)} /></label> : null}</ConfirmationDialog>

      <ConfirmationDialog confirmLabel={isActing ? "Resolving..." : "Resolve report"} description="Record a resolution or dismiss this report. This action is written to the audit log." onClose={() => setSelectedReport(null)} onConfirm={() => void resolveReport("resolved")} open={selectedReport !== null} title="Resolve reported content"><label className="mt-4 block text-sm font-semibold text-ink">Resolution summary<textarea className={`${fieldClass} min-h-24 resize-y`} minLength={3} value={reason} onChange={(event) => setReason(event.target.value)} /></label></ConfirmationDialog>
    </DashboardFrame>
  );
}
