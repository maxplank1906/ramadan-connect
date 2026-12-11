import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "./Breadcrumbs";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  description?: string;
  crumbs?: Crumb[];
  children?: ReactNode;
}

export function PageHero({ children, crumbs, description, eyebrow, title }: PageHeroProps) {
  return (
    <section className="lantern-glow relative overflow-hidden text-cream">
      <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.16]" />
      <div aria-hidden="true" className="absolute -right-24 -top-24 size-96 rounded-full border border-gold/20" />
      <div aria-hidden="true" className="absolute -right-10 -top-10 size-64 rounded-full border border-gold/15" />
      <div className="relative mx-auto max-w-7xl px-5 pb-14 pt-10 sm:px-8 lg:pb-16 lg:pt-12">
        {crumbs ? <Breadcrumbs items={crumbs} light /> : null}
        <p className="animate-fade-up mt-8 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-gold">
          <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" />
          {eyebrow}
        </p>
        <h1 className="animate-fade-up mt-4 max-w-3xl font-display text-5xl leading-[1.05] text-white lg:text-6xl" style={{ "--delay": "80ms" } as React.CSSProperties}>{title}</h1>
        {description ? (
          <p className="animate-fade-up mt-5 max-w-2xl text-lg leading-8 text-cream/75" style={{ "--delay": "160ms" } as React.CSSProperties}>{description}</p>
        ) : null}
        {children ? <div className="animate-fade-up mt-8" style={{ "--delay": "240ms" } as React.CSSProperties}>{children}</div> : null}
      </div>
    </section>
  );
}
