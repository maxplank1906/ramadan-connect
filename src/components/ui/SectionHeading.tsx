interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
  className?: string;
}

export function SectionHeading({
  className = "",
  description,
  eyebrow,
  light = false,
  title,
}: SectionHeadingProps) {
  return (
    <div className={`max-w-2xl ${className}`}>
      <p className={`text-xs font-bold uppercase tracking-[0.14em] ${light ? "text-gold" : "text-forest-secondary"}`}>
        {eyebrow}
      </p>
      <h2 className={`mt-3 font-display text-3xl leading-tight sm:text-4xl ${light ? "text-cream" : "text-forest"}`}>
        {title}
      </h2>
      {description ? (
        <p className={`mt-3 text-base leading-7 ${light ? "text-cream/75" : "text-ink/70"}`}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
