import { Compass, Home, MoonStar } from "lucide-react";
import { Link } from "react-router";
import { buttonClassNames } from "../components/ui/buttonStyles";

export function NotFoundPage() {
  return (
    <section className="relative mx-auto flex min-h-[65vh] max-w-7xl flex-col items-center justify-center overflow-hidden px-5 py-20 text-center sm:px-8">
      <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.15] [mask-image:radial-gradient(circle,black,transparent_65%)]" />
      <span className="animate-float relative flex size-20 items-center justify-center rounded-3xl bg-forest text-gold shadow-glow">
        <MoonStar aria-hidden="true" size={36} strokeWidth={1.6} />
      </span>
      <p className="relative mt-8 font-display text-7xl text-forest/15">404</p>
      <h1 className="relative mt-2 font-display text-4xl leading-tight text-forest">This page has wandered off.</h1>
      <p className="relative mt-4 max-w-md text-base leading-7 text-ink/65">
        The address may have changed, or the page isn&apos;t part of Ramadan Connect. Let&apos;s get you back on track.
      </p>
      <div className="relative mt-8 flex flex-wrap justify-center gap-3">
        <Link className={buttonClassNames("primary", "md")} to="/"><Home aria-hidden="true" size={17} /> Back to home</Link>
        <Link className={buttonClassNames("secondary", "md")} to="/initiatives"><Compass aria-hidden="true" size={17} /> Explore drives</Link>
      </div>
    </section>
  );
}
