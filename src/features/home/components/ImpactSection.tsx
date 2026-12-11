import { BarChart3 } from "lucide-react";
import { DemoBadge } from "../../../components/ui/DemoBadge";
import { Reveal } from "../../../components/ui/Reveal";
import { demoImpact } from "../../campaigns/demoCampaigns";

export function ImpactSection() {
  return (
    <section className="bg-cream py-14 sm:py-16" aria-labelledby="impact-heading">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 border-b border-forest/15 pb-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">
                <BarChart3 aria-hidden="true" size={16} /> Community impact
              </p>
              <h2 className="mt-3 font-display text-3xl leading-tight text-forest sm:text-4xl" id="impact-heading">
                A glimpse of what we can build.
              </h2>
            </div>
            <DemoBadge className="w-fit" />
          </div>
        </Reveal>
        <p className="mt-4 max-w-3xl text-sm leading-6 text-ink/65">
          Illustrative planning examples only. These numbers are fictional, are not live platform activity, and do not represent verified donations or impact.
        </p>
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {demoImpact.map((metric, index) => (
            <Reveal delay={index * 80} key={metric.label}>
              <div className="h-full border-l-2 border-gold pl-5 py-2">
                <p className="font-display text-4xl text-forest sm:text-5xl">{metric.value}</p>
                <p className="mt-2 text-sm leading-5 text-ink/70">{metric.label} <span className="font-semibold text-forest-secondary">(demo)</span></p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
