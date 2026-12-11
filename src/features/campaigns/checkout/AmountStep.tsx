import { Gift, HandCoins } from "lucide-react";
import { inKindLabels, type InKindOfferType } from "../../../services/contributionService";
import { Input } from "../../../components/ui/Input";
import { chosenAmount, impactHint, pkr, presetAmounts, type CheckoutDraft } from "./checkoutModel";

interface AmountStepProps {
  category: string;
  draft: CheckoutDraft;
  errors: Record<string, string>;
  onChange: (patch: Partial<CheckoutDraft>) => void;
}

const modeOptions = [
  { value: "money", label: "Give money", description: "JazzCash, EasyPaisa, card or bank", icon: HandCoins },
  { value: "in_kind", label: "Give items", description: "Food, ration, clothes or supplies", icon: Gift },
] as const;

export function AmountStep({ category, draft, errors, onChange }: AmountStepProps) {
  const amount = chosenAmount(draft);
  return (
    <div className="grid gap-6">
      <fieldset>
        <legend className="mb-3 text-sm font-semibold text-ink">How would you like to help?</legend>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {modeOptions.map(({ description, icon: Icon, label, value }) => {
            const active = draft.mode === value;
            return (
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition focus-within:ring-4 focus-within:ring-forest-secondary/15 ${active ? "border-forest bg-cream shadow-soft" : "border-forest/12 hover:border-forest/30"}`}
                key={value}
              >
                <input checked={active} className="sr-only" name="checkout-mode" onChange={() => onChange({ mode: value })} type="radio" value={value} />
                <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${active ? "bg-forest text-gold" : "bg-forest/6 text-forest"}`}>
                  <Icon aria-hidden="true" size={19} />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-forest">{label}</span>
                  <span className="block text-xs text-ink/60">{description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {draft.mode === "money" ? (
        <>
          <fieldset aria-describedby={errors.amount ? "amount-error" : "amount-hint"}>
            <legend className="mb-3 text-sm font-semibold text-ink">Choose an amount</legend>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {presetAmounts.map((preset) => {
                const active = !draft.customAmount.trim() && draft.amount === preset;
                return (
                  <button
                    aria-pressed={active}
                    className={`min-h-12 rounded-xl border text-sm font-semibold transition ${active ? "border-forest bg-forest text-white shadow-[0_6px_18px_rgb(15_59_48/22%)]" : "border-forest/15 bg-white text-forest hover:border-forest/35 hover:bg-cream"}`}
                    key={preset}
                    onClick={() => onChange({ amount: preset, customAmount: "" })}
                    type="button"
                  >
                    {pkr.format(preset).replace("PKR", "Rs")}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Input
            error={errors.amount}
            inputMode="numeric"
            label="Or enter another amount (PKR)"
            onChange={(event) => onChange({ customAmount: event.target.value.replace(/[^\d]/g, "") })}
            placeholder="e.g. 3,000"
            value={draft.customAmount}
          />
          <p className="-mt-3 rounded-xl bg-gold-soft/50 px-4 py-3 text-sm text-forest" id="amount-hint">
            <strong>{Number.isFinite(amount) && amount > 0 ? pkr.format(amount) : "Your gift"}</strong>{" "}
            {impactHint(category, amount) || "— choose an amount to see what it covers."}
          </p>
        </>
      ) : (
        <>
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-ink">What are you offering?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(inKindLabels) as InKindOfferType[]).map((type) => (
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${draft.offerType === type ? "border-forest bg-cream font-semibold text-forest" : "border-forest/12 text-ink/75 hover:border-forest/30"}`}
                  key={type}
                >
                  <input checked={draft.offerType === type} className="accent-forest" name="offer-type" onChange={() => onChange({ offerType: type })} type="radio" />
                  {inKindLabels[type]}
                </label>
              ))}
            </div>
          </fieldset>
          <Input
            error={errors.itemDescription}
            label="Describe the items"
            maxLength={500}
            onChange={(event) => onChange({ itemDescription: event.target.value })}
            placeholder="e.g. 20 kg rice, 10 kg daal and 5 litres cooking oil"
            required
            value={draft.itemDescription}
          />
          <Input
            error={errors.quantity}
            helpText="Optional. Helps the organizer plan storage and pickup."
            label="Approximate quantity"
            maxLength={120}
            onChange={(event) => onChange({ quantity: event.target.value })}
            placeholder="e.g. enough for 15 families"
            value={draft.quantity}
          />
        </>
      )}
    </div>
  );
}
