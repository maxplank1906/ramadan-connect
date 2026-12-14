import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { ChevronDown, HandHeart, LayoutDashboard, Menu, MoonStar, ShieldCheck, Building2, UserRound, UsersRound, X } from "lucide-react";
import { buttonClassNames } from "../ui/buttonStyles";
import { useAuth } from "../../features/auth/AuthProvider";
import { SignOutButton } from "../../features/auth/components/SignOutButton";

const navigationItems = [
  { to: "/", label: "Home", end: true },
  { to: "/initiatives", label: "Explore Drives", end: false },
  { to: "/food-rescue", label: "Food Rescue", end: false },
  { to: "/how-it-works", label: "How It Works", end: false },
  { to: "/about", label: "About", end: false },
];

function useScrolled(offset = 8) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > offset);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [offset]);
  return scrolled;
}

function initialsFor(name: string | undefined, email: string | undefined) {
  const source = name?.trim() || email || "?";
  const parts = source.split(/[\s@.]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

function AccountMenu() {
  const { profile, roles, user } = useAuth();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onClick); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const links = [
    ...(!roles.includes("admin") && !roles.includes("organizer") ? [{ to: "/dashboard", label: "My dashboard", icon: LayoutDashboard }] : []),
    ...(roles.includes("donor") ? [{ to: "/donor", label: "Giving dashboard", icon: HandHeart }] : []),
    ...(roles.includes("volunteer") ? [{ to: "/volunteer", label: "Volunteer dashboard", icon: UsersRound }] : []),
    ...(roles.includes("organizer") ? [{ to: "/organizer", label: "Organizer workspace", icon: Building2 }] : []),
    ...(roles.includes("admin") ? [{ to: "/admin", label: "Admin console", icon: ShieldCheck }] : []),
    { to: "/my-giving", label: "My giving & receipts", icon: HandHeart },
    { to: "/profile-setup", label: "Profile & preferences", icon: UserRound },
  ];
  const name = profile?.full_name || user?.email || "Account";

  return (
    <div className="relative" ref={menuRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 rounded-full border border-forest/12 bg-white py-1 pl-1 pr-3 text-sm font-semibold text-forest shadow-soft transition hover:border-forest/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary"
        onClick={() => setOpen((value) => !value)}
        type="button"
      >
        <span className="flex size-8 items-center justify-center rounded-full bg-forest text-xs font-bold text-gold">{initialsFor(profile?.full_name, user?.email)}</span>
        <span className="max-w-28 truncate">{name.split(" ")[0]}</span>
        <ChevronDown aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} size={15} />
      </button>
      {open ? (
        <div className="animate-menu absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-lift" role="menu">
          <div className="border-b border-forest/8 bg-cream/70 px-4 py-3">
            <p className="truncate text-sm font-semibold text-forest">{name}</p>
            {user?.email ? <p className="truncate text-xs text-ink/55">{user.email}</p> : null}
          </div>
          <div className="grid p-1.5">
            {links.map(({ icon: Icon, label, to }) => (
              <Link className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink/80 transition hover:bg-cream hover:text-forest" key={to} role="menuitem" to={to}>
                <Icon aria-hidden="true" className="text-forest-secondary" size={17} /> {label}
              </Link>
            ))}
            <SignOutButton className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-800 transition hover:bg-red-50 disabled:opacity-60" role="menuitem" />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function MainNavigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isLoading, user } = useAuth();
  const scrolled = useScrolled();
  const location = useLocation();

  useEffect(() => setIsMenuOpen(false), [location.pathname]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-full px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary ${
      isActive ? "bg-forest/7 text-forest" : "text-ink/65 hover:text-forest"
    }`;

  return (
    <header className={`sticky top-0 z-[500] border-b transition-all duration-300 ${scrolled ? "border-forest/10 bg-cream/85 shadow-[0_6px_24px_rgb(15_59_48/6%)] backdrop-blur-xl" : "border-transparent bg-cream"}`}>
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link className="group flex min-w-0 items-center gap-3 rounded-xl text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/">
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest text-gold shadow-[0_6px_16px_rgb(15_59_48/25%)] transition-transform duration-300 group-hover:rotate-[8deg]">
            <MoonStar aria-hidden="true" size={20} strokeWidth={1.9} />
          </span>
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-xl font-medium">Ramadan Connect</span>
            <span className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-ink/45">Give · Serve · Connect</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {navigationItems.map((item) => (
            <NavLink className={linkClass} end={item.end} key={item.to} to={item.to}>{item.label}</NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link className={buttonClassNames("gold", "sm")} to="/initiatives?intent=donate">
            <HandHeart aria-hidden="true" size={16} /> Donate
          </Link>
          {isLoading ? (
            <span aria-label="Checking account" className="skeleton h-10 w-28 rounded-full" role="status" />
          ) : user ? (
            <>
              <AccountMenu />
              <SignOutButton className="flex size-10 items-center justify-center rounded-full border border-forest/12 bg-white text-ink/60 shadow-soft transition hover:border-red-200 hover:bg-red-50 hover:text-red-800 disabled:opacity-60" iconOnly />
            </>
          ) : (
            <>
              <Link className={buttonClassNames("subtle", "sm")} to="/sign-in">Log in</Link>
              <Link className={buttonClassNames("primary", "sm")} to="/sign-up">Join the movement</Link>
            </>
          )}
        </div>

        <button
          aria-controls="mobile-navigation"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="rounded-full p-2.5 text-forest hover:bg-forest/6 lg:hidden"
          onClick={() => setIsMenuOpen((open) => !open)}
          type="button"
        >
          {isMenuOpen ? <X aria-hidden="true" size={21} /> : <Menu aria-hidden="true" size={21} />}
        </button>
      </div>

      {isMenuOpen ? (
        <nav aria-label="Mobile navigation" className="animate-menu grid gap-1 border-t border-forest/10 bg-cream px-5 py-4 lg:hidden" id="mobile-navigation">
          {navigationItems.map((item) => (
            <NavLink className={({ isActive }) => `rounded-xl px-3 py-2.5 text-sm font-semibold ${isActive ? "bg-white text-forest" : "text-ink/75"}`} end={item.end} key={item.to} to={item.to}>{item.label}</NavLink>
          ))}
          <div className="mt-3 flex flex-wrap gap-2">
            <Link className={buttonClassNames("gold", "sm")} to="/initiatives?intent=donate">Donate</Link>
            {user ? (
              <>
                <Link className={buttonClassNames("secondary", "sm")} to="/dashboard">My account</Link>
                <Link className={buttonClassNames("secondary", "sm")} to="/my-giving">My giving</Link>
                <SignOutButton className={buttonClassNames("subtle", "sm")} />
              </>
            ) : (
              <>
                <Link className={buttonClassNames("secondary", "sm")} to="/sign-in">Log in</Link>
                <Link className={buttonClassNames("primary", "sm")} to="/sign-up">Join</Link>
              </>
            )}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
