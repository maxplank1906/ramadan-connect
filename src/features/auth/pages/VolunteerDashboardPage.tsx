import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, Compass, UsersRound } from "lucide-react";
import { Link } from "react-router";
import { Button } from "../../../components/ui/Button";
import { Card } from "../../../components/ui/Card";
import { EmptyState } from "../../../components/ui/EmptyState";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Loading } from "../../../components/ui/Loading";
import { formatShiftWindow, listMyVolunteerApplications, listOpenVolunteerOpportunities, submitVolunteerApplication } from "../../../services/volunteerService";
import type { MyVolunteerApplication, OpenVolunteerOpportunity } from "../../../services/volunteerService";
import { useAuth } from "../AuthProvider";
import { DashboardFrame } from "../components/DashboardFrame";

type Tab = "overview" | "shifts" | "browse";
const tabs = [
  { id: "overview" as const, label: "Overview", icon: CalendarDays },
  { id: "shifts" as const, label: "My applications", icon: UsersRound },
  { id: "browse" as const, label: "Browse shifts", icon: Compass },
];

function durationHours(start: string | null, end: string | null) {
  if (!start || !end) return 0;
  return Math.max(0, (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000);
}

export function VolunteerDashboardPage() {
  const { profile, user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [applications, setApplications] = useState<MyVolunteerApplication[]>([]);
  const [opportunities, setOpportunities] = useState<OpenVolunteerOpportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    if (!user) return;
    setLoading(true);
    setError("");
    try {
    const [applicationResult, opportunityResult] = await Promise.all([
      listMyVolunteerApplications(user.id),
      listOpenVolunteerOpportunities(),
    ]);
    if (applicationResult.error) setError(applicationResult.error);
    else setApplications(applicationResult.data ?? []);
    if (opportunityResult.error) setError((current) => current || opportunityResult.error || "");
    else setOpportunities(opportunityResult.data ?? []);
    setLoading(false);
    } catch {
      setError("We could not reach Supabase to load volunteer information. Check the connection and try again.");
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [user?.id]);

  const appliedIds = useMemo(() => new Set(applications.map((application) => application.opportunity_id)), [applications]);
  const confirmed = applications.filter((application) => application.status === "confirmed");
  const scheduledHours = confirmed.reduce((sum, application) => sum + durationHours(application.startsAt, application.endsAt), 0);
  const upcoming = applications.filter((application) => application.startsAt && new Date(application.startsAt).getTime() >= Date.now());

  async function apply(opportunity: OpenVolunteerOpportunity) {
    if (!user) return;
    setBusyId(opportunity.id);
    setError("");
    setNotice("");
    const result = await submitVolunteerApplication(opportunity.id, user.id);
    if (result.error) setError(result.error);
    else {
      setNotice(`Your application for ${opportunity.title} was sent.`);
      await load();
    }
    setBusyId("");
  }

  return (
    <DashboardFrame
      activeSection={tab}
      description="Keep track of your shift applications, see confirmed upcoming commitments, and find ways to help."
      eyebrow="Volunteer workspace"
      onSectionChange={setTab}
      sections={tabs}
      title={`Volunteer dashboard${profile?.full_name ? ` · ${profile.full_name.split(" ")[0]}` : ""}`}
    >
      {error ? <div className="mb-5"><ErrorMessage message={error} title="Volunteer information could not be loaded" /></div> : null}
      {notice ? <p aria-live="polite" className="mb-5 rounded-xl border border-forest/20 bg-emerald-50 px-4 py-3 text-sm text-forest" role="status">{notice}</p> : null}
      {loading ? <Loading label="Loading your volunteer dashboard..." /> : null}
      {!loading && tab === "overview" ? (
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><p className="text-xs font-bold uppercase tracking-wide text-ink/50">Upcoming confirmed shifts</p><p className="mt-2 font-display text-3xl text-forest">{upcoming.filter((item) => item.status === "confirmed").length}</p></Card>
            <Card><p className="text-xs font-bold uppercase tracking-wide text-ink/50">Applications awaiting decision</p><p className="mt-2 font-display text-3xl text-forest">{applications.filter((item) => item.status === "submitted").length}</p></Card>
            <Card><p className="text-xs font-bold uppercase tracking-wide text-ink/50">Scheduled hours</p><p className="mt-2 font-display text-3xl text-forest">{scheduledHours.toFixed(1)}</p><p className="mt-1 text-xs text-ink/55">Based on confirmed shift times</p></Card>
          </div>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-display text-2xl text-forest">Next confirmed shifts</h2><p className="mt-1 text-sm text-ink/60">Your estimated time commitment from confirmed applications.</p></div><button className="text-sm font-semibold text-forest underline underline-offset-2" onClick={() => setTab("shifts")} type="button">See applications</button></div>
            {upcoming.filter((item) => item.status === "confirmed").length ? <ApplicationList applications={upcoming.filter((item) => item.status === "confirmed").slice(0, 4)} /> : <EmptyState icon={CalendarDays} title="No confirmed shifts yet" description="Apply to an open shift to get started. Organizers will update your application status here." actions={<Button onClick={() => setTab("browse")} size="sm" type="button">Browse open shifts</Button>} />}
          </Card>
          <Card><div className="flex items-start gap-3"><Clock3 aria-hidden="true" className="mt-1 text-forest-secondary" /><div><h2 className="font-display text-xl text-forest">Your community contribution</h2><p className="mt-2 text-sm leading-6 text-ink/65">We show scheduled hours from confirmed shifts. Completed volunteer hours are not reported until an organizer records attendance.</p><p className="mt-3 font-semibold text-forest">{confirmed.length} confirmed shift{confirmed.length === 1 ? "" : "s"} · {scheduledHours.toFixed(1)} scheduled hours</p></div></div></Card>
        </div>
      ) : null}
      {!loading && tab === "shifts" ? <Card><h2 className="font-display text-2xl text-forest">Your applications</h2>{applications.length ? <ApplicationList applications={applications} /> : <EmptyState icon={UsersRound} title="No shift applications yet" description="Browse available shifts and apply to help a local campaign." actions={<Button onClick={() => setTab("browse")} size="sm" type="button">Browse shifts</Button>} />}</Card> : null}
      {!loading && tab === "browse" ? <Card><h2 className="font-display text-2xl text-forest">Open volunteer shifts</h2>{opportunities.length ? <ul className="mt-4 grid gap-4 xl:grid-cols-2">{opportunities.map((opportunity) => (
        <li className="rounded-2xl border border-forest/10 p-5" key={opportunity.id}>
          <p className="text-xs font-bold uppercase tracking-wide text-forest-secondary">{opportunity.city} · {opportunity.remaining} places open</p><h3 className="mt-2 font-display text-xl text-forest">{opportunity.title}</h3><p className="mt-1 text-sm font-semibold text-ink/75">{opportunity.campaignTitle}</p><p className="mt-2 text-sm text-ink/65">{opportunity.starts_at ? formatShiftWindow(opportunity.starts_at, opportunity.ends_at) : "Time to be confirmed"}</p><p className="mt-3 text-sm leading-6 text-ink/65">{opportunity.description}</p>
          <div className="mt-4 flex items-center justify-between gap-3"><Link className="text-sm font-semibold text-forest underline underline-offset-2" to={`/campaigns/${opportunity.campaign_id}`}>Campaign details</Link><Button disabled={busyId === opportunity.id || appliedIds.has(opportunity.id)} onClick={() => void apply(opportunity)} size="sm" type="button" variant={appliedIds.has(opportunity.id) ? "secondary" : "primary"}>{appliedIds.has(opportunity.id) ? "Applied" : busyId === opportunity.id ? "Applying..." : "Apply for shift"}</Button></div>
        </li>
      ))}</ul> : <EmptyState icon={Compass} title="No open shifts right now" description="Published campaigns with available volunteer places will appear here." actions={<Link className="font-semibold text-forest underline underline-offset-2" to="/initiatives">Explore campaigns</Link>} />}</Card> : null}
    </DashboardFrame>
  );
}

function ApplicationList({ applications }: { applications: MyVolunteerApplication[] }) {
  return <ul className="mt-4 divide-y divide-forest/10">{applications.map((application) => (
    <li className="flex flex-wrap items-start justify-between gap-3 py-4" key={application.id}>
      <div><p className="font-semibold text-forest">{application.opportunityTitle}</p><p className="mt-1 text-sm text-ink/65">{application.campaignTitle}</p><p className="mt-1 text-sm text-ink/60">{formatShiftWindow(application.startsAt, application.endsAt)}</p></div>
      <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold capitalize text-forest">{application.status.replace(/_/g, " ")}</span>
    </li>
  ))}</ul>;
}
