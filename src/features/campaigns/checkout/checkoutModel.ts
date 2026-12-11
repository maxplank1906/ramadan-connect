import { z } from "zod";
import type { InKindOfferType, PaymentMethod } from "../../../services/contributionService";

export type CheckoutMode = "money" | "in_kind";
export type CheckoutStep = "amount" | "details" | "confirm" | "receipt";

export interface CheckoutDraft {
  mode: CheckoutMode;
  amount: number | null;
  customAmount: string;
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
  amount: 2500,
  customAmount: "",
  offerType: "grocery",
  itemDescription: "",
  quantity: "",
  availability: "",
  privateContact: "",
  method: null,
  anonymous: false,
  message: "",
};

export const presetAmounts = [1000, 2500, 5000, 10000, 25000];
export const MIN_AMOUNT = 100;
export const MAX_AMOUNT = 5_000_000;

export const pkr = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });

export function chosenAmount(draft: CheckoutDraft) {
  if (draft.customAmount.trim()) return Number(draft.customAmount.replace(/[,\s]/g, ""));
  return draft.amount ?? 0;
}

/** Rough unit costs used only to explain what a gift covers. */
export function impactHint(category: string, amount: number) {
  if (!Number.isFinite(amount) || amount <= 0) return "";
  const key = category.toLowerCase();
  if (key.includes("ration")) {
    const packs = Math.floor(amount / 2500);
    return packs >= 1 ? `Covers about ${packs.toLocaleString()} family ration ${packs === 1 ? "pack" : "packs"} (PKR 2,500 each).` : "Goes towards a PKR 2,500 family ration pack.";
  }
  if (key.includes("eid")) {
    const outfits = Math.floor(amount / 1200);
    return outfits >= 1 ? `Dresses about ${outfits.toLocaleString()} ${outfits === 1 ? "child" : "children"} for Eid (PKR 1,200 each).` : "Goes towards a PKR 1,200 Eid outfit.";
  }
  const meals = Math.floor(amount / 300);
  return meals >= 1 ? `Provides about ${meals.toLocaleString()} ${meals === 1 ? "meal" : "meals"} (PKR 300 each).` : "Goes towards a PKR 300 meal.";
}

export const amountSchema = z.number({ error: "Enter an amount." })
  .refine((value) => Number.isFinite(value), "Enter an amount in numbers.")
  .refine((value) => Number.isInteger(value), "Enter a whole rupee amount.")
  .refine((value) => value >= MIN_AMOUNT, `The smallest gift is ${pkr.format(MIN_AMOUNT)}.`)
  .refine((value) => value <= MAX_AMOUNT, `For gifts above ${pkr.format(MAX_AMOUNT)}, contact the organizer.`);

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
