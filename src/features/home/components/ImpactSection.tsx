import { AnimatedNumber } from "../../../components/ui/AnimatedNumber";
import { Reveal } from "../../../components/ui/Reveal";
import { usePublishedCampaigns } from "../../initiatives/hooks/usePublishedCampaigns";

export function ImpactSection() {
  const { state } = usePublishedCampaigns();
  const campaigns = state.status === "ready" ? state.campaigns : [];
  const raised = campaigns.reduce((sum, campaign) => sum + campaign.amountRaised, 0);
  const gifts = campaigns.reduce((sum, campaign) => sum + campaign.donationCount, 0);
  const cities = new Set(campaigns.map((campaign) => campaign.location.split(",").at(-1)?.trim() ?? campaign.locationFilter)).size;
  const metrics = [
    { label: "Rupees raised for live drives, in thousands", value: Math.round(raised / 1000), prefix: "PKR ", suffix: "k" },
    { label: "Individual gifts recorded across all drives", value: gifts, prefix: "", suffix: "" },
    { label: `Live drives across ${cities} Pakistani ${cities === 1 ? "city" : "cities"}`, value: campaigns.length, prefix: "", suffix: "" },
  ];

  return (
    <section aria-labelledby="impact-heading" className="py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-forest-secondary">
            <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" /> Live on Ramadan Connect
          </p>
          <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight text-forest lg:text-[2.75rem]" id="impact-heading">What the community is building, right now.</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {metrics.map((metric, index) => (
            <Reveal delay={index * 100} key={metric.label}>
              <div className="relative h-full overflow-hidden rounded-3xl border border-forest/8 bg-white p-8 shadow-soft">
                <div aria-hidden="true" className="absolute -right-6 -top-6 size-28 rounded-full bg-gold-soft/60" />
                {state.status === "ready" ? (
                  <p className="relative font-display text-6xl text-forest">
                    {metric.prefix ? <span className="text-3xl">{metric.prefix}</span> : null}
                    <AnimatedNumber value={metric.value} />{metric.suffix}
                  </p>
                ) : (
                  <span aria-hidden="true" className="skeleton relative block h-14 w-32 rounded-xl" />
                )}
                <p className="relative mt-3 text-sm leading-6 text-ink/60">{metric.label}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-5 text-xs text-ink/45">Totals update as donations are recorded. Drives marked “Sample drive” are demonstration listings with fictional organizers.</p>
      </div>
    </section>
  );
}
