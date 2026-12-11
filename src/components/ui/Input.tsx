import { forwardRef, useId } from "react";
import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helpText?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className = "", error, helpText, id, label, required, ...props },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descriptionIds = [
    helpText ? `${inputId}-description` : "",
    error ? `${inputId}-error` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="grid gap-1.5">
      <label className="text-sm font-semibold text-ink" htmlFor={inputId}>
        {label}
        {required ? <span className="ml-1 text-forest-secondary">Required</span> : null}
      </label>
      <input
        aria-describedby={descriptionIds || undefined}
        aria-invalid={error ? true : undefined}
        className={`min-h-11 w-full rounded-md border border-forest/20 bg-white px-3.5 py-2.5 text-base text-ink placeholder:text-ink/45 focus:border-forest-secondary focus:outline-2 focus:outline-offset-2 focus:outline-forest-secondary disabled:cursor-not-allowed disabled:bg-cream ${className}`}
        id={inputId}
        ref={ref}
        required={required}
        {...props}
      />
      {helpText ? (
        <p className="text-sm leading-5 text-ink/65" id={`${inputId}-description`}>
          {helpText}
        </p>
      ) : null}
      {error ? (
        <p className="text-sm font-medium text-red-800" id={`${inputId}-error`}>
          {error}
        </p>
      ) : null}
    </div>
  );
});
