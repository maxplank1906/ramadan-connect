interface LoadingProps {
  label?: string;
}

export function Loading({ label = "Loading" }: LoadingProps) {
  return (
    <div
      aria-live="polite"
      className="inline-flex items-center gap-3 text-sm font-medium text-ink/70"
      role="status"
    >
      <span aria-hidden="true" className="relative inline-flex size-6">
        <span className="absolute inset-0 rounded-full border-2 border-forest/10" />
        <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-gold border-r-forest" />
      </span>
      {label}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-forest/8 bg-white">
      <div className="skeleton aspect-[4/3]" />
      <div className="grid gap-3 p-6">
        <div className="skeleton h-5 w-3/4 rounded-full" />
        <div className="skeleton h-3.5 w-1/2 rounded-full" />
        <div className="skeleton h-3.5 w-2/3 rounded-full" />
        <div className="skeleton mt-3 h-2 w-full rounded-full" />
      </div>
    </div>
  );
}
