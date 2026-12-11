import { Building2, CreditCard, Smartphone, Wallet } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Input } from "../../../components/ui/Input";
import { paymentMethodLabels, type PaymentMethod } from "../../../services/contributionService";
import type { CheckoutDraft } from "./checkoutModel";

interface DetailsStepProps {
  draft: CheckoutDraft;
  errors: Record<string, string>;
  onChange: (patch: Partial<CheckoutDraft>) => void;
}

const methods: { value: PaymentMethod; hint: string; icon: LucideIcon }[] = [
  { value: "jazzcash", hint: "Approve on your JazzCash app", icon: Smartphone },
  { value: "easypaisa", hint: "Approve on your EasyPaisa app", icon: Wallet },
  { value: "card", hint: "Visa, Mastercard or PayPak", icon: CreditCard },
  { value: "bank_transfer", hint: "IBFT or Raast to the drive's account", icon: Building2 },
];

export function DetailsStep({ draft, errors, onChange }: DetailsStepProps) {
  if (draft.mode === "in_kind") {
    return (
      <div className="grid gap-5">
        <Input
          error={errors.availability}
          label="When can the items be collected or dropped off?"
          maxLength={200}
          onChange={(event) => onChange({ availability: event.target.value })}
          placeholder="e.g. Weekdays after 4 PM, or I can drop off on Saturday"
          required
          value={draft.availability}
        />
        <Input
          error={errors.privateContact}
          helpText="Optional. Shared only with this drive's organizer to arrange pickup."
          label="Contact for pickup"
          maxLength={200}
          onChange={(event) => onChange({ privateContact: event.target.value })}
          placeholder="Phone number or WhatsApp"
          value={draft.privateContact}
        />
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      <fieldset aria-describedby={errors.method ? "method-error" : undefined}>
        <legend className="mb-3 text-sm font-semibold text-ink">Payment method</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {methods.map(({ hint, icon: Icon, value }) => {
            const active = draft.method === value;
            return (
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition focus-within:ring-4 focus-within:ring-forest-secondary/15 ${active ? "border-forest bg-cream shadow-soft" : "border-forest/12 hover:border-forest/30"}`}
                key={value}
              >
                <input checked={active} className="sr-only" name="payment-method" onChange={() => onChange({ method: value })} type="radio" value={value} />
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-forest text-gold" : "bg-forest/6 text-forest"}`}>
                  <Icon aria-hidden="true" size={19} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-forest">{paymentMethodLabels[value]}</span>
                  <span className="block text-xs text-ink/60">{hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.method ? <p className="mt-2 text-sm font-medium text-red-800" id="method-error" role="alert">{errors.method}</p> : null}
      </fieldset>

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-forest/12 p-4 transition hover:border-forest/30">
        <input checked={draft.anonymous} className="mt-1 size-4 accent-forest" onChange={(event) => onChange({ anonymous: event.target.checked })} type="checkbox" />
        <span>
          <span className="block text-sm font-semibold text-forest">Give anonymously</span>
          <span className="block text-xs leading-5 text-ink/60">Your name will not appear in the drive's supporter list. The organizer still sees the donation for their records.</span>
        </span>
      </label>

      <div className="grid gap-1.5">
        <label className="text-sm font-semibold text-ink" htmlFor="donor-message">Message to the organizer <span className="font-normal text-ink/55">(optional)</span></label>
        <textarea
          aria-describedby="donor-message-help"
          aria-invalid={errors.message ? true : undefined}
          className="min-h-24 w-full resize-y rounded-xl border border-forest/15 bg-white px-4 py-3 text-base text-ink transition hover:border-forest/30 focus:border-forest-secondary focus:outline-none focus:ring-4 focus:ring-forest-secondary/12"
          id="donor-message"
          maxLength={280}
          onChange={(event) => onChange({ message: event.target.value })}
          placeholder="e.g. Ramadan Mubarak to the whole team."
          value={draft.message}
        />
        <p className={`text-xs ${errors.message ? "font-medium text-red-800" : "text-ink/55"}`} id="donor-message-help">
          {errors.message ?? `${draft.message.length}/280 · Shown on the drive page alongside your gift.`}
        </p>
      </div>
    </div>
  );
}
