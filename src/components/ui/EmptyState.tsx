import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actions?: ReactNode;
}

export function EmptyState({ actions, description, icon: Icon, title }: EmptyStateProps) {
  return (
    <div className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-dashed border-forest/20 bg-white px-6 py-14 text-center">
      <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.12]" />
      <span className="relative flex size-14 items-center justify-center rounded-2xl bg-gold-soft text-forest">
        <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
      </span>
      <h2 className="relative mt-5 font-display text-2xl text-forest">{title}</h2>
      <p className="relative mt-2 max-w-md text-sm leading-6 text-ink/65">{description}</p>
      {actions ? <div className="relative mt-6 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </div>
  );
}
