import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAuth } from "../auth/AuthProvider";
import { submitDonationOffer, submitInKindContribution } from "../../services/contributionService";
import { Input } from "../../components/ui/Input";
import { ConfirmationDialog } from "../../components/ui/ConfirmationDialog";
import type { DemoCampaign } from "./demoCampaigns";

const pledgeSchema = z.object({
  contributionType: z.enum(["monetary", "meals", "food", "groceries", "other"]),
  amount: z.string().optional(),
  meals: z.string().optional(),
  details: z.string().max(180, "Keep the description under 180 characters.").optional(),
  note: z.string().max(180, "Keep the note under 180 characters.").optional(),
}).superRefine((values, context) => {
  if (values.contributionType === "monetary") {
    const amount = Number(values.amount);
    if (!values.amount?.trim() || !Number.isFinite(amount) || amount <= 0) {
      context.addIssue({ code: "custom", message: "Enter an amount greater than zero.", path: ["amount"] });
    }
  }
  if (values.contributionType === "meals") {
    const meals = Number(values.meals);
    if (!values.meals?.trim() || !Number.isInteger(meals) || meals <= 0) {
      context.addIssue({ code: "custom", message: "Enter a whole number of meals greater than zero.", path: ["meals"] });
    }
  }
  if (["food", "groceries", "other"].includes(values.contributionType) && !values.details?.trim()) {
    context.addIssue({ code: "custom", message: "Describe the contribution you are offering.", path: ["details"] });
  }
});

type PledgeValues = z.infer<typeof pledgeSchema>;
type ContributionType = PledgeValues["contributionType"];

const contributionOptions: { value: ContributionType; label: string; description: string }[] = [
  { value: "monetary", label: "Monetary pledge", description: "An expression of intent, not a payment." },
  { value: "meals", label: "Sponsor meals", description: "Suggest a number of meals to sponsor." },
  { value: "food", label: "Food donation", description: "Describe food items and quantity." },
  { value: "groceries", label: "Grocery donation", description: "Describe grocery items and quantity." },
  { value: "other", label: "Other approved contribution", description: "Describe an item for organizer review." },
];

interface DonationPanelProps {
  campaign: DemoCampaign;
  isDemo?: boolean;
}

