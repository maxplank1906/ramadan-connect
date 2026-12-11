import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { CampaignCard } from "../../campaigns/CampaignCard";
import { usePublishedCampaigns } from "../../initiatives/hooks/usePublishedCampaigns";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Button } from "../../../components/ui/Button";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Reveal } from "../../../components/ui/Reveal";

export function FeaturedCampaignsSection() {
  const { retry, state } = usePublishedCampaigns();
  const featured = state.status === "ready"
    ? state.campaigns
        .filter((campaign) => campaign.status === "Open" || campaign.status === "Filling fast")
        .sort((a, b) => (b.amountTarget ? b.amountRaised / b.amountTarget : 0) - (a.amountTarget ? a.amountRaised / a.amountTarget : 0))
        .slice(0, 3)
    : [];

  return (
    <section className="py-24" id="featured-drives">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            description="Live drives closest to their goal — from neighbourhood iftar tables to Eid clothing. Every one accepts donations and volunteers today."
            eyebrow="Featured drives"
            title="A community comes together in many ways."
          />
          <Link className={buttonClassNames("secondary", "md")} to="/initiatives">
            View all drives <ArrowRight aria-hidden="true" size={17} />
          </Link>
        </Reveal>

        {state.status === "loading" ? (
          <div aria-label="Loading featured drives" className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3" role="status">
            {[0, 1, 2].map((item) => <div className="skeleton h-[28rem] rounded-3xl" key={item} />)}
          </div>
        ) : null}
        {state.status === "error" ? (
          <div className="mt-12 grid max-w-xl gap-4">
            <ErrorMessage message={state.message} title="Featured drives could not be loaded" />
            <Button className="w-fit" onClick={retry} type="button" variant="secondary">Try again</Button>
          </div>
        ) : null}
        {state.status === "ready" && featured.length === 0 ? (
          <p className="mt-12 rounded-2xl bg-white px-6 py-5 text-sm text-ink/65">No drives are open right now. Check back soon.</p>
        ) : null}
        {featured.length ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {featured.map((campaign, index) => (
              <Reveal delay={index * 90} key={campaign.id}>
                <CampaignCard campaign={campaign} />
              </Reveal>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
