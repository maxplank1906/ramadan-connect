interface LoadingProps {
  label?: string;
}

export function Loading({ label = "Loading" }: LoadingProps) {
  return (
    <div
      aria-live="polite"
      className="inline-flex items-center gap-3 text-sm font-medium text-ink/75"
      role="status"
    >
      <span
        aria-hidden="true"
        className="size-5 animate-spin rounded-full border-2 border-forest/20 border-t-forest"
      />
      {label}
    </div>
  );
}
