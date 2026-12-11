import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, LockKeyhole, ReceiptText } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../../auth/AuthProvider";
import { Button } from "../../../components/ui/Button";
import { buttonClassNames } from "../../../components/ui/buttonStyles";
import { ProgressBar } from "../../../components/ui/ProgressBar";
import {
  createCampaignDonation,
  getMyReceipt,
  listCampaignDonationPlans,
  submitInKindContribution,
  type GivingReceipt,
  type DonationReceipt,
  type DonationPlan,
  type InKindReceipt,
} from "../../../services/contributionService";
import type { Campaign } from "../types";
import { AmountStep } from "./AmountStep";
import { ConfirmStep } from "./ConfirmStep";
import { DetailsStep } from "./DetailsStep";
import { ReceiptView } from "./ReceiptView";
import {
  chosenAmount,
  clearDraft,
  emptyDraft,
  inKindDetailsSchema,
  inKindSchema,
  loadDraft,
  messageSchema,
  planSelectionSchema,
  pkr,
  saveDraft,
  selectedPlanLines,
  type CheckoutDraft,
  type CheckoutStep,
} from "./checkoutModel";

interface DonationCheckoutProps {
  campaign: Campaign;
  onCompleted: () => void;
}

const stepOrder: CheckoutStep[] = ["amount", "details", "confirm", "receipt"];

function stepLabels(mode: CheckoutDraft["mode"]): Record<CheckoutStep, string> {
  return mode === "money"
    ? { amount: "Plans", details: "Payment", confirm: "Confirm", receipt: "Receipt" }
    : { amount: "Items", details: "Pickup", confirm: "Review", receipt: "Receipt" };
}

function firstIssue(result: { success: boolean; error?: { issues: { message: string; path: PropertyKey[] }[] } }) {
  const errors: Record<string, string> = {};
  if (!result.success) {
    for (const issue of result.error?.issues ?? []) {
      const key = String(issue.path[0] ?? "form");
      errors[key] ??= issue.message;
    }
  }
  return errors;
}

