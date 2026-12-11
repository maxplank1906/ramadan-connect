import { ArrowRight, Building2, HandHeart, UsersRound } from "lucide-react";
import { Link } from "react-router";
import { HowItWorksSection } from "../features/home/components/HowItWorksSection";
import { PageHero } from "../components/ui/PageHero";
import { Reveal } from "../components/ui/Reveal";
import { buttonClassNames } from "../components/ui/buttonStyles";

const roles = [
  { icon: HandHeart, title: "For donors", text: "Browse drives, choose an amount or in-kind contribution, and get a pledge reference you can track.", to: "/sign-up?role=donor", cta: "Join as donor" },
  { icon: UsersRound, title: "For volunteers", text: "Pick a shift that fits your day — cooking, packing, serving or delivery — and get confirmation from the organizer.", to: "/sign-up?role=volunteer", cta: "Join as volunteer" },
  { icon: Building2, title: "For organizers", text: "Set up your organization, publish drives after review, and manage pledges, volunteers and updates in one place.", to: "/sign-up?role=organizer", cta: "Start organizing" },
];

export function HowItWorksPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "How it works" }]}
        description="Discover a drive, choose how you want to take part, and follow along as it comes together."
        eyebrow="A clear path to community action"
        title="How Ramadan Connect works"
      />
      <HowItWorksSection />
      <section className="mx-auto max-w-7xl px-5 pb-24 pt-16 sm:px-8">
        <div className="grid gap-6 md:grid-cols-3">
          {roles.map(({ cta, icon: Icon, text, title, to }, index) => (
            <Reveal delay={index * 100} key={title}>
              <article className="flex h-full flex-col rounded-3xl border border-forest/8 bg-white p-8 shadow-soft">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-forest text-gold"><Icon aria-hidden="true" size={22} /></span>
                <h2 className="mt-6 font-display text-2xl text-forest">{title}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink/65">{text}</p>
                <Link className="group mt-6 inline-flex items-center gap-2 text-sm font-semibold text-forest" to={to}>
                  {cta} <ArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-1" size={16} />
                </Link>
              </article>
            </Reveal>
          ))}
        </div>
        <div className="mt-14 flex justify-center">
          <Link className={buttonClassNames("primary", "lg")} to="/initiatives">Explore drives <ArrowRight aria-hidden="true" size={18} /></Link>
        </div>
      </section>
    </>
  );
}
