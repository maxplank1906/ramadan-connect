interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  light?: boolean;
  className?: string;
  align?: "left" | "center";
}

export function SectionHeading({
  align = "left",
  className = "",
  description,
  eyebrow,
  light = false,
  title,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div className={`max-w-2xl ${centered ? "mx-auto text-center" : ""} ${className}`}>
      <p className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] ${light ? "text-gold" : "text-forest-secondary"}`}>
        <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" />
        {eyebrow}
      </p>
      <h2 className={`mt-4 font-display text-4xl leading-[1.1] sm:text-[2.75rem] ${light ? "text-cream" : "text-forest"}`}>
        {title}
      </h2>
      {description ? (
        <p className={`mt-4 text-base leading-7 ${light ? "text-cream/70" : "text-ink/65"}`}>
          {description}
        </p>
      ) : null}
    </div>
  );
}
