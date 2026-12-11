import { ArrowRight, Building2 } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

export function OrganizerCTA() {
  return (
    <section className="bg-white px-5 py-14 sm:px-8 sm:py-18" id="organize">
      <Reveal className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-7 rounded-lg bg-forest px-6 py-8 text-cream sm:flex-row sm:items-center sm:px-10 sm:py-10">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-gold">
            <Building2 aria-hidden="true" size={16} /> For organizers and community groups
          </p>
          <h2 className="mt-3 font-display text-3xl leading-tight sm:text-4xl">
            Bring your community drive together.
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-cream/75">
            Campaign publishing is a preview only. Organizer registration and submissions are not connected yet.
          </p>
        </div>
        <Link className={`${buttonClassNames("secondary", "md")} shrink-0 bg-cream text-forest hover:bg-white`} to="/campaigns/new">
          Start a campaign <ArrowRight aria-hidden="true" size={17} />
        </Link>
      </Reveal>
    </section>
  );
}
