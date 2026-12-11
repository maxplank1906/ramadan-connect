import { Gift, Sunrise, Utensils, UsersRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { QuickActionCard } from "./QuickActionCard";
import { Reveal } from "../../../components/ui/Reveal";

const quickActions: { title: string; description: string; href: string; icon: LucideIcon }[] = [
  { title: "Find Iftar", description: "Evening meal drives near you", href: "/initiatives?category=iftar", icon: Utensils },
  { title: "Find Sehri", description: "Pre-dawn meal initiatives", href: "/initiatives?category=sehri", icon: Sunrise },
  { title: "Donate", description: "Pledge meals, rations or funds", href: "/initiatives?intent=donate", icon: Gift },
  { title: "Volunteer", description: "Give your time to a local drive", href: "/sign-up?role=volunteer", icon: UsersRound },
];

export function QuickActionsSection() {
  return (
    <section aria-label="Quick actions" className="relative z-20 mx-auto -mt-14 max-w-7xl px-5 pb-6 sm:px-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action, index) => (
          <Reveal delay={index * 70} key={action.title}>
            <QuickActionCard {...action} />
          </Reveal>
        ))}
      </div>
    </section>
  );
}
