import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { Menu, MoonStar, X } from "lucide-react";
import { Button } from "../ui/Button";
import { buttonClassNames } from "../ui/buttonStyles";
import { useAuth } from "../../features/auth/AuthProvider";

const navigationItems = [
  { to: "/", label: "Home" },
  { to: "/initiatives", label: "Explore Drives" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/about", label: "About" },
];

export function MainNavigation() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { isLoading, roles, signOut, user } = useAuth();
  const navigate = useNavigate();
  const dashboardPath = roles.includes("admin") ? "/admin" : roles.includes("organizer") ? "/organizer" : "/dashboard";
  const dashboardLabel = roles.includes("admin") ? "Admin dashboard" : roles.includes("organizer") ? "Organizer dashboard" : "My dashboard";

  function closeMenu() {
    setIsMenuOpen(false);
  }

  async function handleSignOut() {
    setLogoutError("");
    const error = await signOut();
    if (error) {
      setLogoutError(error);
      return;
    }
    closeMenu();
    navigate("/");
  }

  function accountActions(mobile = false) {
    if (isLoading) {
      return <span className="px-3 py-2 text-sm text-ink/60" role="status">Checking account...</span>;
    }
    if (user) {
      return (
        <>
          <Link className={buttonClassNames("secondary", mobile ? "md" : "sm")} onClick={closeMenu} to={dashboardPath}>{dashboardLabel}</Link>
          <Button className={mobile ? "w-full" : ""} onClick={() => void handleSignOut()} size={mobile ? "md" : "sm"} type="button" variant="subtle">Log out</Button>
        </>
      );
    }
    return (
      <>
        <Link className={buttonClassNames("secondary", mobile ? "md" : "sm")} onClick={closeMenu} to="/sign-in">Login</Link>
        <Link className={buttonClassNames("primary", mobile ? "md" : "sm")} onClick={closeMenu} to="/sign-up">Join the Movement</Link>
      </>
    );
  }

  return (
    <header className="border-b border-forest/10 bg-cream">
      <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <Link
          className="flex min-w-0 items-center gap-3 rounded-sm text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary"
          to="/"
          onClick={closeMenu}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-forest text-cream">
            <MoonStar aria-hidden="true" size={21} strokeWidth={1.8} />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-lg leading-tight sm:text-xl">
              Ramadan Connect
            </span>
            <span className="hidden text-xs text-ink/65 sm:block">
              Community coordination
            </span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="hidden items-center gap-5 lg:flex xl:gap-7">
          {navigationItems.map((item) => (
            <NavLink
              className={({ isActive }) =>
                `rounded-sm py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary ${
                  isActive ? "text-forest" : "text-ink/70 hover:text-forest"
                }`
              }
              key={item.to}
              to={item.to}
            >
              {item.label}
            </NavLink>
          ))}
          {accountActions()}
          {logoutError ? <p className="max-w-44 text-xs leading-4 text-red-800" role="alert">{logoutError}</p> : null}
        </nav>

        <Button
          aria-controls="mobile-navigation"
          aria-expanded={isMenuOpen}
          aria-label={isMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="lg:hidden"
          onClick={() => setIsMenuOpen((open) => !open)}
          size="sm"
          type="button"
          variant="subtle"
        >
          {isMenuOpen ? (
            <X aria-hidden="true" size={21} />
          ) : (
            <Menu aria-hidden="true" size={21} />
          )}
        </Button>
      </div>

      <nav
        aria-label="Mobile navigation"
        className={`${isMenuOpen ? "grid" : "hidden"} gap-1 border-t border-forest/10 px-5 py-3 lg:hidden`}
        id="mobile-navigation"
      >
        {navigationItems.map((item) => (
          <NavLink
            className={({ isActive }) =>
              `rounded-md px-3 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary ${
                isActive ? "bg-white text-forest" : "text-ink/75 hover:bg-white/70"
              }`
            }
            key={item.to}
            onClick={closeMenu}
            to={item.to}
          >
            {item.label}
          </NavLink>
        ))}
        <div className="mt-2 grid grid-cols-2 items-center gap-2">
          {accountActions(true)}
        </div>
        {logoutError ? <p className="mt-2 text-sm text-red-800" role="alert">{logoutError}</p> : null}
      </nav>
    </header>
  );
}
