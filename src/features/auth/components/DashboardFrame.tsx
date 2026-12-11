import type { LucideIcon } from "lucide-react";
import { Building2, Compass, HandHeart, LayoutDashboard, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import type { ReactNode } from "react";
import { NavLink } from "react-router";
import { Breadcrumbs } from "../../../components/ui/Breadcrumbs";
import { useAuth } from "../AuthProvider";
import { SignOutButton } from "./SignOutButton";

export interface DashboardSection<T extends string = string> {
  id: T;
  label: string;
  icon: LucideIcon;
}

interface DashboardFrameProps<T extends string> {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
  actions?: ReactNode;
  sections?: DashboardSection<T>[];
  activeSection?: T;
  onSectionChange?: (section: T) => void;
}

function initialsFor(name: string | undefined, email: string | undefined) {
  const source = name?.trim() || email || "?";
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function DashboardFrame<T extends string>({
  actions,
  activeSection,
  children,
  description,
  eyebrow,
  onSectionChange,
  sections,
  title,
}: DashboardFrameProps<T>) {
  const { profile, roles, user } = useAuth();

  const workspaces = [
    ...(roles.includes("donor") ? [{ to: "/donor", label: "Giving dashboard", icon: HandHeart }] : []),
    ...(roles.includes("volunteer") ? [{ to: "/volunteer", label: "Volunteer dashboard", icon: UsersRound }] : []),
    ...(!roles.length ? [{ to: "/dashboard", label: "My dashboard", icon: LayoutDashboard }] : []),
    ...(roles.includes("organizer") ? [{ to: "/organizer", label: "Organizer", icon: Building2 }] : []),
    ...(roles.includes("admin") ? [{ to: "/admin", label: "Admin console", icon: ShieldCheck }] : []),
  ];

  const workspaceLink = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? "bg-white/12 text-white" : "text-cream/65 hover:bg-white/6 hover:text-white"}`;

  return (
    <div className="mx-auto grid max-w-[1440px] gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="lantern-glow relative overflow-hidden rounded-3xl p-4 text-cream shadow-lift">
          <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.1]" />
          <div className="relative">
            <div className="flex items-center gap-3 rounded-2xl bg-white/8 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-sm font-bold text-night">
                {initialsFor(profile?.full_name, user?.email)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">{profile?.full_name || "Your account"}</p>
                <p className="truncate text-xs text-cream/55">{user?.email}</p>
              </div>
            </div>

            <p className="mt-5 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-gold/90">Workspace</p>
            <nav aria-label="Dashboard workspaces" className="mt-2 grid gap-1">
              {workspaces.map(({ icon: Icon, label, to }) => (
                <NavLink className={workspaceLink} key={to} to={to}>
                  <Icon aria-hidden="true" size={17} /> {label}
                </NavLink>
              ))}
            </nav>

            {sections?.length ? (
              <>
                <p className="mt-5 px-3 text-[11px] font-bold uppercase tracking-[0.18em] text-gold/90">Sections</p>
                <nav aria-label={`${title} sections`} className="mt-2 grid gap-1">
                  {sections.map(({ icon: Icon, id, label }) => {
                    const active = id === activeSection;
                    return (
                      <button
                        aria-current={active ? "page" : undefined}
                        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${active ? "bg-gold text-night shadow-glow" : "text-cream/70 hover:bg-white/6 hover:text-white"}`}
                        key={id}
                        onClick={() => onSectionChange?.(id)}
                        type="button"
                      >
                        <Icon aria-hidden="true" size={17} /> {label}
                      </button>
                    );
                  })}
                </nav>
              </>
            ) : null}

            <div className="mt-5 grid gap-1 border-t border-white/10 pt-4">
              <NavLink className={workspaceLink} to="/initiatives"><Compass aria-hidden="true" size={17} /> Explore drives</NavLink>
              <NavLink className={workspaceLink} to="/profile-setup"><UserRound aria-hidden="true" size={17} /> Profile settings</NavLink>
              <SignOutButton className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-200 transition hover:bg-red-500/15 hover:text-white disabled:opacity-60" />
            </div>
          </div>
        </div>
      </aside>

      <section className="min-w-0">
        <header className="flex flex-wrap items-end justify-between gap-5 border-b border-forest/10 pb-6">
          <div className="max-w-3xl">
            <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: title }]} />
            <p className="mt-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-forest-secondary">
              <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" />
              {eyebrow}
            </p>
            <h1 className="mt-2 font-display text-4xl leading-tight text-forest">{title}</h1>
            <p className="mt-2 text-base leading-7 text-ink/65">{description}</p>
          </div>
          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </header>
        <div className="page-enter mt-7" key={activeSection ?? "content"}>{children}</div>
      </section>
    </div>
  );
}
