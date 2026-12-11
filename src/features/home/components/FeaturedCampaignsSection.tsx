import { Link } from "react-router";
import { CampaignCard } from "../../campaigns/CampaignCard";
import { demoCampaigns } from "../../campaigns/demoCampaigns";
import { DemoBadge } from "../../../components/ui/DemoBadge";
import { SectionHeading } from "../../../components/ui/SectionHeading";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { Reveal } from "../../../components/ui/Reveal";

export function FeaturedCampaignsSection() {
  return (
    <section className="bg-white py-16 sm:py-20" id="featured-drives">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <SectionHeading
            description="Explore fictional examples of the kinds of local efforts Ramadan Connect is designed to coordinate."
            eyebrow="Featured community campaigns · demo"
            title="A community comes together in many ways."
          />
          <Link className={`${buttonClassNames("secondary", "sm")} w-fit shrink-0`} to="/initiatives">
            Explore all drives
          </Link>
        </Reveal>

        <div className="mt-6 flex items-start gap-3 rounded-md border border-gold/50 bg-cream px-4 py-3.5 text-sm leading-6 text-ink/75">
          <DemoBadge className="mt-0.5 shrink-0" />
          <p>
            Every campaign, organizer, location, target, and progress figure below is fictional demo content. These are not live listings or verified achievements.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {demoCampaigns.map((campaign, index) => (
            <Reveal delay={index * 70} key={campaign.slug}>
              <CampaignCard campaign={campaign} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