export function DonationPanel({ campaign, isDemo = false }: DonationPanelProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [pendingSummary, setPendingSummary] = useState("");
  const [previewStatus, setPreviewStatus] = useState("");
  const { user } = useAuth();
  const form = useForm<PledgeValues>({
    resolver: zodResolver(pledgeSchema),
    defaultValues: { contributionType: "monetary", amount: "", meals: "", details: "", note: "" },
  });
  const contributionType = form.watch("contributionType");
  const currency = new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: campaign.currency,
    maximumFractionDigits: 0,
  });
  const remainingTarget = Math.max(0, campaign.amountTarget - campaign.amountReceived);

  function reviewPledge(values: PledgeValues) {
    const option = contributionOptions.find((item) => item.value === values.contributionType);
    if (values.contributionType === "monetary") {
      setPendingSummary(`${currency.format(Number(values.amount))} monetary pledge`);
    } else if (values.contributionType === "meals") {
      setPendingSummary(`${Number(values.meals).toLocaleString()} meal sponsorship`);
    } else {
      setPendingSummary(option?.label ?? "Contribution");
    }
    setDialogOpen(true);
  }

  async function confirmPreview() {
    if (isDemo) {
      setPreviewStatus("This is a demo campaign. No contribution was submitted.");
      setDialogOpen(false);
      return;
    }
    if (!user) {
      setPreviewStatus("Sign in to submit a contribution offer.");
      setDialogOpen(false);
      return;
    }
    const values = form.getValues();
    let result;
    if (values.contributionType === "monetary") {
      result = await submitDonationOffer({ campaignId: campaign.id, donorUserId: user.id, amountPkr: Number(values.amount), note: values.note });
    } else {
      const offerType = values.contributionType === "groceries" ? "grocery" : values.contributionType === "other" ? "goods" : "food";
      result = await submitInKindContribution({ campaignId: campaign.id, contributorUserId: user.id, offerType, description: values.details ?? pendingSummary, quantity: values.meals ? `${values.meals} meals` : undefined, privateContact: values.note });
    }
    if (result.error) setPreviewStatus(result.error);
    else setPreviewStatus("Your contribution offer was submitted for coordination.");
    setDialogOpen(false);
    form.reset();
  }

  return (
    <section aria-labelledby="donation-heading" className="rounded-lg border border-forest/15 bg-white p-5 shadow-[0_8px_24px_rgba(18,61,50,0.05)] sm:p-7" id="donation">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Contribute</p>
          <h2 className="mt-2 font-display text-2xl text-forest sm:text-3xl" id="donation-heading">Donate or pledge</h2>
        </div>
      </div>

      <dl className="mt-6 grid grid-cols-1 divide-y divide-forest/10 border-y border-forest/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="py-3 sm:px-3 sm:first:pl-0">
          <dt className="text-xs font-semibold text-ink/60">Amount pledged</dt>
          <dd className="mt-1 font-display text-xl text-forest">{currency.format(campaign.amountPledged)}</dd>
          <dd className="mt-1 text-[11px] leading-4 text-ink/55">Intent, not money received</dd>
        </div>
        <div className="py-3 sm:px-3">
          <dt className="text-xs font-semibold text-ink/60">Amount received</dt>
          <dd className="mt-1 font-display text-xl text-forest">{currency.format(campaign.amountReceived)}</dd>
          <dd className="mt-1 text-[11px] leading-4 text-ink/55">Illustrative received total</dd>
        </div>
        <div className="py-3 sm:pl-3">
          <dt className="text-xs font-semibold text-ink/60">Remaining target</dt>
          <dd className="mt-1 font-display text-xl text-forest">{currency.format(remainingTarget)}</dd>
          <dd className="mt-1 text-[11px] leading-4 text-ink/55">Target minus amount received</dd>
        </div>
      </dl>

      <p className="mt-4 rounded-md bg-cream px-4 py-3 text-sm leading-6 text-ink/70">
Contribution offers coordinate support only. This page does not collect payments or issue receipts.
      </p>

      {previewStatus ? (
        <p aria-live="polite" className="mt-4 rounded-md border border-forest/20 bg-emerald-50 px-4 py-3 text-sm leading-6 text-forest" role="status">
          {previewStatus}
        </p>
      ) : null}

      <form className="mt-6 grid gap-5" noValidate onSubmit={form.handleSubmit(reviewPledge)}>
        <fieldset>
          <legend className="mb-3 text-sm font-semibold text-ink">Choose a contribution type</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {contributionOptions.map((option) => (
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-forest-secondary ${contributionType === option.value ? "border-forest bg-cream" : "border-forest/15 hover:border-forest/35"}`}
                key={option.value}
              >
                <input className="mt-1 accent-forest" type="radio" value={option.value} {...form.register("contributionType")} />
                <span>
                  <span className="block text-sm font-semibold text-forest">{option.label}</span>
                  <span className="mt-1 block text-xs leading-5 text-ink/60">{option.description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {contributionType === "monetary" ? (
          <Input
            error={form.formState.errors.amount?.message}
            helpText="No payment is processed. This records a coordination offer only."
            label={`Pledge amount (${campaign.currency})`}
            min="1"
            required
            step="1"
            type="number"
            {...form.register("amount")}
          />
        ) : null}

        {contributionType === "meals" ? (
          <Input
            error={form.formState.errors.meals?.message}
            label="Number of meals to sponsor"
            min="1"
            required
            step="1"
            type="number"
            {...form.register("meals")}
          />
        ) : null}

        {["food", "groceries", "other"].includes(contributionType) ? (
          <Input
            error={form.formState.errors.details?.message}
            helpText={contributionType === "other" ? "Other contributions require organizer approval in a live workflow." : "Include item type and approximate quantity; do not include sensitive personal information."}
            label={contributionType === "food" ? "Food items and quantity" : contributionType === "groceries" ? "Grocery items and quantity" : "Describe the other contribution"}
            maxLength={180}
            required
            type="text"
            {...form.register("details")}
          />
        ) : null}

        <Input
          error={form.formState.errors.note?.message}
          helpText="Optional. This note remains in the current page only."
          label="Short note (optional)"
          maxLength={180}
          type="text"
          {...form.register("note")}
        />

        <button className="inline-flex min-h-11 w-fit items-center justify-center rounded-md bg-forest px-5 text-sm font-semibold text-white transition-colors hover:bg-forest-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-secondary" type="submit">
          Submit contribution offer
        </button>
      </form>

      <ConfirmationDialog
        confirmLabel="Submit offer"
        description={`Review: ${pendingSummary}. Confirming submits a non-payment coordination offer to the organizer.`}
        onClose={() => setDialogOpen(false)}
        onConfirm={confirmPreview}
        open={dialogOpen}
        title="Review contribution intent"
      />
    </section>
  );
}
