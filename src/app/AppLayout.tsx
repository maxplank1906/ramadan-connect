import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { Footer } from "../components/layout/Footer";
import { MainNavigation } from "../components/layout/MainNavigation";

export function AppLayout() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [location.pathname, location.hash]);

  return (
    <div className="flex min-h-screen flex-col">
      <a
        className="sr-only z-[600] rounded-full bg-white px-4 py-3 text-forest focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary"
        href="#main-content"
      >
        Skip to content
      </a>
      <MainNavigation />
      <main className="flex-1" id="main-content" tabIndex={-1}>
        <div className="page-enter" key={location.pathname}>
          <Outlet />
        </div>
      </main>
      <Footer />
    </div>
  );
}
