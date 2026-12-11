interface SampleBadgeProps {
  className?: string;
}

/** Marks seeded demonstration drives so they are never mistaken for a real appeal. */
export function SampleBadge({ className = "" }: SampleBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-gold/60 bg-cream/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-forest backdrop-blur ${className}`}
      title="Sample drive created to demonstrate Ramadan Connect. The organization and figures are fictional."
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
      Sample drive
    </span>
  );
}
