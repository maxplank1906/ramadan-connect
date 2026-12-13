import { useEffect, useState, type FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Building2, CalendarDays, CircleDollarSign, Clock3, LayoutDashboard, Lock, Megaphone,
  Plus, Recycle, Settings, ShieldCheck, Users, Utensils, WalletCards,
} from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Loading } from "../../../components/ui/Loading";
import { ProgressBar } from "../../../components/ui/ProgressBar";
import { getOrganizerWorkspace } from "../../../services/organizerService";
import { saveOwnOrganization } from "../../../services/organizationService";
import { completeCampaign, EDITABLE_CAMPAIGN_STATUSES, postCampaignUpdate, saveCampaign as saveCampaignService, submitCampaignForReview, updateCampaignStatus as updateCampaignStatusService, updateDistributionProgress, uploadCampaignCover } from "../../../services/campaignMutationService";
import { LocationPicker } from "../../map/LocationPicker";
import { categoryForSlug, isValidCoordinate } from "../../map/mapCategories";
import { VolunteerShiftManager } from "../components/VolunteerShiftManager";
import { OrganizerFoodRescuePanel } from "../../foodRescue/OrganizerFoodRescuePanel";
import { decideVolunteerRegistration } from "../../../services/volunteerService";
import { useAuth } from "../AuthProvider";
import { DashboardFrame } from "../components/DashboardFrame";
import { DonationPlanManager } from "../components/DonationPlanManager";
import { decideVolunteerApplication, type OrganizerVolunteerApplication } from "../../../services/volunteerService";
import type { CampaignDonationRecord } from "../../../services/contributionService";
import { StepWizard } from "../components/StepWizard";
import { clearWizardDraft, readWizardDraft, writeWizardDraft } from "../components/wizardDraft";

type Tab = "overview" | "campaigns" | "create" | "shifts" | "volunteers" | "rescue" | "contributions" | "profile" | "settings";

interface Organization {
  id: string; name: string; city: string; contact_email: string; contact_phone: string | null;
  description: string; verified: boolean;
}

interface Campaign {
  id: string; organization_id: string; title: string; category: string; description: string;
  cover_image_url: string | null; location: string; city: string; event_date: string;
  start_time: string; end_time: string; meal_target: number; required_volunteers: number;
  required_resources: string; contact_details: string; visibility: "private" | "public";
  status: "Draft" | "Pending approval" | "Published" | "Active" | "Completed" | "Rejected" | "Cancelled";
  confirmed_meals_distributed: number; review_note: string | null;
  latitude: number | string | null; longitude: number | string | null;
}

interface Registration { id: string; campaign_id: string; volunteer_id: string; status: string; message: string; created_at: string }
interface Contribution { id: string; campaign_id: string; amount_pkr: number | null; resource_description: string; status: string; created_at: string }

const tabs: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "campaigns", label: "My Campaigns", icon: Megaphone },
  { id: "create", label: "Create Campaign", icon: Plus },
  { id: "shifts", label: "Volunteer Shifts", icon: Clock3 },
  { id: "volunteers", label: "Volunteer Applications", icon: Users },
  { id: "rescue", label: "Food Rescue", icon: Recycle },
  { id: "contributions", label: "Contributions", icon: WalletCards },
  { id: "profile", label: "Organization Profile", icon: Building2 },
  { id: "settings", label: "Settings", icon: Settings },
];

const categories = ["Sehri", "Iftar", "Food distribution", "Ration", "Eid support", "Food rescue"];
const cities = ["Islamabad", "Rawalpindi", "Lahore", "Karachi", "Other"];
const campaignWizardSteps = ["Campaign details", "Date and place", "Goals and resources", "Review"];

const fieldClass = "mt-2 min-h-11 w-full rounded-md border border-forest/20 bg-white px-3 text-sm text-ink outline-none focus:border-forest-secondary focus:ring-2 focus:ring-forest-secondary/20";
const labelClass = "text-sm font-semibold text-ink";

const emptyCampaign = {
  title: "", category: "Iftar", description: "", location: "", city: "Islamabad",
  event_date: "", start_time: "17:00", end_time: "20:00", meal_target: 100,
  required_volunteers: 10, required_resources: "", contact_details: "",
  latitude: null as number | null, longitude: null as number | null,
};

