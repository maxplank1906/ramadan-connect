import type { ReactNode } from "react";

interface DashboardFrameProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function DashboardFrame({ children, description, eyebrow, title }: DashboardFrameProps) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <header className="max-w-3xl border-b border-forest/10 pb-6">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">{eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-forest sm:text-5xl">{title}</h1>
        <p className="mt-3 text-base leading-7 text-ink/70">{description}</p>
      </header>
      <div className="mt-7">{children}</div>
    </section>
  );
}
