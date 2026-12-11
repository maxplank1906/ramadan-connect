import { ArrowRight, Building2, CheckCircle2 } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

const benefits = ["Publish drives after a quick review", "Manage volunteers and shifts", "Track pledges and meal progress"];

export function OrganizerCTA() {
  return (
    <section className="bg-white px-5 pb-24 sm:px-8" id="organize">
      <Reveal className="relative mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-[2.5rem] bg-gold-soft px-10 py-14 lg:grid-cols-[1.2fr_1fr] lg:px-14">
        <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-30 [mask-image:linear-gradient(to_left,black,transparent_70%)]" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-ember">
            <Building2 aria-hidden="true" size={15} /> For organizers and community groups
          </p>
          <h2 className="mt-4 font-display text-4xl leading-tight text-forest lg:text-5xl">Bring your community drive together.</h2>
          <ul className="mt-6 grid gap-2.5">
            {benefits.map((benefit) => (
              <li className="flex items-center gap-2.5 text-ink/75" key={benefit}><CheckCircle2 aria-hidden="true" className="text-forest-secondary" size={18} />{benefit}</li>
            ))}
          </ul>
        </div>
        <div className="relative flex flex-col items-start gap-4 lg:items-end">
          <Link className={buttonClassNames("primary", "lg")} to="/campaigns/new">
            Start a campaign <ArrowRight aria-hidden="true" size={18} />
          </Link>
          <Link className="text-sm font-semibold text-forest underline-offset-4 hover:underline" to="/sign-up?role=organizer">New here? Create an organizer account</Link>
        </div>
      </Reveal>
    </section>
  );
}