export function DonationCheckout({ campaign, onCompleted }: DonationCheckoutProps) {
  const { isLoading: authLoading, user } = useAuth();
  const location = useLocation();
  const [draft, setDraft] = useState<CheckoutDraft>(emptyDraft);
  const [plans, setPlans] = useState<DonationPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [planError, setPlanError] = useState("");
  const [planReload, setPlanReload] = useState(0);
  const [step, setStep] = useState<CheckoutStep>("amount");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [restored, setRestored] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [receipt, setReceipt] = useState<GivingReceipt | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const restoredOnce = useRef(false);

  const accepting = campaign.status === "Open" || campaign.status === "Filling fast";
  const labels = stepLabels(draft.mode);
  const progress = campaign.amountTarget > 0 ? (campaign.amountRaised / campaign.amountTarget) * 100 : 0;
  const amount = chosenAmount(draft, plans);

  useEffect(() => {
    let active = true;
    setPlansLoading(true);
    setPlans([]);
    setPlanError("");
    void listCampaignDonationPlans(campaign.id).then((result) => {
      if (!active) return;
      if (result.error) setPlanError(result.error);
      else {
        setPlanError("");
        setPlans(result.data ?? []);
      }
      setPlansLoading(false);
    });
    return () => { active = false; };
  }, [campaign.id, planReload]);

  // Restore a checkout that was interrupted (for example by signing in).
  useEffect(() => {
    if (authLoading || restoredOnce.current) return;
    restoredOnce.current = true;
    const saved = loadDraft(campaign.id);
    if (!saved) return;
    setDraft(saved.draft);
    if (user && (saved.step === "details" || saved.step === "confirm")) {
      setStep("details");
      setRestored(true);
      window.setTimeout(() => sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
    }
  }, [authLoading, campaign.id, user]);

  function update(patch: Partial<CheckoutDraft>) {
    setDraft((current) => ({ ...current, ...patch }));
    setErrors({});
  }

  function goTo(next: CheckoutStep) {
    setStep(next);
    setSubmitError("");
    saveDraft(campaign.id, draft, next);
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function continueFromAmount() {
    const nextErrors = draft.mode === "money"
      ? { plans: planError || planSelectionSchema(draft, plans) || "" }
      : firstIssue(inKindSchema.safeParse(draft));
    if (draft.mode === "money" && !nextErrors.plans) delete nextErrors.plans;
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    if (!user) {
      saveDraft(campaign.id, draft, "details");
      setNeedsSignIn(true);
      return;
    }
    goTo("details");
  }

  function continueFromDetails() {
    let nextErrors: Record<string, string> = {};
    if (draft.mode === "money") {
      if (!draft.method) nextErrors.method = "Choose how you would like to pay.";
      const message = messageSchema.safeParse(draft.message);
      if (!message.success) nextErrors.message = message.error.issues[0]?.message ?? "Message is too long.";
    } else {
      nextErrors = firstIssue(inKindDetailsSchema.safeParse(draft));
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;
    goTo("confirm");
  }

  async function complete(last4?: string) {
    if (!user) { setNeedsSignIn(true); return; }
    setSubmitting(true);
    setSubmitError("");
    const result = draft.mode === "money"
      ? await createCampaignDonation({
          campaignId: campaign.id,
          selectedPlans: selectedPlanLines(draft, plans).map(({ plan, quantity }) => ({ planId: plan.id, quantity })),
          method: draft.method!,
          anonymous: draft.anonymous,
          message: draft.message,
          last4,
        })
      : await submitInKindContribution({
          campaignId: campaign.id,
          organizationId: campaign.organizationId,
          contributorUserId: user.id,
          offerType: draft.offerType,
          description: draft.itemDescription.trim(),
          quantity: draft.quantity.trim(),
          availability: draft.availability.trim(),
          privateContact: draft.privateContact.trim(),
        });
    if (result.error || !result.data) {
      setSubmitting(false);
      setSubmitError(result.error ?? "Something went wrong. Please try again.");
      return;
    }
    // Refresh visible progress as soon as the database confirms the donation.
    if (draft.mode === "money") onCompleted();
    const saved = await getMyReceipt(user.id, result.data.referenceCode);
    setSubmitting(false);
    const fallback: GivingReceipt = draft.mode === "money"
      ? {
          kind: "money",
          id: result.data.referenceCode,
          referenceCode: result.data.referenceCode,
          campaignId: campaign.id,
          campaignTitle: campaign.title,
          organizationName: campaign.organizer,
          amountPkr: chosenAmount(draft, plans),
          paymentMethod: draft.method,
          paymentLast4: last4 ?? null,
          isAnonymous: draft.anonymous,
          message: draft.message.trim() || null,
          items: selectedPlanLines(draft, plans).map(({ plan, quantity }) => ({
            planName: plan.name,
            quantity,
            unitPricePkr: plan.price_pkr,
            mealsProvided: plan.meals_provided,
          })),
          status: "received",
          createdAt: new Date().toISOString(),
        } satisfies DonationReceipt
      : {
          kind: "in_kind",
          id: result.data.referenceCode,
          referenceCode: result.data.referenceCode,
          campaignId: campaign.id,
          campaignTitle: campaign.title,
          organizationName: campaign.organizer,
          offerType: draft.offerType,
          description: draft.itemDescription.trim(),
          quantity: draft.quantity.trim() || null,
          availability: draft.availability.trim() || null,
          status: "submitted",
          createdAt: new Date().toISOString(),
        } satisfies InKindReceipt;
    clearDraft(campaign.id);
    setReceipt(saved.data ?? fallback);
    setStep("receipt");
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function startAgain() {
    setDraft(emptyDraft);
    setReceipt(null);
    setRestored(false);
    setStep("amount");
  }

  const returnState = { from: { pathname: location.pathname, search: location.search, hash: "#donation" } };
  const currentIndex = stepOrder.indexOf(step);

  return (
    <section aria-labelledby="donation-heading" className="scroll-mt-24 rounded-3xl border border-forest/10 bg-white p-6 shadow-soft sm:p-8" id="donation" ref={sectionRef}>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Give to this drive</p>
          <h2 className="mt-2 font-display text-3xl text-forest" id="donation-heading">Donate</h2>
        </div>
        {campaign.amountTarget > 0 ? (
          <p className="text-right text-sm text-ink/60">
            <strong className="font-display text-xl text-forest">{pkr.format(campaign.amountRaised)}</strong> raised of {pkr.format(campaign.amountTarget)}
          </p>
        ) : null}
      </div>
      {campaign.amountTarget > 0 ? <div className="mt-3"><ProgressBar label={`${Math.round(progress)}% of the funding goal raised`} tone="gold" value={progress} /></div> : null}

      {!accepting ? (
        <p className="mt-6 rounded-2xl bg-cream px-5 py-4 text-sm leading-6 text-ink/70" role="status">
          This drive is {campaign.status.toLowerCase()} and is no longer accepting donations. Explore other drives to keep giving.
        </p>
      ) : (
        <>
          <ol aria-label="Checkout progress" className="mt-7 grid grid-cols-4 gap-2">
            {stepOrder.map((item, index) => {
              const done = index < currentIndex;
              const active = index === currentIndex;
              return (
                <li aria-current={active ? "step" : undefined} className="grid gap-2" key={item}>
                  <span className={`h-1 rounded-full transition-colors duration-500 ${done || active ? "bg-forest" : "bg-forest/10"}`} />
                  <span className={`flex items-center gap-1.5 text-xs font-semibold ${active ? "text-forest" : done ? "text-forest-secondary" : "text-ink/40"}`}>
                    {done ? <Check aria-hidden="true" size={13} /> : <span className="tabular-nums">{index + 1}</span>} {labels[item]}
                  </span>
                </li>
              );
            })}
          </ol>

          {step !== "receipt" ? (
            <p className="mt-5 flex items-center gap-2 rounded-xl border border-gold/40 bg-gold-soft/40 px-4 py-2.5 text-xs font-medium text-forest">
              <LockKeyhole aria-hidden="true" size={14} /> Demo checkout: payments are simulated and no real money is charged.
            </p>
          ) : null}

          {restored && step === "details" ? (
            <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-900" role="status">
              Welcome back — your {draft.mode === "money" ? `${pkr.format(amount)} plan selection` : "in-kind offer"} is ready to finish.
            </p>
          ) : null}

          <div className="mt-6" key={step}>
            <div className="animate-fade-up">
              {step === "amount" ? (
                needsSignIn && !user ? (
                  <div className="rounded-2xl border border-forest/12 bg-cream/60 p-6 text-center">
                    <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-forest text-gold"><LockKeyhole aria-hidden="true" size={20} /></span>
                    <h3 className="mt-4 font-display text-2xl text-forest">Sign in to finish your gift</h3>
                    <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink/65">
                      Your {draft.mode === "money" ? <strong>{pkr.format(amount)}</strong> : "in-kind offer"} choice is saved.
                      We will bring you straight back here to choose a payment method and get your receipt.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <Link className={buttonClassNames("primary", "md")} state={returnState} to="/sign-in">Sign in and continue</Link>
                      <Link className={buttonClassNames("secondary", "md")} state={returnState} to="/sign-up">Create an account</Link>
                    </div>
                      <button className="mt-4 text-sm font-semibold text-forest underline underline-offset-2" onClick={() => setNeedsSignIn(false)} type="button">Change my plans</button>
                  </div>
                ) : (
                  <AmountStep draft={draft} errors={errors} onChange={update} plans={plans} plansLoading={plansLoading} planError={planError} onRetryPlans={() => setPlanReload((current) => current + 1)} />
                )
              ) : null}
              {step === "details" ? <DetailsStep draft={draft} errors={errors} onChange={update} /> : null}
              {step === "confirm" ? (
                <ConfirmStep campaignTitle={campaign.title} draft={draft} plans={plans} onConfirmed={(last4) => void complete(last4)} submitError={submitError} submitting={submitting} />
              ) : null}
              {step === "receipt" && receipt ? (
                <ReceiptView
                  actions={<>
                    <Link className={buttonClassNames("secondary", "sm")} to="/my-giving"><ReceiptText aria-hidden="true" size={15} /> All my receipts</Link>
                    <Button onClick={startAgain} size="sm" type="button">Give again</Button>
                  </>}
                  receipt={receipt}
                />
              ) : null}
            </div>
          </div>

          {step === "amount" && !(needsSignIn && !user) ? (
            <div className="mt-7 flex justify-end">
              <Button onClick={continueFromAmount} size="lg" type="button" variant="gold">Continue <ArrowRight aria-hidden="true" size={17} /></Button>
            </div>
          ) : null}
          {step === "details" ? (
            <div className="mt-7 flex items-center justify-between gap-3">
              <Button onClick={() => goTo("amount")} type="button" variant="subtle"><ArrowLeft aria-hidden="true" size={16} /> Back</Button>
              <Button onClick={continueFromDetails} size="lg" type="button" variant="gold">Continue <ArrowRight aria-hidden="true" size={17} /></Button>
            </div>
          ) : null}
          {step === "confirm" && !submitting ? (
            <div className="mt-5">
              <Button onClick={() => goTo("details")} type="button" variant="subtle"><ArrowLeft aria-hidden="true" size={16} /> Back</Button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
