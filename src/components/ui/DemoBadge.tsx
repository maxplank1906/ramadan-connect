interface DemoBadgeProps {
  className?: string;
}

export function DemoBadge({ className = "" }: DemoBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-cream px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-forest ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
      Demo
    </span>
  );
}
