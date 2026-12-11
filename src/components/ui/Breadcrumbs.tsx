import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

export interface Crumb {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items, light = false }: { items: Crumb[]; light?: boolean }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className={`flex flex-wrap items-center gap-1.5 text-sm ${light ? "text-cream/70" : "text-ink/55"}`}>
        {items.map((item, index) => (
          <li className="inline-flex items-center gap-1.5" key={item.label}>
            {index > 0 ? <ChevronRight aria-hidden="true" className="opacity-60" size={14} /> : null}
            {item.to ? (
              <Link className={`rounded-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${light ? "hover:text-white" : "hover:text-forest"}`} to={item.to}>{item.label}</Link>
            ) : (
              <span aria-current="page" className={`font-semibold ${light ? "text-white" : "text-forest"}`}>{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
