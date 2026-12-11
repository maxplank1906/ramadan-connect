export type ButtonVariant = "primary" | "secondary" | "subtle" | "danger" | "gold" | "light";
export type ButtonSize = "sm" | "md" | "lg";

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.005em] transition-all duration-200 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary disabled:pointer-events-none disabled:opacity-50";

const variantStyles: Record<ButtonVariant, string> = {
  primary: "bg-forest text-white shadow-[0_6px_18px_rgb(15_59_48/22%)] hover:-translate-y-px hover:bg-forest-secondary hover:shadow-[0_10px_24px_rgb(15_59_48/28%)]",
  secondary: "border border-forest/15 bg-white text-forest shadow-soft hover:-translate-y-px hover:border-forest/30 hover:bg-cream",
  subtle: "text-forest hover:bg-forest/6",
  danger: "bg-red-800 text-white hover:bg-red-900",
  gold: "bg-gold text-night shadow-[0_8px_22px_rgb(212_166_86/40%)] hover:-translate-y-px hover:bg-[#e0b567] hover:shadow-glow",
  light: "border border-white/25 bg-white/10 text-white backdrop-blur hover:-translate-y-px hover:bg-white/20",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-9 px-4 text-sm",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-13 px-7 text-base",
};

export function buttonClassNames(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
) {
  return `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]}`;
}
