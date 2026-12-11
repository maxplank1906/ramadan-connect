import { AnimatedNumber } from "../../../components/ui/AnimatedNumber";
import { DemoBadge } from "../../../components/ui/DemoBadge";
import { Reveal } from "../../../components/ui/Reveal";
import { demoImpact } from "../../campaigns/demoCampaigns";

export function ImpactSection() {
  return (
    <section aria-labelledby="impact-heading" className="py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-forest-secondary">
              <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" /> What a single drive can do
            </p>
            <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight text-forest lg:text-[2.75rem]" id="impact-heading">A glimpse of what we can build together.</h2>
          </div>
          <DemoBadge className="w-fit" />
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {demoImpact.map((metric, index) => (
            <Reveal delay={index * 100} key={metric.label}>
              <div className="relative h-full overflow-hidden rounded-3xl border border-forest/8 bg-white p-8 shadow-soft">
                <div aria-hidden="true" className="absolute -right-6 -top-6 size-28 rounded-full bg-gold-soft/60" />
                <p className="relative font-display text-6xl text-forest"><AnimatedNumber value={Number(metric.value)} /></p>
                <p className="relative mt-3 text-sm leading-6 text-ink/60">{metric.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-5 text-xs text-ink/45">Illustrative figures from sample drives. They are not live platform activity or verified impact.</p>
      </div>
    </section>
  );
}
