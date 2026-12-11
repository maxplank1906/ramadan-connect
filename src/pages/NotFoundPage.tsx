import { Link } from "react-router";
import { buttonClassNames } from "../components/ui/buttonStyles";

export function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[55vh] max-w-7xl flex-col items-start justify-center px-5 py-16 sm:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.12em] text-forest-secondary">404</p>
      <h1 className="mt-3 font-display text-4xl leading-tight text-forest sm:text-5xl">
        This page is not here.
      </h1>
      <p className="mt-4 max-w-lg text-base leading-7 text-ink/70">
        The address may have changed, or the page may not be part of Ramadan Connect yet.
      </p>
      <Link className={`${buttonClassNames("primary", "md")} mt-7`} to="/">
        Return to home
      </Link>
    </section>
  );
}
