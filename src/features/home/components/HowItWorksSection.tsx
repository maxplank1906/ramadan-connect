import { Compass, HandHeart, Sparkles } from "lucide-react";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { Reveal } from "../../../components/ui/Reveal";

const steps = [
  { number: "01", title: "Discover", description: "Browse verified Iftar, Sehri, ration and Eid drives by city, date and need.", icon: Compass },
  { number: "02", title: "Contribute", description: "Pledge funds or meals, or book a volunteer shift in a few guided steps.", icon: HandHeart },
  { number: "03", title: "See the impact", description: "Follow organizer updates and meal-distribution progress as the drive unfolds.", icon: Sparkles },
];

export function HowItWorksSection() {
  return (
    <section className="relative overflow-hidden bg-white py-24" id="how-it-works">
      <div aria-hidden="true" className="pattern-geo absolute inset-y-0 right-0 w-1/3 opacity-[0.12] [mask-image:linear-gradient(to_left,black,transparent)]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            align="center"
            description="A simple path from discovering a local need to joining the people working on it."
            eyebrow="How it works"
            title="Small steps. Shared purpose."
          />
        </Reveal>
        <div className="relative mt-16 grid gap-6 md:grid-cols-3">
          <div aria-hidden="true" className="absolute left-[16%] right-[16%] top-10 hidden h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent md:block" />
          {steps.map(({ description, icon: Icon, number, title }, index) => (
            <Reveal delay={index * 120} key={number}>
              <article className="group relative h-full rounded-3xl border border-forest/8 bg-cream/60 p-8 text-center transition duration-300 hover:-translate-y-1 hover:bg-white hover:shadow-lift">
                <span className="relative mx-auto flex size-20 items-center justify-center rounded-full border border-gold/50 bg-white text-forest shadow-soft transition-transform duration-500 group-hover:rotate-[360deg]">
                  <Icon aria-hidden="true" size={28} strokeWidth={1.6} />
                  <span className="absolute -right-1 -top-1 flex size-7 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-gold">{number}</span>
                </span>
                <h3 className="mt-7 font-display text-2xl text-forest">{title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-6 text-ink/65">{description}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
