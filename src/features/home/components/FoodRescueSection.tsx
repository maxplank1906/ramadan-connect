import { ArrowRight, Clock3, Leaf, Recycle, Truck } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

const points = [
  { icon: Clock3, title: "Timely pickups", text: "Restaurants post surplus with a pickup window." },
  { icon: Truck, title: "Volunteer runners", text: "Nearby volunteers collect and hand over." },
  { icon: Leaf, title: "Less waste", text: "Good food reaches tables, not bins." },
];

export function FoodRescueSection() {
  return (
    <section className="bg-white py-24" id="food-rescue">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
        <Reveal>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-forest-secondary">
            <Recycle aria-hidden="true" size={15} /> Food rescue
          </p>
          <h2 className="mt-4 max-w-lg font-display text-4xl leading-tight text-forest lg:text-[2.75rem]">Good food deserves a place at the table.</h2>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink/65">
            Restaurants, caterers and community kitchens can share surplus food for timely pickup — helping it reach neighbours instead of going to waste.
          </p>
          <ul className="mt-8 grid gap-4">
            {points.map(({ icon: Icon, text, title }) => (
              <li className="flex items-start gap-4" key={title}>
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-cream text-forest-secondary"><Icon aria-hidden="true" size={19} /></span>
                <span>
                  <span className="block font-semibold text-forest">{title}</span>
                  <span className="text-sm text-ink/60">{text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link className={`${buttonClassNames("primary", "md")} mt-9`} to="/initiatives?category=food-rescue">
            See food rescue drives <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </Reveal>
        <Reveal delay={120}>
          <div className="relative">
            <div className="overflow-hidden rounded-[2rem] shadow-lift">
              <img
                alt="Volunteers sorting and packing donated food boxes"
                className="aspect-[5/4] w-full object-cover"
                height="960"
                loading="lazy"
                src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1400&q=80"
                width="1200"
              />
            </div>
            <div className="absolute -bottom-8 -left-8 hidden w-64 overflow-hidden rounded-2xl border-4 border-white shadow-lift lg:block">
              <img alt="A large pot of freshly cooked rice" className="aspect-[4/3] w-full object-cover" height="300" loading="lazy" src="https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?auto=format&fit=crop&w=600&q=80" width="400" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
