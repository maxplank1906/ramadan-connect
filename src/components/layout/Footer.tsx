import { Link } from "react-router";
import { ArrowRight, MoonStar } from "lucide-react";
import { buttonClassNames } from "../ui/buttonStyles";

const columns = [
  { title: "Take part", links: [
    { to: "/initiatives", label: "Explore drives" },
    { to: "/initiatives?category=iftar", label: "Iftar drives" },
    { to: "/initiatives?category=sehri", label: "Sehri drives" },
    { to: "/initiatives?category=food-rescue", label: "Food rescue" },
  ] },
  { title: "Get involved", links: [
    { to: "/sign-up?role=donor", label: "Become a donor" },
    { to: "/sign-up?role=volunteer", label: "Volunteer" },
    { to: "/sign-up?role=organizer", label: "Organize a drive" },
    { to: "/sign-in", label: "Log in" },
  ] },
  { title: "Learn", links: [
    { to: "/how-it-works", label: "How it works" },
    { to: "/about", label: "About us" },
    { to: "/initiatives?category=eid-support", label: "Eid support" },
  ] },
];

export function Footer() {
  return (
    <footer className="lantern-glow relative overflow-hidden text-cream">
      <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.1]" />
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-6 border-b border-white/10 py-12 lg:flex-row lg:items-center">
          <div>
            <p className="font-display text-3xl leading-tight text-white lg:text-4xl">This Ramadan, let no table stay empty.</p>
            <p className="mt-2 text-cream/65">Find a drive near you and give in the way that suits you.</p>
          </div>
          <Link className={buttonClassNames("gold", "lg")} to="/initiatives">
            Find a drive <ArrowRight aria-hidden="true" size={18} />
          </Link>
        </div>
        <div className="grid gap-10 py-12 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Link className="inline-flex items-center gap-3 text-white" to="/">
              <span className="flex size-10 items-center justify-center rounded-xl bg-gold text-night"><MoonStar aria-hidden="true" size={20} /></span>
              <span className="font-display text-xl">Ramadan Connect</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-cream/60">
              Bringing donors, volunteers and community organizers together for Iftar, Sehri, ration and Eid drives across Pakistan.
            </p>
          </div>
          {columns.map((column) => (
            <nav aria-label={column.title} key={column.title}>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">{column.title}</p>
              <ul className="mt-4 grid gap-2.5">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link className="text-sm text-cream/70 transition-colors hover:text-white" to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="flex flex-col gap-2 border-t border-white/10 py-6 text-xs text-cream/45 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Ramadan Connect. Built for community, with care.</p>
          <p>Ramadan Connect coordinates community efforts; it is not an emergency service.</p>
        </div>
      </div>
    </footer>
  );
}
