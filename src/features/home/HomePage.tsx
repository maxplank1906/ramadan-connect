import { EidSection } from "./components/EidSection";
import { FeaturedCampaignsSection } from "./components/FeaturedCampaignsSection";
import { FoodRescueSection } from "./components/FoodRescueSection";
import { HeroSection } from "./components/HeroSection";
import { HowItWorksSection } from "./components/HowItWorksSection";
import { ImpactSection } from "./components/ImpactSection";
import { OrganizerCTA } from "./components/OrganizerCTA";
import { QuickActionsSection } from "./components/QuickActionsSection";

export function HomePage() {
  return (
    <>
      <HeroSection />
      <QuickActionsSection />
      <FeaturedCampaignsSection />
      <HowItWorksSection />
      <EidSection />
      <FoodRescueSection />
      <ImpactSection />
      <OrganizerCTA />
    </>
  );
}
