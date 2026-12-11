import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { CampaignCard } from "../../campaigns/CampaignCard";
import { demoCampaigns } from "../../campaigns/demoCampaigns";
import { DemoBadge } from "../../../components/ui/DemoBadge";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

export function FeaturedCampaignsSection() {
  const featured = demoCampaigns.filter((campaign) => campaign.isPublished && campaign.status !== "Completed").slice(0, 3);
  return (
    <section className="py-24" id="featured-drives">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            description="Sample drives that show what Ramadan Connect coordinates — from neighbourhood Iftar tables to Eid clothing. These are demo listings, not live campaigns."
            eyebrow="Featured drives"
            title="A community comes together in many ways."
          />
          <div className="flex items-center gap-4">
            <DemoBadge />
            <Link className={buttonClassNames("secondary", "md")} to="/initiatives">
              View all drives <ArrowRight aria-hidden="true" size={17} />
            </Link>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {featured.map((campaign, index) => (
            <Reveal delay={index * 90} key={campaign.slug}>
              <CampaignCard campaign={campaign} isDemo />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
