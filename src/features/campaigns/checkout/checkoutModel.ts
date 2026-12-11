import { z } from "zod";
import type { InKindOfferType, PaymentMethod } from "../../../services/contributionService";
import type { DonationPlan } from "../../../services/contributionService";

export type CheckoutMode = "money" | "in_kind";
export type CheckoutStep = "amount" | "details" | "confirm" | "receipt";

export interface CheckoutDraft {
  mode: CheckoutMode;
  planQuantities: Record<string, number>;
  offerType: InKindOfferType;
  itemDescription: string;
  quantity: string;
  availability: string;
  privateContact: string;
  method: PaymentMethod | null;
  anonymous: boolean;
  message: string;
}

export const emptyDraft: CheckoutDraft = {
  mode: "money",
  planQuantities: {},
  offerType: "grocery",
  itemDescription: "",
  quantity: "",
  availability: "",
  privateContact: "",
  method: null,
  anonymous: false,
  message: "",
};

export const pkr = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });

export function selectedPlanLines(draft: CheckoutDraft, plans: DonationPlan[]) {
  return plans
    .filter((plan) => plan.active && (draft.planQuantities[plan.id] ?? 0) > 0)
    .map((plan) => ({ plan, quantity: draft.planQuantities[plan.id] }));
}

export function chosenAmount(draft: CheckoutDraft, plans: DonationPlan[]) {
  return selectedPlanLines(draft, plans).reduce((sum, { plan, quantity }) => sum + plan.price_pkr * quantity, 0);
}

export function chosenMeals(draft: CheckoutDraft, plans: DonationPlan[]) {
  return selectedPlanLines(draft, plans).reduce((sum, { plan, quantity }) => sum + plan.meals_provided * quantity, 0);
}

export function planSelectionSchema(draft: CheckoutDraft, plans: DonationPlan[]) {
  const lines = selectedPlanLines(draft, plans);
  const total = chosenAmount(draft, plans);
  const invalidQuantity = lines.some(({ quantity }) => !Number.isInteger(quantity) || quantity < 1 || quantity > 50);
  return !lines.length ? "Choose at least one donation plan."
    : invalidQuantity ? "Choose between 1 and 50 of each plan."
      : total > 5_000_000 ? "Donation total cannot exceed PKR 5,000,000."
        : total < 100 ? "Donation total must be at least PKR 100."
          : null;
}

export const inKindSchema = z.object({
  itemDescription: z.string().trim().min(3, "Describe what you would like to give.").max(500, "Keep the description under 500 characters."),
  quantity: z.string().trim().max(120, "Keep the quantity under 120 characters."),
});

export const inKindDetailsSchema = z.object({
  availability: z.string().trim().min(3, "Tell the organizer when the items can be collected or dropped off.").max(200, "Keep this under 200 characters."),
  privateContact: z.string().trim().max(200, "Keep this under 200 characters."),
});

export const messageSchema = z.string().max(280, "Keep your message under 280 characters.");

const DRAFT_PREFIX = "rc.checkout.";
const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export function saveDraft(campaignId: string, draft: CheckoutDraft, step: CheckoutStep) {
  try {
    // Keep checkout recovery data on this device, but never persist private pickup contact details.
    const safeDraft = { ...draft, privateContact: "" };
    window.localStorage.setItem(DRAFT_PREFIX + campaignId, JSON.stringify({ draft: safeDraft, step, savedAt: Date.now() }));
  } catch {
    // Storage can be unavailable in private browsing; the checkout still works in-page.
  }
}

export function loadDraft(campaignId: string): { draft: CheckoutDraft; step: CheckoutStep } | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_PREFIX + campaignId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { draft: CheckoutDraft; step: CheckoutStep; savedAt: number };
    if (!parsed.savedAt || Date.now() - parsed.savedAt > DRAFT_TTL_MS || !["amount", "details", "confirm", "receipt"].includes(parsed.step)) {
      window.localStorage.removeItem(DRAFT_PREFIX + campaignId);
      return null;
    }
    return { draft: { ...emptyDraft, ...parsed.draft }, step: parsed.step };
  } catch {
    return null;
  }
}

export function clearDraft(campaignId: string) {
  try {
    window.localStorage.removeItem(DRAFT_PREFIX + campaignId);
  } catch {
    // ignore
  }
}

export function luhnValid(cardNumber: string) {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}
