import type { ButtonHTMLAttributes } from "react";
import { buttonClassNames, type ButtonSize, type ButtonVariant } from "./buttonStyles";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  children,
  className = "",
  size = "md",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button className={`${buttonClassNames(variant, size)} ${className}`} {...props}>
      {children}
    </button>
  );
}
