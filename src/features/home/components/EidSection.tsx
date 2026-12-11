import { ArrowRight, Gift, Heart } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

export function EidSection() {
  return (
    <section className="py-24" id="eid-for-everyone">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <div className="lantern-glow relative grid items-center gap-12 overflow-hidden rounded-[2.5rem] p-10 text-cream shadow-lift lg:grid-cols-[1fr_1fr] lg:p-14">
          <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.1]" />
          <Reveal className="relative">
            <div className="relative overflow-hidden rounded-3xl">
              <img
                alt="Smiling children gathered together"
                className="aspect-[4/3] w-full object-cover transition duration-700 hover:scale-105"
                height="900"
                loading="lazy"
                src="https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=1400&q=80"
                width="1200"
              />
              <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-forest shadow">
                <Gift aria-hidden="true" size={13} /> Eid for everyone
              </span>
            </div>
          </Reveal>
          <Reveal className="relative" delay={120}>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-gold">
              <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" /> Eid support
            </p>
            <h2 className="mt-4 font-display text-4xl leading-tight text-white lg:text-5xl">Let every family choose a little joy.</h2>
            <p className="mt-5 max-w-lg text-base leading-7 text-cream/70">
              Eid drives bring new clothes, gifts and festive essentials within reach — while letting families choose what feels right for them, with dignity.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link className={buttonClassNames("gold", "md")} to="/initiatives?category=eid-support">
                Explore Eid drives <ArrowRight aria-hidden="true" size={17} />
              </Link>
              <Link className={buttonClassNames("light", "md")} to="/sign-up?role=donor">Become a donor</Link>
            </div>
            <p className="mt-8 flex items-center gap-2 text-xs text-cream/50">
              <Heart aria-hidden="true" className="text-gold" size={14} /> Built with dignity and care.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
