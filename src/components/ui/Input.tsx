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
        {required ? <><span aria-hidden="true" className="ml-0.5 text-ember">*</span><span className="sr-only"> (required)</span></> : null}
      </label>
      <input
        aria-describedby={descriptionIds || undefined}
        aria-invalid={error ? true : undefined}
        className={`min-h-12 w-full rounded-xl border border-forest/15 bg-white px-4 py-2.5 text-base text-ink shadow-[inset_0_1px_2px_rgb(15_59_48/4%)] transition placeholder:text-ink/40 hover:border-forest/30 focus:border-forest-secondary focus:outline-none focus:ring-4 focus:ring-forest-secondary/12 disabled:cursor-not-allowed disabled:bg-cream ${className}`}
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
