import { ArrowRight, Leaf, Recycle } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

export function FoodRescueSection() {
  return (
    <section className="bg-white py-16 sm:py-20" id="food-rescue">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
        <Reveal>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">
            <Recycle aria-hidden="true" size={16} /> Food rescue
          </p>
          <h2 className="mt-4 max-w-lg font-display text-3xl leading-tight text-forest sm:text-4xl">
            Good food deserves a place at the table.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-ink/70">
            Restaurants and community organizers can coordinate surplus food for timely pickup, helping useful food reach neighbours instead of going to waste.
          </p>
          <p className="mt-3 text-sm leading-6 text-ink/60">
            Safe handling, pickup details, and fulfillment remain the responsibility of participating organizers. This preview does not coordinate live food rescue.
          </p>
          <Link className={`${buttonClassNames("primary", "md")} mt-6`} to="/initiatives?category=food-rescue">
            See food rescue examples <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <div className="mt-7 inline-flex items-center gap-2 rounded-full bg-cream px-3.5 py-2 text-xs font-semibold text-forest">
            <Leaf aria-hidden="true" className="text-forest-secondary" size={15} />
            Coordination, not a delivery service
          </div>
        </Reveal>
        <Reveal delay={100}>
          <div className="relative overflow-hidden rounded-lg bg-cream">
            <img
              alt="A bowl of fresh food prepared for sharing"
              className="aspect-[1.25/1] w-full object-cover"
              height="900"
              loading="lazy"
              src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1400&q=85"
              width="1200"
            />
            <span className="absolute bottom-4 left-4 rounded-md bg-white/95 px-4 py-3 text-sm font-medium text-forest shadow-lg">
              Surplus food · sample initiative
            </span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
