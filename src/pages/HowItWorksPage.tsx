import { Link } from "react-router";
import { HowItWorksSection } from "../features/home/components/HowItWorksSection";
import { buttonClassNames } from "../components/ui/buttonStyles";

export function HowItWorksPage() {
  return (
    <>
      <section className="mx-auto max-w-7xl px-5 pb-2 pt-12 sm:px-8 sm:pt-16">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">A clear path to community action</p>
        <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-forest sm:text-5xl">How it works</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-ink/70">
          Discover a public drive, learn how to take part, and coordinate with its organizer. This preview does not process signups or contributions.
        </p>
      </section>
      <HowItWorksSection />
      <div className="mx-auto max-w-7xl px-5 pb-14 sm:px-8">
        <Link className={buttonClassNames("primary", "md")} to="/initiatives">Explore drives</Link>
      </div>
    </>
  );
}
