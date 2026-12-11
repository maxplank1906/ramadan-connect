import type { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLElement> {}

export function Card({ className = "", ...props }: CardProps) {
  return (
    <article
      className={`rounded-lg border border-forest/10 bg-white p-5 sm:p-6 ${className}`}
      {...props}
    />
  );
}
