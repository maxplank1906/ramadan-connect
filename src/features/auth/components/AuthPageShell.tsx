import type { ReactNode } from "react";
import { Link } from "react-router";
import { MoonStar } from "lucide-react";

interface AuthPageShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthPageShell({ children, description, eyebrow, title }: AuthPageShellProps) {
  return (
    <section className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="rounded-lg border border-forest/10 bg-white p-5 shadow-[0_12px_36px_rgba(18,61,50,0.07)] sm:p-8">
        <Link className="inline-flex items-center gap-2 rounded-sm text-sm font-semibold text-forest focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/">
          <MoonStar aria-hidden="true" size={18} /> Ramadan Connect
        </Link>
        <p className="mt-7 text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">{eyebrow}</p>
        <h1 className="mt-2 font-display text-3xl leading-tight text-forest sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-ink/70 sm:text-base">{description}</p>
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
