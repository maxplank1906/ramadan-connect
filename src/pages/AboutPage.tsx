import { ArrowRight, HeartHandshake, ShieldCheck, Sprout } from "lucide-react";
import { Link } from "react-router";
import { PageHero } from "../components/ui/PageHero";
import { Reveal } from "../components/ui/Reveal";
import { buttonClassNames } from "../components/ui/buttonStyles";

const principles = [
  { icon: HeartHandshake, title: "Community-led", text: "Organizers, volunteers, restaurants and contributors coordinate local efforts together." },
  { icon: ShieldCheck, title: "Privacy-minded", text: "Requests for assistance stay in a separate confidential flow, never on public drive pages." },
  { icon: Sprout, title: "Honest by design", text: "A pledge is not a completed donation, and an example is never presented as a verified result." },
];

export function AboutPage() {
  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "About" }]}
        description="Ramadan Connect is a shared place to discover and coordinate Ramadan and Eid community drives — built so that giving feels simple, safe and personal."
        eyebrow="About Ramadan Connect"
        title="Care works better when it connects."
      />
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <Reveal>
            <div className="overflow-hidden rounded-[2rem] shadow-lift">
              <img alt="A grand mosque illuminated at night" className="aspect-[5/4] w-full object-cover" height="960" loading="lazy" src="https://images.unsplash.com/photo-1590092794015-bce5431c83f4?auto=format&fit=crop&w=1400&q=80" width="1200" />
            </div>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="font-display text-4xl leading-tight text-forest">Why we built it</h2>
            <p className="mt-5 text-base leading-7 text-ink/70">
              Every Ramadan, neighbourhoods across Pakistan organise Iftar tables, Sehri runs, ration drives and Eid gifts. Most of that coordination still happens over scattered group chats and phone calls.
            </p>
            <p className="mt-4 text-base leading-7 text-ink/70">
              Ramadan Connect brings those efforts into one trusted place: organizers publish drives after a review, donors pledge what they can, and volunteers sign up for the shifts that suit them.
            </p>
            <Link className={`${buttonClassNames("primary", "md")} mt-8`} to="/initiatives">
              Explore drives <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </Reveal>
        </div>

        <div className="mt-24 grid gap-6 md:grid-cols-3">
          {principles.map(({ icon: Icon, text, title }, index) => (
            <Reveal delay={index * 100} key={title}>
              <article className="h-full rounded-3xl border border-forest/8 bg-white p-8 shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-lift">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-gold-soft text-forest"><Icon aria-hidden="true" size={22} strokeWidth={1.8} /></span>
                <h3 className="mt-6 font-display text-2xl text-forest">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink/65">{text}</p>
              </article>
            </Reveal>
          ))}
        </div>
        <p className="mt-10 max-w-3xl text-xs leading-5 text-ink/50">
          Ramadan Connect is not an emergency service, payment processor or identity-verification provider, and cannot guarantee that a request will be fulfilled. Sample drives and figures shown on the site are labelled as demo content.
        </p>
      </section>
    </>
  );
}
