import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";

interface QuickActionCardProps {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

export function QuickActionCard({ description, href, icon: Icon, title }: QuickActionCardProps) {
  return (
    <Link
      className="group flex min-h-28 items-center gap-4 rounded-lg border border-forest/10 bg-white p-4 shadow-[0_5px_18px_rgba(18,61,50,0.04)] transition duration-200 hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary sm:p-5"
      to={href}
    >
      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-cream text-forest transition-colors group-hover:bg-forest group-hover:text-white">
        <Icon aria-hidden="true" size={22} strokeWidth={1.8} />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-lg text-forest">{title}</span>
        <span className="mt-1 block text-sm leading-5 text-ink/65">{description}</span>
      </span>
    </Link>
  );
}
