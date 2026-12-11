import { Link } from "react-router";
import { MoonStar } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-forest/15 bg-cream">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-9 sm:grid-cols-[1fr_auto] sm:items-end sm:px-8 sm:py-11">
        <div>
          <Link
            className="inline-flex w-fit items-center gap-2 text-sm font-semibold text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary"
            to="/"
          >
            <MoonStar aria-hidden="true" size={18} />
            Ramadan Connect
          </Link>
          <p className="mt-3 max-w-md text-sm leading-6 text-ink/65">
            A community coordination space for Ramadan and Eid initiatives.
          </p>
        </div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-5 gap-y-3 text-sm font-medium text-forest/80">
          <Link className="hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/initiatives">Explore drives</Link>
          <Link className="hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/how-it-works">How it works</Link>
          <Link className="hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/about">About</Link>
          <Link className="hover:text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/sign-in">Login</Link>
        </nav>
      </div>
      <div className="border-t border-forest/10">
        <p className="mx-auto max-w-7xl px-5 py-4 text-xs text-ink/55 sm:px-8">
          Ramadan Connect coordinates community efforts; it does not guarantee fulfillment or provide emergency response.
        </p>
      </div>
    </footer>
  );
}
