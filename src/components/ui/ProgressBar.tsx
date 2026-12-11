import { useInView } from "../../hooks/useInView";

interface ProgressBarProps {
  value: number;
  label: string;
  tone?: "forest" | "gold";
  size?: "sm" | "md";
}

export function ProgressBar({ label, size = "md", tone = "forest", value }: ProgressBarProps) {
  const { inView, ref } = useInView<HTMLDivElement>(0.3);
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={clamped}
      className={`overflow-hidden rounded-full bg-forest/8 ${size === "sm" ? "h-1.5" : "h-2.5"}`}
      ref={ref}
      role="progressbar"
    >
      <div
        className={`progress-fill h-full rounded-full ${tone === "gold" ? "bg-gradient-to-r from-gold to-ember" : "bg-gradient-to-r from-forest-secondary to-[#2f8a69]"}`}
        style={{ width: inView ? `${clamped}%` : "0%" }}
      />
    </div>
  );
}
