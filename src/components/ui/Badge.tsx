import type { ReactNode } from "react";

type BadgeTone = "forest" | "gold" | "neutral" | "success" | "warning" | "danger";

const toneStyles: Record<BadgeTone, string> = {
  forest: "bg-forest/8 text-forest",
  gold: "bg-gold-soft text-[#7a5418]",
  neutral: "bg-slate-100 text-slate-700",
  success: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/15",
  warning: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
  danger: "bg-red-50 text-red-800 ring-1 ring-red-600/15",
};

export function Badge({ children, className = "", tone = "forest" }: { children: ReactNode; className?: string; tone?: BadgeTone }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${toneStyles[tone]} ${className}`}>
      {children}
    </span>
  );
}
