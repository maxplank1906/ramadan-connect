import { Gift, Sunrise, Utensils, UsersRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { QuickActionCard } from "./QuickActionCard";

const quickActions: { title: string; description: string; href: string; icon: LucideIcon }[] = [
  {
    title: "Find Iftar",
    description: "Explore evening meal drives",
    href: "/initiatives?category=iftar",
    icon: Utensils,
  },
  {
    title: "Find Sehri",
    description: "See pre-dawn meal initiatives",
    href: "/initiatives?category=sehri",
    icon: Sunrise,
  },
  {
    title: "Donate",
    description: "Offer food, groceries, or goods",
    href: "/join?role=donor",
    icon: Gift,
  },
  {
    title: "Volunteer",
    description: "Give your time to a local drive",
    href: "/join?role=volunteer",
    icon: UsersRound,
  },
];

export function QuickActionsSection() {
  return (
    <section aria-label="Quick actions" className="relative z-20 mx-auto -mt-2 max-w-7xl px-5 pb-10 sm:px-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((action) => (
          <QuickActionCard key={action.title} {...action} />
        ))}
      </div>
    </section>
  );
}
