import { CookingPot, Droplets, Gift, HandCoins, Minus, Package, Plus, Truck, Utensils } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { inKindLabels, type DonationPlan, type InKindOfferType } from "../../../services/contributionService";
import { Input } from "../../../components/ui/Input";
import { chosenAmount, chosenMeals, pkr, selectedPlanLines, type CheckoutDraft } from "./checkoutModel";

interface AmountStepProps {
  draft: CheckoutDraft;
  errors: Record<string, string>;
  plans: DonationPlan[];
  plansLoading: boolean;
  planError: string;
  onRetryPlans: () => void;
  onChange: (patch: Partial<CheckoutDraft>) => void;
}

const iconByName: Record<DonationPlan["icon"], LucideIcon> = {
  utensils: Utensils,
  "cooking-pot": CookingPot,
  package: Package,
  gift: Gift,
  truck: Truck,
  droplets: Droplets,
};

const modeOptions = [
  { value: "money", label: "Choose a priced plan", description: "Pick specific items with clear prices", icon: HandCoins },
  { value: "in_kind", label: "Offer items directly", description: "Arrange food, ration, clothes or supplies", icon: Gift },
] as const;

export function AmountStep({ draft, errors, plans, plansLoading, planError, onChange, onRetryPlans }: AmountStepProps) {
  const lines = selectedPlanLines(draft, plans);
  const selectedAmount = chosenAmount(draft, plans);
  const meals = chosenMeals(draft, plans);

  function changeQuantity(planId: string, quantity: number) {
    const planQuantities = { ...draft.planQuantities };
    if (quantity <= 0) delete planQuantities[planId];
    else planQuantities[planId] = Math.min(50, quantity);
    onChange({ planQuantities });
  }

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
        <div className="grid gap-4">
          <div>
            <h3 className="text-sm font-semibold text-ink">Choose one or more donation plans</h3>
            <p className="mt-1 text-xs text-ink/55">Each plan has a fixed price. Choose quantities to build your pledge.</p>
          </div>
          {planError ? (
            <div className="grid gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">
              <p>{planError}</p>
              <button className="w-fit font-semibold underline underline-offset-2" onClick={onRetryPlans} type="button">Try loading plans again</button>
            </div>
          ) : null}
          {plansLoading ? <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink/65" role="status">Loading this drive’s plans…</p> : null}
          {!plansLoading && !planError && plans.length === 0 ? (
            <p className="rounded-xl bg-cream px-4 py-3 text-sm text-ink/65" role="status">This drive has no active donation plans yet.</p>
          ) : null}
          <ul className="grid gap-3 sm:grid-cols-2">
            {plans.map((plan) => {
              const Icon = iconByName[plan.icon] ?? Utensils;
              const quantity = draft.planQuantities[plan.id] ?? 0;
              return (
                <li className={`rounded-2xl border p-4 transition ${quantity ? "border-forest bg-cream/70 shadow-soft" : "border-forest/10 bg-white"}`} key={plan.id}>
                  <div className="flex items-start gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest text-gold"><Icon aria-hidden="true" size={19} /></span>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-semibold text-forest">{plan.name}</h4>
                      {plan.description ? <p className="mt-1 text-xs leading-5 text-ink/60">{plan.description}</p> : null}
                      <p className="mt-2 text-sm font-semibold text-forest">{pkr.format(plan.price_pkr)} each</p>
                      {plan.meals_provided > 0 ? <p className="mt-0.5 text-xs text-ink/55">Provides {plan.meals_provided} {plan.meals_provided === 1 ? "meal" : "meals"} each</p> : null}
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-forest/8 pt-3">
                    <span className="text-xs font-semibold text-ink/60">Quantity</span>
                    <div className="flex items-center gap-3">
                      <button
                        aria-label={`Remove one ${plan.name}`}
                        className="flex size-9 items-center justify-center rounded-full border border-forest/15 text-forest enabled:hover:bg-white disabled:opacity-40"
                        disabled={quantity === 0}
                        onClick={() => changeQuantity(plan.id, quantity - 1)}
                        type="button"
                      ><Minus aria-hidden="true" size={15} /></button>
                      <span aria-live="polite" className="min-w-5 text-center text-sm font-bold tabular-nums text-forest">{quantity}</span>
                      <button
                        aria-label={`Add one ${plan.name}`}
                        className="flex size-9 items-center justify-center rounded-full border border-forest/15 text-forest enabled:hover:bg-white disabled:opacity-40"
                        disabled={quantity >= 50}
                        onClick={() => changeQuantity(plan.id, quantity + 1)}
                        type="button"
                      ><Plus aria-hidden="true" size={15} /></button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          {errors.plans ? <p className="text-sm font-medium text-red-800" role="alert">{errors.plans}</p> : null}
          {lines.length ? (
            <div className="rounded-2xl border border-gold/40 bg-gold-soft/40 p-5">
              <h3 className="font-display text-xl text-forest">Your pledge</h3>
              <ul className="mt-3 grid gap-1.5 text-sm text-ink/75">
                {lines.map(({ plan, quantity }) => (
                  <li className="flex justify-between gap-4" key={plan.id}>
                    <span>{quantity} × {plan.name}</span><span className="shrink-0 font-semibold text-forest">{pkr.format(quantity * plan.price_pkr)}</span>
                  </li>
                ))}
              </ul>
              {meals ? <p className="mt-3 text-sm text-forest">{meals.toLocaleString()} meals provided</p> : null}
              <p className="mt-3 flex justify-between border-t border-forest/15 pt-3 font-semibold text-forest">
                <span>Total pledge</span><span>{pkr.format(selectedAmount)}</span>
              </p>
            </div>
          ) : null}
        </div>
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
