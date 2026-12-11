import { ArrowUpRight } from "lucide-react";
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
      className="group relative flex h-full items-center gap-4 overflow-hidden rounded-2xl border border-forest/8 bg-white p-5 shadow-lift transition duration-300 hover:-translate-y-1 hover:border-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary"
      to={href}
    >
      <span className="flex size-13 shrink-0 items-center justify-center rounded-2xl bg-cream text-forest transition-all duration-300 group-hover:rotate-[-6deg] group-hover:bg-forest group-hover:text-gold">
        <Icon aria-hidden="true" size={23} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl text-forest">{title}</span>
        <span className="mt-0.5 block text-sm leading-5 text-ink/60">{description}</span>
      </span>
      <ArrowUpRight aria-hidden="true" className="shrink-0 text-ink/25 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-gold" size={20} />
    </Link>
  );
}
