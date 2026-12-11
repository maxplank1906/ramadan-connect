import { HeartHandshake, ShieldCheck, Sprout } from "lucide-react";
import { Link } from "react-router";
import { Card } from "../components/ui/Card";
import { SectionHeading } from "../components/ui/SectionHeading";
import { buttonClassNames } from "../components/ui/buttonStyles";

const principles = [
  {
    icon: HeartHandshake,
    title: "Community-led",
    text: "Organizers, volunteers, restaurants, and contributors coordinate local efforts together.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy-minded",
    text: "Requests for assistance belong in a separate confidential flow, not on public campaign pages.",
  },
  {
    icon: Sprout,
    title: "Honest by design",
    text: "A contribution offer is not a completed donation, and an example is never presented as a verified result.",
  },
];

export function AboutPage() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <SectionHeading
        description="Ramadan Connect is being shaped as a shared place to discover and coordinate Ramadan and Eid community initiatives."
        eyebrow="About Ramadan Connect"
        title="Care works better when it connects."
      />
      <div className="mt-9 grid gap-4 md:grid-cols-3">
        {principles.map(({ icon: Icon, text, title }) => (
          <Card key={title}>
            <Icon aria-hidden="true" className="text-forest-secondary" size={24} strokeWidth={1.8} />
            <h2 className="mt-5 font-display text-xl text-forest">{title}</h2>
            <p className="mt-2 text-sm leading-6 text-ink/70">{text}</p>
          </Card>
        ))}
      </div>
      <p className="mt-8 max-w-3xl text-sm leading-6 text-ink/65">
        This prototype is not an emergency service, payment processor, identity-verification provider, or guarantee that a request will be fulfilled. Demo campaigns and figures are fictional.
      </p>
      <Link className={`${buttonClassNames("primary", "md")} mt-6`} to="/initiatives">Explore drives</Link>
    </section>
  );
}
