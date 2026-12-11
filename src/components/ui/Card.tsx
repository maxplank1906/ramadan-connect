import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLElement> {
  interactive?: boolean;
}

export function Card({ className = "", interactive = false, ...props }: CardProps) {
  return (
    <article
      className={`rounded-2xl border border-forest/8 bg-white p-5 shadow-soft sm:p-6 ${interactive ? "transition duration-300 hover:-translate-y-1 hover:shadow-lift" : ""} ${className}`}
      {...props}
    />
  );
}
