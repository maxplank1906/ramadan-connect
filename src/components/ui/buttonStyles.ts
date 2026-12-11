export type ButtonVariant = "primary" | "secondary" | "subtle" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary disabled:pointer-events-none disabled:opacity-50";

const variantStyles: Record<ButtonVariant, string> = {
  primary: "bg-forest text-white hover:bg-forest-secondary",
  secondary: "border border-forest/20 bg-white text-forest hover:bg-cream",
  subtle: "text-forest hover:bg-forest/5",
  danger: "bg-red-800 text-white hover:bg-red-900",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
};

export function buttonClassNames(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
) {
  return `${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]}`;
}
