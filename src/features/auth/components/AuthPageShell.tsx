import type { ReactNode } from "react";
import { Link } from "react-router";
import { CheckCircle2, MoonStar } from "lucide-react";

interface AuthPageShellProps {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}

const highlights = [
  "Find verified Iftar, Sehri and Eid drives near you",
  "Pledge support or book a volunteer shift in minutes",
  "Follow every drive's progress as it happens",
];

export function AuthPageShell({ children, description, eyebrow, title }: AuthPageShellProps) {
  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
      <div className="grid overflow-hidden rounded-[2rem] border border-forest/8 bg-white shadow-lift lg:grid-cols-[0.9fr_1.1fr]">
        <aside className="lantern-glow relative hidden flex-col justify-between overflow-hidden p-10 text-cream lg:flex">
          <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.12]" />
          <img
            alt=""
            aria-hidden="true"
            className="animate-lantern absolute -right-32 top-8 w-64 rotate-6 rounded-3xl object-cover opacity-20 mix-blend-luminosity"
            src="https://images.unsplash.com/photo-1765878108610-1797ff4d5fef?auto=format&fit=crop&w=600&q=80"
          />
          <Link className="relative inline-flex w-fit items-center gap-3 text-white" to="/">
            <span className="flex size-10 items-center justify-center rounded-xl bg-gold text-night"><MoonStar aria-hidden="true" size={20} /></span>
            <span className="font-display text-xl">Ramadan Connect</span>
          </Link>
          <div className="relative mt-16">
            <p className="font-display text-4xl leading-tight text-white">Every lantern lit is a table shared.</p>
            <ul className="mt-8 grid gap-3.5">
              {highlights.map((item) => (
                <li className="flex items-start gap-3 text-sm leading-6 text-cream/80" key={item}>
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 shrink-0 text-gold" size={18} /> {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="relative mt-16 text-xs text-cream/45">Your details stay private. Organizers only see what a drive needs.</p>
        </aside>
        <div className="p-7 sm:p-10 lg:p-12">
          <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-forest-secondary">
            <span aria-hidden="true" className="inline-block size-1.5 rotate-45 bg-gold" /> {eyebrow}
          </p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-forest">{title}</h1>
          <p className="mt-3 max-w-xl text-base leading-7 text-ink/65">{description}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </section>
  );
}