function categorySlugOf(category: string) {
  return category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function OrganizerDashboardPage() {
  const { user, profile } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => (tabs.some((item) => item.id === searchParams.get("tab")) ? searchParams.get("tab") as Tab : "overview"));
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [volunteerApplications, setVolunteerApplications] = useState<OrganizerVolunteerApplication[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [donations, setDonations] = useState<CampaignDonationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingCampaign, setEditingCampaign] = useState<Campaign | null>(null);
  const campaignDraftKey = `ramadan-connect-campaign-draft-${user?.id ?? "guest"}`;
  const [campaignDraft] = useState(() => readWizardDraft<typeof emptyCampaign>(campaignDraftKey));
  const [campaignStep, setCampaignStep] = useState(() => Math.min(campaignDraft?.step ?? 0, campaignWizardSteps.length - 1));
  const [campaignForm, setCampaignForm] = useState(() => ({ ...emptyCampaign, ...campaignDraft?.values }));
  const [campaignFieldErrors, setCampaignFieldErrors] = useState<Record<string, string>>({});
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editingCampaign) return;
    writeWizardDraft(campaignDraftKey, campaignStep, campaignForm);
  }, [campaignDraftKey, campaignForm, campaignStep, editingCampaign]);

  async function loadWorkspace() {
    if (!user) { setIsLoading(false); setError("Sign in to load this workspace."); return; }
    setIsLoading(true); setError("");
    const result = await getOrganizerWorkspace(user.id);
    if (result.error || !result.data) {
      setError(result.error ?? "The organizer workspace could not be loaded.");
      setOrganization(null); setCampaigns([]); setRegistrations([]); setVolunteerApplications([]); setContributions([]); setDonations([]);
    } else {
      setOrganization(result.data.organization as Organization | null);
      setCampaigns(result.data.campaigns as unknown as Campaign[]);
      setRegistrations(result.data.registrations as Registration[]);
      setVolunteerApplications(result.data.volunteerApplications);
      setContributions(result.data.contributions as Contribution[]);
      setDonations(result.data.donations);
    }
    setIsLoading(false);
  }

  useEffect(() => { void loadWorkspace(); }, [user?.id]);

  async function saveOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!user) return;
    const form = new FormData(event.currentTarget);
    setSaving(true); setError(""); setNotice("");
    const values = {
      name: String(form.get("name") ?? "").trim(), city: String(form.get("city") ?? "Islamabad"),
      contact_email: String(form.get("contact_email") ?? "").trim(),
      contact_phone: String(form.get("contact_phone") ?? "").trim() || null,
      description: String(form.get("description") ?? "").trim(), owner_id: user.id,
    };
    const result = await saveOwnOrganization(user.id, organization as Organization | null, values);
    if (result.error) setError(result.error);
    else { setOrganization(result.data as Organization); setNotice("Organization profile saved."); }
    setSaving(false);
  }

  async function saveCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!user) return;
    if (!validateCampaignStep(true)) return;
    if (!organization) { setError("Create an organization profile before creating campaigns."); setTab("profile"); return; }
    setSaving(true); setError(""); setNotice("");

    let coverImageUrl = editingCampaign?.cover_image_url ?? null;
    if (coverFile) {
      if (coverFile.size > 5 * 1024 * 1024) {
        setError("The cover image must be 5 MB or smaller.");
        setSaving(false);
        return;
      }
      if (!["image/jpeg", "image/png", "image/webp"].includes(coverFile.type)) {
        setError("Use a JPG, PNG, or WebP cover image.");
        setSaving(false);
        return;
      }
      const campaignId = editingCampaign?.id ?? crypto.randomUUID();
      const upload = await uploadCampaignCover(user.id, campaignId, coverFile);
      if (upload.error || !upload.data) {
        setError(upload.error ?? "Cover upload failed.");
        setSaving(false);
        return;
      }
      coverImageUrl = upload.data;
    }

    const values = {
      title: campaignForm.title,
      category: campaignForm.category,
      description: campaignForm.description,
      location: campaignForm.location,
      city: campaignForm.city,
      event_date: campaignForm.event_date,
      start_time: campaignForm.start_time,
      end_time: campaignForm.end_time,
      cover_image_url: coverImageUrl,
      meal_target: Number(campaignForm.meal_target),
      required_volunteers: Number(campaignForm.required_volunteers),
      required_resources: campaignForm.required_resources,
      contact_details: campaignForm.contact_details,
      latitude: campaignForm.latitude,
      longitude: campaignForm.longitude,
    };

    const result = await saveCampaignService(
      editingCampaign?.id ?? null,
      user.id,
      organization.id,
      values,
    );

    if (result.error) setError(result.error);
    else {
      setNotice(editingCampaign ? "Campaign changes saved." : "Campaign created as a draft.");
      clearWizardDraft(campaignDraftKey);
      setEditingCampaign(null); setCampaignForm(emptyCampaign); setCoverFile(null); setCampaignStep(0); setTab("campaigns");
      await loadWorkspace();
    }
    setSaving(false);
  }

  function editCampaign(campaign: Campaign) {
    setEditingCampaign(campaign);
    setCampaignForm({
      title: campaign.title, category: campaign.category, description: campaign.description,
      location: campaign.location, city: campaign.city, event_date: campaign.event_date,
      start_time: campaign.start_time.slice(0, 5), end_time: campaign.end_time.slice(0, 5),
      meal_target: campaign.meal_target, required_volunteers: campaign.required_volunteers,
      required_resources: campaign.required_resources, contact_details: campaign.contact_details,
      latitude: campaign.latitude === null ? null : Number(campaign.latitude),
      longitude: campaign.longitude === null ? null : Number(campaign.longitude),
    });
    setCampaignStep(0);
    setCampaignFieldErrors({});
    setTab("create");
  }

  function validateCampaignStep(all = false) {
    const errors: Record<string, string> = {};
    const sections = all ? [0, 1, 2] : [campaignStep];
    if (sections.includes(0)) {
      if (campaignForm.title.trim().length < 3) errors.title = "Enter a title with at least 3 characters.";
      if (campaignForm.description.trim().length < 20) errors.description = "Add at least 20 characters of helpful campaign detail.";
    }
    if (sections.includes(1)) {
      if (campaignForm.location.trim().length < 2) errors.location = "Enter the distribution or event location.";
      if (!campaignForm.event_date) errors.event_date = "Choose an event date.";
      else if (!editingCampaign && campaignForm.event_date < new Date().toISOString().slice(0, 10)) errors.event_date = "Choose today or a future date.";
      if (!campaignForm.start_time || !campaignForm.end_time || campaignForm.end_time <= campaignForm.start_time) errors.end_time = "The end time must be later than the start time.";
      if (!isValidCoordinate(campaignForm.latitude, campaignForm.longitude)) errors.coordinates = "Drop a pin on the public distribution point so people can find this campaign on the map.";
    }
    if (sections.includes(2)) {
      if (!Number.isInteger(Number(campaignForm.meal_target)) || Number(campaignForm.meal_target) < 0) errors.meal_target = "Enter a whole number of 0 or more.";
      if (!Number.isInteger(Number(campaignForm.required_volunteers)) || Number(campaignForm.required_volunteers) < 0) errors.required_volunteers = "Enter a whole number of 0 or more.";
      if (campaignForm.contact_details.trim().length < 3) errors.contact_details = "Add a phone number or email organizers can use.";
    }
    setCampaignFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitForReview(campaignId: string) {
    const campaign = campaigns.find((item) => item.id === campaignId);
    if (campaign && !isValidCoordinate(campaign.latitude, campaign.longitude)) {
      setError("Add the public map location (Edit → Date and place) before submitting for review.");
      return;
    }
    setSaving(true); setError(""); setNotice("");
    const result = await submitCampaignForReview(campaignId);
    if (result.error) setError(result.error);
    else { setNotice("Campaign submitted to administrators for moderation."); await loadWorkspace(); }
    setSaving(false);
  }

  async function cancelCampaign(campaign: Campaign) {
    if (!window.confirm(`Cancel "${campaign.title}"? It will be removed from the public directory and cannot be reopened.`)) return;
    setSaving(true); setError(""); setNotice("");
    const result = await updateCampaignStatusService(campaign.id, "Cancelled");
    if (result.error) setError(result.error);
    else { setNotice("Campaign cancelled and removed from the public directory."); await loadWorkspace(); }
    setSaving(false);
  }

  async function markCompleted(campaign: Campaign) {
    if (!window.confirm(`Mark "${campaign.title}" as completed? It will leave the public directory and map so nobody thinks it is still running.`)) return;
    setSaving(true); setError(""); setNotice("");
    const result = await completeCampaign(campaign.id, campaign.status);
    if (result.error) setError(result.error);
    else { setNotice("Campaign marked completed. Its history stays in your dashboard."); }
    await loadWorkspace();
    setSaving(false);
  }

  async function updateProgress(campaign: Campaign, distributed: number) {
    if (distributed === campaign.confirmed_meals_distributed || Number.isNaN(distributed)) return;
    setSaving(true); setError(""); setNotice("");
    const result = await updateDistributionProgress(campaign.id, distributed);
    if (result.error) setError(result.error);
    else { setNotice("Distribution progress updated."); await loadWorkspace(); }
    setSaving(false);
  }

  async function decideVolunteer(registration: Registration, status: "accepted" | "rejected") {
    setSaving(true); setError("");
    const result = await decideVolunteerRegistration(registration.id, status);
    if (result.error) setError(result.error);
    else { setNotice(`Volunteer registration ${status}.`); await loadWorkspace(); }
    setSaving(false);
  }

  async function decideShiftApplication(application: OrganizerVolunteerApplication, status: "confirmed" | "rejected") {
    setSaving(true); setError("");
    const result = await decideVolunteerApplication(application.id, status);
    if (result.error) setError(result.error);
    else { setNotice(`Shift application ${status === "confirmed" ? "confirmed" : "declined"}.`); await loadWorkspace(); }
    setSaving(false);
  }

  async function postUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!user) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const campaignId = String(form.get("campaign_id") ?? "");
    const title = String(form.get("title") ?? "").trim();
    const message = String(form.get("message") ?? "").trim();
    if (!campaignId || !title || !message) return;
    setSaving(true); setError("");
    const result = await postCampaignUpdate(campaignId, user.id, title, message);
    if (result.error) setError(result.error);
    else { setNotice("Campaign update posted."); formElement.reset(); }
    setSaving(false);
  }

  const activeCount = campaigns.filter((campaign) => campaign.status === "Active" || campaign.status === "Published").length;
  const mealTarget = campaigns.reduce((sum, campaign) => sum + campaign.meal_target, 0);
  const mealsDistributed = campaigns.reduce((sum, campaign) => sum + campaign.confirmed_meals_distributed, 0);
  const contributionTotal = donations.reduce((sum, donation) => sum + donation.amount_pkr, 0) + contributions.reduce((sum, contribution) => sum + (contribution.amount_pkr ?? 0), 0);
  const pendingActions = campaigns.filter((campaign) => campaign.status === "Draft" || campaign.status === "Rejected").length + registrations.filter((item) => item.status === "pending").length + volunteerApplications.filter((item) => item.status === "submitted").length;
  const metrics: { label: string; value: string | number; icon: LucideIcon }[] = [
    { label: "Active campaigns", value: activeCount, icon: Megaphone },
    { label: "Total meals targeted", value: mealTarget.toLocaleString(), icon: Utensils },
    { label: "Meals distributed", value: mealsDistributed.toLocaleString(), icon: CircleDollarSign },
    { label: "Volunteer applications", value: registrations.length + volunteerApplications.length, icon: Users },
    { label: "Contributions received", value: `PKR ${contributionTotal.toLocaleString()}`, icon: WalletCards },
    { label: "Pending actions", value: pendingActions, icon: CalendarDays },
  ];

  return (
    <DashboardFrame activeSection={tab} description="Manage campaigns, volunteer coordination, and organization activity." eyebrow="Verified organizer" onSectionChange={setTab} sections={tabs} title="Organizer dashboard">
      <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-900">
        <ShieldCheck aria-hidden="true" size={17} /> Organizer verified · {profile?.preferred_city ?? ""}
      </p>
      {error ? <div className="mb-5"><ErrorMessage message={error} title="Workspace action failed" /></div> : null}
      {notice ? <p aria-live="polite" className="mb-5 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{notice}</p> : null}

      <div className="min-w-0">
          {isLoading ? <Loading label="Loading organizer workspace..." /> : null}

          {!isLoading && tab === "overview" ? (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {metrics.map(({ label, value, icon: Icon }) => (
                  <Card className="p-4" key={label}><Icon aria-hidden="true" className="text-forest-secondary" size={20} /><p className="mt-3 text-xs font-bold uppercase text-ink/50">{label}</p><p className="mt-1 font-display text-2xl text-forest">{String(value)}</p></Card>
                ))}
              </div>
              {campaigns.length ? <Card><h2 className="font-display text-2xl text-forest">Distribution progress</h2><p className="mt-1 text-sm text-ink/60">Confirmed meals compared with each campaign target.</p><div className="mt-5 grid gap-4">{campaigns.slice(0, 5).map((campaign) => <div key={campaign.id}><div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm"><span className="font-semibold text-forest">{campaign.title}</span><span className="text-ink/60">{campaign.confirmed_meals_distributed.toLocaleString()} / {campaign.meal_target.toLocaleString()} meals</span></div><ProgressBar label={`${campaign.title}: ${campaign.confirmed_meals_distributed} of ${campaign.meal_target} meals`} value={campaign.meal_target ? campaign.confirmed_meals_distributed / campaign.meal_target * 100 : 0} size="sm" /></div>)}</div></Card> : <Card><h2 className="font-display text-xl text-forest">Your campaign overview</h2><p className="mt-2 text-sm text-ink/65">Create your first campaign to track its meal distribution progress here.</p><Button className="mt-4" onClick={() => setTab("create")} size="sm" type="button">Create campaign</Button></Card>}
              {!organization ? <Card><h2 className="font-display text-xl text-forest">Complete your organization profile</h2><p className="mt-2 text-sm text-ink/65">A verified organization is required before you can create campaigns.</p><Button className="mt-4" onClick={() => setTab("profile")} size="sm" type="button">Set up organization</Button></Card> : null}
            </div>
          ) : null}

          {!isLoading && tab === "campaigns" ? (
            <div className="space-y-4">
              {campaigns.length === 0 ? <Card><h2 className="font-display text-xl text-forest">No campaigns yet</h2><p className="mt-2 text-sm text-ink/65">Create a campaign draft to begin coordination.</p><Button className="mt-4" onClick={() => setTab("create")} size="sm" type="button">Create campaign</Button></Card> : campaigns.map((campaign) => (
                <Card key={campaign.id}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase text-forest-secondary"><span aria-hidden="true" className="mr-1.5 inline-block size-2.5 rounded-full align-middle" style={{ background: categoryForSlug(categorySlugOf(campaign.category)).color }} />{campaign.category} · <span data-testid="campaign-status">{statusLabel(campaign.status)}</span></p>
                      <h2 className="mt-1 font-display text-2xl text-forest">{campaign.title}</h2>
                      <p className="mt-1 text-sm text-ink/60">{campaign.location}, {campaign.city} · {campaign.event_date}</p>
                      <p className="mt-1 text-xs text-ink/55">{isValidCoordinate(campaign.latitude, campaign.longitude) ? `Map pin: ${Number(campaign.latitude).toFixed(4)}, ${Number(campaign.longitude).toFixed(4)}` : "No map pin yet — edit the campaign to add one."}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {EDITABLE_CAMPAIGN_STATUSES.includes(campaign.status) ? <Button disabled={saving} onClick={() => editCampaign(campaign)} size="sm" type="button" variant="secondary">Edit details</Button> : <span className="inline-flex items-center gap-1 text-xs text-ink/55" title="Approved content is locked so the public sees exactly what an administrator reviewed."><Lock aria-hidden="true" size={13} /> Details locked</span>}
                      {EDITABLE_CAMPAIGN_STATUSES.includes(campaign.status) ? <Button disabled={saving} onClick={() => void submitForReview(campaign.id)} size="sm" type="button">Submit for review</Button> : null}
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-ink/65">{statusHelp(campaign.status)}</p>
                  {campaign.review_note ? <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">Review note: {campaign.review_note}</p> : null}
                  {campaign.status === "Published" || campaign.status === "Active" ? (
                    <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_auto]">
                      <label className={labelClass}>Confirmed meals distributed (of {campaign.meal_target.toLocaleString()})<input className={fieldClass} defaultValue={campaign.confirmed_meals_distributed} key={`${campaign.id}-${campaign.confirmed_meals_distributed}`} max={campaign.meal_target} min={0} type="number" onBlur={(event) => void updateProgress(campaign, Math.min(campaign.meal_target, Math.max(0, Math.round(Number(event.target.value)))))} /></label>
                      <div className="flex items-end gap-2">
                        <Button disabled={saving} onClick={() => void markCompleted(campaign)} size="sm" type="button" variant="secondary">Mark completed</Button>
                        <Button disabled={saving} onClick={() => void cancelCampaign(campaign)} size="sm" type="button" variant="secondary">Cancel campaign</Button>
                      </div>
                    </div>
                  ) : null}
                  <DonationPlanManager campaignId={campaign.id} />
                </Card>
              ))}
            </div>
          ) : null}

          {!isLoading && tab === "create" ? (
            <Card>
              <h2 className="font-display text-2xl text-forest">{editingCampaign ? "Edit campaign" : "Create campaign"}</h2>
              <p className="mt-2 text-sm text-ink/65">Add campaign details in a few short steps. Your draft is saved on this device until you create it.</p>
              <form className="mt-5" noValidate onSubmit={(event) => void saveCampaign(event)}>
                <StepWizard
                  busy={saving}
                  onNext={() => {
                    if (campaignStep < campaignWizardSteps.length - 1 && validateCampaignStep()) setCampaignStep((current) => current + 1);
                  }}
                  onStepChange={setCampaignStep}
                  saved={Boolean(campaignDraft)}
                  step={campaignStep}
                  steps={campaignWizardSteps}
                  submitLabel={editingCampaign ? "Save changes" : "Create draft"}
                >
                  {campaignStep === 0 ? <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>Campaign title<input aria-invalid={Boolean(campaignFieldErrors.title)} className={fieldClass} maxLength={140} minLength={3} value={campaignForm.title} onChange={(event) => { setCampaignForm({ ...campaignForm, title: event.target.value }); setCampaignFieldErrors({ ...campaignFieldErrors, title: "" }); }} />{campaignFieldErrors.title ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.title}</span> : null}</label>
                    <label className={labelClass}>Campaign category<select className={fieldClass} value={campaignForm.category} onChange={(event) => setCampaignForm({ ...campaignForm, category: event.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
                    <label className={`sm:col-span-2 ${labelClass}`}>Description<textarea aria-invalid={Boolean(campaignFieldErrors.description)} className={`${fieldClass} min-h-28 resize-y`} maxLength={5000} minLength={20} value={campaignForm.description} onChange={(event) => { setCampaignForm({ ...campaignForm, description: event.target.value }); setCampaignFieldErrors({ ...campaignFieldErrors, description: "" }); }} />{campaignFieldErrors.description ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.description}</span> : null}<span className="text-xs font-normal text-ink/55">Explain who the campaign serves and what each contribution supports.</span></label>
                    <label className={labelClass}>Cover image<input className={fieldClass} accept="image/jpeg,image/png,image/webp" type="file" onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)} /><span className="mt-1 block text-xs font-normal text-ink/55">JPG, PNG or WebP, up to 5 MB.</span></label>
                  </div> : null}
                  {campaignStep === 1 ? <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>Location<input aria-invalid={Boolean(campaignFieldErrors.location)} className={fieldClass} maxLength={240} value={campaignForm.location} onChange={(event) => { setCampaignForm({ ...campaignForm, location: event.target.value }); setCampaignFieldErrors({ ...campaignFieldErrors, location: "" }); }} />{campaignFieldErrors.location ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.location}</span> : null}</label>
                    <label className={labelClass}>City<select className={fieldClass} value={campaignForm.city} onChange={(event) => setCampaignForm({ ...campaignForm, city: event.target.value })}>{cities.map((city) => <option key={city}>{city}</option>)}</select></label>
                    <label className={labelClass}>Event date<input aria-invalid={Boolean(campaignFieldErrors.event_date)} className={fieldClass} type="date" value={campaignForm.event_date} onChange={(event) => { setCampaignForm({ ...campaignForm, event_date: event.target.value }); setCampaignFieldErrors({ ...campaignFieldErrors, event_date: "" }); }} />{campaignFieldErrors.event_date ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.event_date}</span> : null}</label>
                    <label className={labelClass}>Start time<input className={fieldClass} type="time" value={campaignForm.start_time} onChange={(event) => setCampaignForm({ ...campaignForm, start_time: event.target.value })} /></label>
                    <label className={labelClass}>End time<input aria-invalid={Boolean(campaignFieldErrors.end_time)} className={fieldClass} type="time" value={campaignForm.end_time} onChange={(event) => { setCampaignForm({ ...campaignForm, end_time: event.target.value }); setCampaignFieldErrors({ ...campaignFieldErrors, end_time: "" }); }} />{campaignFieldErrors.end_time ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.end_time}</span> : null}</label>
                    <div className="sm:col-span-2">
                      <p className={labelClass}>Public location on the map</p>
                      <div className="mt-2">
                        <LocationPicker
                          city={campaignForm.city}
                          color={categoryForSlug(categorySlugOf(campaignForm.category)).color}
                          error={campaignFieldErrors.coordinates}
                          key={editingCampaign?.id ?? "new"}
                          latitude={campaignForm.latitude}
                          longitude={campaignForm.longitude}
                          onChange={(latitude, longitude) => { setCampaignForm((current) => ({ ...current, latitude, longitude })); setCampaignFieldErrors((current) => ({ ...current, coordinates: "" })); }}
                        />
                      </div>
                    </div>
                  </div> : null}
                  {campaignStep === 2 ? <div className="grid gap-4 sm:grid-cols-2">
                    <label className={labelClass}>Meal target<input aria-invalid={Boolean(campaignFieldErrors.meal_target)} className={fieldClass} max={1000000} min={0} type="number" value={campaignForm.meal_target} onChange={(event) => { setCampaignForm({ ...campaignForm, meal_target: Number(event.target.value) }); setCampaignFieldErrors({ ...campaignFieldErrors, meal_target: "" }); }} />{campaignFieldErrors.meal_target ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.meal_target}</span> : null}</label>
                    <label className={labelClass}>Required volunteers<input aria-invalid={Boolean(campaignFieldErrors.required_volunteers)} className={fieldClass} max={100000} min={0} type="number" value={campaignForm.required_volunteers} onChange={(event) => { setCampaignForm({ ...campaignForm, required_volunteers: Number(event.target.value) }); setCampaignFieldErrors({ ...campaignFieldErrors, required_volunteers: "" }); }} />{campaignFieldErrors.required_volunteers ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.required_volunteers}</span> : null}</label>
                    <label className={`sm:col-span-2 ${labelClass}`}>Required resources<textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={3000} value={campaignForm.required_resources} onChange={(event) => setCampaignForm({ ...campaignForm, required_resources: event.target.value })} /><span className="text-xs font-normal text-ink/55">List supplies, food, equipment or other needs.</span></label>
                    <label className={labelClass}>Contact details<input aria-invalid={Boolean(campaignFieldErrors.contact_details)} className={fieldClass} maxLength={500} value={campaignForm.contact_details} onChange={(event) => { setCampaignForm({ ...campaignForm, contact_details: event.target.value }); setCampaignFieldErrors({ ...campaignFieldErrors, contact_details: "" }); }} />{campaignFieldErrors.contact_details ? <span className="mt-1 block font-normal text-red-800" role="alert">{campaignFieldErrors.contact_details}</span> : null}</label>
                    <label className={labelClass}>Campaign visibility<select className={fieldClass} value="private" disabled><option value="private">Private until approved</option></select></label>
                  </div> : null}
                  {campaignStep === 3 ? <div className="grid gap-3 rounded-xl bg-cream p-5 text-sm">
                    <h3 className="font-display text-xl text-forest">Review campaign draft</h3>
                    <p><strong>{campaignForm.title || "Campaign title"}</strong> · {campaignForm.category}</p>
                    <p>{campaignForm.description || "Add a campaign description before continuing."}</p>
                    <p>{campaignForm.location || "Location"} · {campaignForm.city} · {campaignForm.event_date || "Date to be selected"}</p>
                    <p>{isValidCoordinate(campaignForm.latitude, campaignForm.longitude) ? `Map pin: ${campaignForm.latitude}, ${campaignForm.longitude}` : "No map pin selected — go back to Date and place."}</p>
                    <p>{campaignForm.start_time} to {campaignForm.end_time}</p>
                    <p>{Number(campaignForm.meal_target).toLocaleString()} meal target · {Number(campaignForm.required_volunteers).toLocaleString()} volunteer places</p>
                    <p><strong>Contact:</strong> {campaignForm.contact_details || "Not entered"}</p>
                    <p className="text-xs leading-5 text-ink/60">The campaign is saved as a private draft. It will not be visible to the public until an administrator approves it.</p>
                  </div> : null}
                </StepWizard>
                {editingCampaign ? <Button className="mt-3" onClick={() => { setEditingCampaign(null); setCampaignForm(emptyCampaign); setCampaignStep(0); setCampaignFieldErrors({}); }} type="button" variant="secondary">Cancel edit</Button> : null}
              </form>
            </Card>
          ) : null}

          {!isLoading && tab === "shifts" ? <VolunteerShiftManager campaigns={campaigns} organizationId={organization?.id ?? null} /> : null}

          {!isLoading && tab === "rescue" && user ? <OrganizerFoodRescuePanel defaultCity={organization?.city ?? profile?.preferred_city ?? "Islamabad"} organizationId={organization?.id ?? null} userId={user.id} /> : null}

          {!isLoading && tab === "volunteers" ? (
            <div className="grid gap-5">
              <Card>
                <h2 className="font-display text-2xl text-forest">Shift applications</h2>
                {volunteerApplications.length === 0 ? <p className="mt-4 text-sm text-ink/65">No shift applications yet.</p> : (
                  <ul className="mt-4 divide-y divide-forest/10">
                    {volunteerApplications.map((application) => (
                      <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={application.id}>
                        <div>
                          <p className="font-semibold text-forest">{application.campaign_title} · {application.opportunity_title}</p>
                          <p className="mt-1 text-xs text-ink/55">Applicant ID: {application.applicant_user_id}</p>
                          <p className="mt-1 text-sm text-ink/65">{application.application_note || "No note"} · Status: {application.status}</p>
                          <p className="mt-1 text-xs text-ink/50">{application.starts_at ? new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(new Date(application.starts_at)) : "Time to be confirmed"}</p>
                        </div>
                        {application.status === "submitted" ? (
                          <div className="flex gap-2">
                            <Button disabled={saving} onClick={() => void decideShiftApplication(application, "confirmed")} size="sm" type="button">Confirm</Button>
                            <Button disabled={saving} onClick={() => void decideShiftApplication(application, "rejected")} size="sm" type="button" variant="secondary">Decline</Button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card>
                <h2 className="font-display text-xl text-forest">Legacy volunteer registrations</h2>
                {registrations.length === 0 ? <p className="mt-3 text-sm text-ink/65">No legacy registrations.</p> : (
                  <ul className="mt-3 divide-y divide-forest/10">{registrations.map((registration) => {
                    const campaign = campaigns.find((item) => item.id === registration.campaign_id);
                    return <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between" key={registration.id}><div><p className="font-semibold text-forest">{campaign?.title ?? "Campaign"}</p><p className="mt-1 text-sm text-ink/65">Status: {registration.status} · {registration.message || "No message"}</p></div>{registration.status === "pending" ? <div className="flex gap-2"><Button disabled={saving} onClick={() => void decideVolunteer(registration, "accepted")} size="sm" type="button">Accept</Button><Button disabled={saving} onClick={() => void decideVolunteer(registration, "rejected")} size="sm" type="button" variant="secondary">Reject</Button></div> : null}</li>;
                  })}</ul>
                )}
              </Card>
            </div>
          ) : null}

          {!isLoading && tab === "contributions" ? (
            <Card>
              <h2 className="font-display text-2xl text-forest">Contribution records</h2>
              {!donations.length && !contributions.length ? <p className="mt-4 text-sm text-ink/65">No contribution records yet.</p> : (
                <ul className="mt-4 divide-y divide-forest/10">
                  {donations.map((donation) => (
                    <li className="py-4" key={donation.id}>
                      <p className="font-semibold text-forest">PKR {donation.amount_pkr.toLocaleString()} · {donation.status}</p>
                      <p className="mt-1 text-sm text-ink/65">{campaigns.find((campaign) => campaign.id === donation.campaign_id)?.title ?? "Campaign"} · {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(donation.created_at))}</p>
                      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/60">{donation.items.map((item) => <li key={`${donation.id}-${item.planName}`}>{item.quantity} × {item.planName}</li>)}</ul>
                    </li>
                  ))}
                  {contributions.map((contribution) => <li className="py-4" key={contribution.id}><p className="font-semibold text-forest">{contribution.amount_pkr ? `PKR ${contribution.amount_pkr.toLocaleString()}` : contribution.resource_description || "Resource contribution"}</p><p className="mt-1 text-sm text-ink/65">{contribution.status} · {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(contribution.created_at))}</p></li>)}
                </ul>
              )}
            </Card>
          ) : null}

          {!isLoading && tab === "profile" ? (
            <Card><h2 className="font-display text-2xl text-forest">Organization profile</h2><p className="mt-2 text-sm text-ink/65">Only you can edit this organization. Verification is managed by administrators.</p><form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(event) => void saveOrganization(event)}><label className={labelClass}>Organization name<input className={fieldClass} name="name" defaultValue={organization?.name ?? ""} minLength={2} maxLength={120} required /></label><label className={labelClass}>City<select className={fieldClass} name="city" defaultValue={organization?.city ?? profile?.preferred_city ?? "Islamabad"}>{cities.map((city) => <option key={city}>{city}</option>)}</select></label><label className={labelClass}>Contact email<input className={fieldClass} name="contact_email" defaultValue={organization?.contact_email ?? ""} required type="email" /></label><label className={labelClass}>Contact phone<input className={fieldClass} name="contact_phone" defaultValue={organization?.contact_phone ?? ""} /></label><label className={`sm:col-span-2 ${labelClass}`}>Description<textarea className={`${fieldClass} min-h-24 resize-y`} name="description" defaultValue={organization?.description ?? ""} maxLength={2000} /></label><div className="sm:col-span-2"><Button disabled={saving} type="submit">{saving ? "Saving..." : "Save organization"}</Button></div></form></Card>
          ) : null}

          {!isLoading && tab === "settings" ? (
            <Card><h2 className="font-display text-2xl text-forest">Account settings</h2><div className="mt-4 space-y-3 text-sm text-ink/70"><p>Signed in as <strong className="text-ink">{user?.email}</strong></p><p>Organizer status: <strong className="text-ink">{profile?.organizer_status ?? "unknown"}</strong></p><Link className="inline-flex font-semibold text-forest underline underline-offset-2" to="/profile-setup">Edit personal profile</Link></div></Card>
          ) : null}

          {!isLoading && (tab === "campaigns" || tab === "volunteers") ? (
            <Card className="mt-5"><h2 className="font-display text-xl text-forest">Campaign update</h2><form className="mt-4 grid gap-3" onSubmit={(event) => void postUpdate(event)}><label className={labelClass}>Campaign<select className={fieldClass} name="campaign_id" required><option value="">Select campaign</option>{campaigns.map((campaign) => <option key={campaign.id} value={campaign.id}>{campaign.title}</option>)}</select></label><label className={labelClass}>Update title<input className={fieldClass} name="title" required maxLength={140} /></label><label className={labelClass}>Message<textarea className={`${fieldClass} min-h-24 resize-y`} name="message" required maxLength={3000} /></label><div><Button disabled={saving} size="sm" type="submit">Post update</Button></div></form></Card>
          ) : null}
      </div>
    </DashboardFrame>
  );
}

function statusLabel(status: Campaign["status"]) {
  return status === "Published" || status === "Active" ? "Live" : status;
}

function statusHelp(status: Campaign["status"]) {
  switch (status) {
    case "Draft": return "Draft — only you can see it. Submit it for review when the details and map pin are ready.";
    case "Pending approval": return "Waiting for an administrator to review it. Details are locked while it is under review.";
    case "Rejected": return "Returned by an administrator. Edit it using the review note and submit again.";
    case "Published":
    case "Active": return "Live in the public directory and map. Update meals distributed as you go, then mark it completed.";
    case "Completed": return "Completed — removed from the public directory and kept here for your records.";
    case "Cancelled": return "Cancelled — not visible to the public.";
    default: return "";
  }
}
