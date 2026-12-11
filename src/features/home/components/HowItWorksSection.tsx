import { ArrowDownRight, Compass, HandHeart, Sparkles } from "lucide-react";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { Reveal } from "../../../components/ui/Reveal";

const steps = [
  {
    number: "01",
    title: "Discover",
    description: "Find published community drives and opportunities in your area.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Contribute",
    description: "Offer food, goods, or time through the organizer's coordination flow.",
    icon: HandHeart,
  },
  {
    number: "03",
    title: "Make an impact",
    description: "Stay connected to the effort without confusing a pledge with a fulfilled donation.",
    icon: Sparkles,
  },
];

export function HowItWorksSection() {
  return (
    <section className="bg-cream py-16 sm:py-20" id="how-it-works">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <SectionHeading
            description="A simple path from discovering a local need to joining the people working on it."
            eyebrow="How it works"
            title="Small steps. Shared purpose."
          />
        </Reveal>
        <div className="relative mt-10 grid gap-4 md:grid-cols-3">
          <div aria-hidden="true" className="absolute left-[17%] right-[17%] top-8 hidden border-t border-dashed border-forest/25 md:block" />
          {steps.map(({ description, icon: Icon, number, title }, index) => (
            <Reveal delay={index * 90} key={number}>
              <article className="relative h-full rounded-lg border border-forest/10 bg-white p-6 sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex size-14 items-center justify-center rounded-full border border-gold/70 bg-cream text-forest">
                    <Icon aria-hidden="true" size={24} strokeWidth={1.7} />
                  </span>
                  <span className="font-display text-3xl text-forest/20">{number}</span>
                </div>
                <h3 className="mt-6 font-display text-2xl text-forest">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink/70">{description}</p>
                {index < steps.length - 1 ? (
                  <ArrowDownRight aria-hidden="true" className="absolute -bottom-4 right-5 z-10 rotate-[-45deg] text-gold md:hidden" size={23} />
                ) : null}
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
