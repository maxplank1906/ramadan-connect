import { Link, Navigate } from "react-router";
import { Card } from "../../../components/ui/Card";
import { DemoBadge } from "../../../components/ui/DemoBadge";
import { activityLabels } from "../authSchemas";
import { useAuth } from "../AuthProvider";
import { DashboardFrame } from "../components/DashboardFrame";
import { OrganizerApplicationWizard } from "../components/OrganizerApplicationWizard";

export function DashboardHomePage() {
  const { profile, roles, user } = useAuth();

  if (roles.includes("admin")) return <Navigate replace to="/admin" />;
  if (roles.includes("organizer")) return <Navigate replace to="/organizer" />;
  if (roles.includes("volunteer")) return <Navigate replace to="/volunteer" />;
  if (roles.includes("donor")) return <Navigate replace to="/donor" />;

  return (
    <DashboardFrame
      description="Your activity preferences and account profile are private to your account."
      eyebrow="Member dashboard"
      title={`Welcome${profile?.full_name ? `, ${profile.full_name.split(" ")[0]}` : ""}`}
    >
      {profile?.organizer_status === "pending" ? (
        <>
          <p className="mb-5 rounded-md border border-gold/50 bg-cream px-4 py-3 text-sm leading-6 text-ink/75" role="status">
            Organizer access is pending review. You can explore public drives while an administrator reviews the request.
          </p>
          <OrganizerApplicationWizard />
        </>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl text-forest">Your activity preferences</h2>
            <DemoBadge />
          </div>
          <p className="mt-2 text-sm leading-6 text-ink/65">Preferences do not grant organizer or administrator permissions.</p>
          {profile?.requested_activities.length ? (
            <ul className="mt-4 flex flex-wrap gap-2">
              {profile.requested_activities.map((activity) => (
                <li className="rounded-full border border-forest/15 bg-cream px-3 py-1.5 text-xs font-semibold text-forest" key={activity}>
                  {activityLabels[activity]}
                  {activity === "assistance_seeker" ? <span className="ml-1">(private)</span> : null}
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-ink/60">No activity preferences selected.</p>}
          <Link className="mt-5 inline-flex text-sm font-semibold text-forest underline underline-offset-2" to="/profile-setup">Update profile preferences</Link>
        </Card>

        <Card>
          <h2 className="font-display text-2xl text-forest">Account</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div><dt className="font-semibold text-ink/55">Email</dt><dd className="mt-1 break-all text-ink">{user?.email}</dd></div>
            <div><dt className="font-semibold text-ink/55">Preferred city</dt><dd className="mt-1 text-ink">{profile?.preferred_city ?? "Not set"}</dd></div>
            <div><dt className="font-semibold text-ink/55">Organizer status</dt><dd className="mt-1 text-ink">{profile?.organizer_status ?? "Not requested"}</dd></div>
          </dl>
        </Card>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className="inline-flex min-h-11 items-center rounded-md bg-forest px-4 text-sm font-semibold text-white hover:bg-forest-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary" to="/initiatives">Explore drives</Link>
        <Link className="inline-flex min-h-11 items-center rounded-md border border-forest/20 bg-white px-4 text-sm font-semibold text-forest hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary" to="/profile-setup">Edit profile</Link>
      </div>
    </DashboardFrame>
  );
}
