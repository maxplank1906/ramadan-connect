import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Button } from "../../../components/ui/Button";

interface StepWizardProps {
  steps: string[];
  step: number;
  onStepChange: (step: number) => void;
  onNext: () => void | Promise<void>;
  children: ReactNode;
  busy?: boolean;
  submitLabel?: string;
  saved?: boolean;
}

export function StepWizard({
  busy = false,
  children,
  onNext,
  onStepChange,
  saved = false,
  step,
  steps,
  submitLabel = "Submit",
}: StepWizardProps) {
  const isReview = step === steps.length - 1;

  return (
    <section aria-label="Form progress" className="grid gap-6">
      <div>
        <div className="mb-3 flex items-center justify-between gap-4 text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">
          <span>Step {step + 1} of {steps.length}: {steps[step]}</span>
          <span aria-live="polite">{saved ? "Progress saved on this device" : "Progress saves as you go"}</span>
        </div>
        <ol className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((label, index) => (
            <li className="min-w-0" key={label}>
              <button
                aria-current={index === step ? "step" : undefined}
                aria-label={`Step ${index + 1}: ${label}`}
                className={`h-2 w-full rounded-full transition-colors ${index <= step ? "bg-forest-secondary" : "bg-forest/10"}`}
                disabled={index > step || busy}
                onClick={() => onStepChange(index)}
                title={label}
                type="button"
              />
            </li>
          ))}
        </ol>
      </div>

      <div className="min-h-32">{children}</div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-4">
        <Button disabled={step === 0 || busy} onClick={() => onStepChange(step - 1)} type="button" variant="secondary">
          Back
        </Button>
        {/* Separate keyed buttons: reusing one element and flipping its type to "submit"
            during the click made the browser submit the form and skip the review step. */}
        {isReview ? (
          <Button disabled={busy} key="wizard-submit" type="submit">
            {busy ? "Saving..." : <><Check aria-hidden="true" className="mr-2 inline" size={16} />{submitLabel}</>}
          </Button>
        ) : (
          <Button disabled={busy} key="wizard-next" onClick={() => void onNext()} type="button">
            {busy ? "Saving..." : "Continue"}
          </Button>
        )}
      </div>
    </section>
  );
}
