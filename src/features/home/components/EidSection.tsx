import { ArrowRight, Gift, Heart } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

export function EidSection() {
  return (
    <section className="overflow-hidden bg-forest text-cream" id="eid-for-everyone">
      <div className="mx-auto grid max-w-7xl items-center gap-9 px-5 py-14 sm:px-8 sm:py-18 lg:grid-cols-[1fr_0.95fr] lg:gap-16 lg:py-20">
        <Reveal>
          <div className="relative overflow-hidden rounded-lg">
            <img
              alt="Colourful garments displayed for families choosing Eid clothing"
              className="aspect-[4/3] w-full object-cover"
              height="900"
              loading="lazy"
              src="https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1400&q=85"
              width="1200"
            />
            <span className="absolute left-4 top-4 rounded-full bg-cream px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-forest">
              Eid for everyone · demo
            </span>
          </div>
        </Reveal>
        <Reveal delay={90}>
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-gold">
              <Gift aria-hidden="true" size={16} /> Eid for everyone
            </p>
            <h2 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">
              Let every family choose a little joy.
            </h2>
            <p className="mt-4 text-base leading-7 text-cream/75">
              Eid campaigns can bring clothing, gifts, and thoughtful essentials within reach while giving families room to choose what feels right for them.
            </p>
            <p className="mt-3 text-sm leading-6 text-cream/60">
              This section describes a possible community initiative. No live campaign or distribution is currently connected.
            </p>
            <Link className={`${buttonClassNames("secondary", "md")} mt-6 border-cream/20 bg-cream text-forest hover:bg-white`} to="/initiatives?category=eid-support">
              Explore Eid drives <ArrowRight aria-hidden="true" size={17} />
            </Link>
            <div className="mt-8 flex items-center gap-2 text-xs text-cream/55">
              <Heart aria-hidden="true" className="text-gold" size={15} />
              A community effort, built with dignity and care.
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
