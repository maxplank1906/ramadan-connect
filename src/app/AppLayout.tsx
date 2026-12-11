import { Link, Outlet } from "react-router";
import { Footer } from "../components/layout/Footer";
import { MainNavigation } from "../components/layout/MainNavigation";

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Link
        className="sr-only z-50 rounded-md bg-white px-4 py-3 text-forest focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary"
        to="#main-content"
      >
        Skip to content
      </Link>
      <MainNavigation />
      <main className="flex-1" id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
