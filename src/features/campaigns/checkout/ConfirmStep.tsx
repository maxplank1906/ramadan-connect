import { useEffect, useRef, useState } from "react";
import { Loader2, ShieldCheck, Smartphone } from "lucide-react";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { inKindLabels, paymentMethodLabels, type DonationPlan } from "../../../services/contributionService";
import { chosenAmount, luhnValid, pkr, selectedPlanLines, type CheckoutDraft } from "./checkoutModel";

interface ConfirmStepProps {
  campaignTitle: string;
  draft: CheckoutDraft;
  plans: DonationPlan[];
  submitting: boolean;
  submitError: string;
  /** Called once the simulated confirmation succeeds. */
  onConfirmed: (last4?: string) => void;
}

type Phase = "form" | "waiting";

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5 text-sm">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right font-semibold text-forest">{value}</dd>
    </div>
  );
}

export function ConfirmStep({ campaignTitle, draft, plans, onConfirmed, submitError, submitting }: ConfirmStepProps) {
  const amount = chosenAmount(draft, plans);
  const planLines = selectedPlanLines(draft, plans);
  const [phase, setPhase] = useState<Phase>("form");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [wallet, setWallet] = useState("");
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvc: "" });
  const [bank, setBank] = useState({ transactionId: "", confirmed: false });
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { if (submitError) setPhase("form"); }, [submitError]);

  function simulate(delay: number, last4?: string) {
    setPhase("waiting");
    timer.current = window.setTimeout(() => onConfirmed(last4), delay);
  }

  function confirmWallet() {
    const digits = wallet.replace(/\D/g, "");
    if (!/^03\d{9}$/.test(digits)) {
      setErrors({ wallet: "Enter an 11-digit mobile account number starting with 03." });
      return;
    }
    setErrors({});
    simulate(2600, digits.slice(-4));
  }

  function confirmCard() {
    const next: Record<string, string> = {};
    if (card.name.trim().length < 3) next.name = "Enter the name on the card.";
    if (!luhnValid(card.number)) next.number = "Enter a valid card number. For this demo you can use 4242 4242 4242 4242.";
    const match = card.expiry.match(/^(\d{2})\s*\/\s*(\d{2})$/);
    const month = match ? Number(match[1]) : 0;
    const year = match ? 2000 + Number(match[2]) : 0;
    const now = new Date();
    if (!match || month < 1 || month > 12 || year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
      next.expiry = "Enter a future expiry date as MM/YY.";
    }
    if (!/^\d{3,4}$/.test(card.cvc)) next.cvc = "Enter the 3 or 4 digit security code.";
    setErrors(next);
    if (Object.keys(next).length) return;
    simulate(1800, card.number.replace(/\D/g, "").slice(-4));
  }

  function confirmBank() {
    const next: Record<string, string> = {};
    if (bank.transactionId.trim().length < 6) next.transactionId = "Enter the transaction ID from your bank app (at least 6 characters).";
    if (!bank.confirmed) next.confirmed = "Confirm that you have made the transfer.";
    setErrors(next);
    if (Object.keys(next).length) return;
    simulate(1200);
  }

  const busy = phase === "waiting" || submitting;

  return (
    <div className="grid gap-6">
      <dl className="divide-y divide-forest/8 rounded-2xl border border-forest/10 bg-cream/50 px-5">
        <SummaryRow label="Drive" value={campaignTitle} />
        {draft.mode === "money" ? (
          <>
            {planLines.map(({ plan, quantity }) => (
              <SummaryRow key={plan.id} label={`${quantity} × ${plan.name}`} value={pkr.format(plan.price_pkr * quantity)} />
            ))}
            <SummaryRow label="Total pledge" value={pkr.format(amount)} />
            <SummaryRow label="Method" value={draft.method ? paymentMethodLabels[draft.method] : "—"} />
            <SummaryRow label="Shown as" value={draft.anonymous ? "Anonymous supporter" : "Your first name and initial"} />
          </>
        ) : (
          <>
            <SummaryRow label="Offer" value={inKindLabels[draft.offerType]} />
            <SummaryRow label="Items" value={draft.itemDescription} />
            {draft.quantity ? <SummaryRow label="Quantity" value={draft.quantity} /> : null}
            <SummaryRow label="Availability" value={draft.availability} />
          </>
        )}
      </dl>

      {submitError ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{submitError}</p> : null}

      {draft.mode === "in_kind" ? (
        <Button disabled={busy} onClick={() => onConfirmed()} size="lg" type="button" variant="gold">
          {submitting ? <Loader2 aria-hidden="true" className="animate-spin" size={18} /> : null}
          {submitting ? "Sending your offer..." : "Send offer to the organizer"}
        </Button>
      ) : phase === "waiting" || submitting ? (
        <div aria-live="polite" className="flex flex-col items-center gap-3 rounded-2xl border border-forest/10 bg-white px-6 py-8 text-center" role="status">
          <span className="relative flex size-14 items-center justify-center rounded-full bg-gold-soft text-forest">
            {draft.method === "jazzcash" || draft.method === "easypaisa" ? <Smartphone aria-hidden="true" size={24} /> : <ShieldCheck aria-hidden="true" size={24} />}
            <Loader2 aria-hidden="true" className="absolute -inset-1 size-16 animate-spin text-gold" strokeWidth={1.2} />
          </span>
          <p className="font-display text-xl text-forest">
            {draft.method === "jazzcash" || draft.method === "easypaisa"
              ? `Approve ${pkr.format(amount)} in your ${paymentMethodLabels[draft.method]} app`
              : draft.method === "card" ? "Authorising with your bank..." : "Matching your transfer..."}
          </p>
          <p className="max-w-sm text-sm text-ink/60">This is a simulated confirmation. It completes automatically in a moment.</p>
        </div>
      ) : draft.method === "jazzcash" || draft.method === "easypaisa" ? (
        <div className="grid gap-4">
          <Input
            autoComplete="tel"
            error={errors.wallet}
            inputMode="numeric"
            label={`${paymentMethodLabels[draft.method]} mobile account`}
            maxLength={13}
            onChange={(event) => setWallet(event.target.value)}
            placeholder="03XX XXXXXXX"
            required
            value={wallet}
          />
          <Button onClick={confirmWallet} size="lg" type="button" variant="gold">Send approval request · {pkr.format(amount)}</Button>
        </div>
      ) : draft.method === "card" ? (
        <div className="grid gap-4">
          <Input autoComplete="cc-name" error={errors.name} label="Name on card" onChange={(event) => setCard({ ...card, name: event.target.value })} required value={card.name} />
          <Input
            autoComplete="cc-number"
            error={errors.number}
            inputMode="numeric"
            label="Card number"
            maxLength={23}
            onChange={(event) => setCard({ ...card, number: event.target.value.replace(/[^\d ]/g, "") })}
            placeholder="4242 4242 4242 4242"
            required
            value={card.number}
          />
          <div className="grid grid-cols-2 gap-4">
            <Input autoComplete="cc-exp" error={errors.expiry} label="Expiry (MM/YY)" maxLength={5} onChange={(event) => setCard({ ...card, expiry: event.target.value })} placeholder="08/29" required value={card.expiry} />
            <Input autoComplete="cc-csc" error={errors.cvc} inputMode="numeric" label="Security code" maxLength={4} onChange={(event) => setCard({ ...card, cvc: event.target.value.replace(/\D/g, "") })} placeholder="123" required type="password" value={card.cvc} />
          </div>
          <p className="text-xs text-ink/55">Card details stay in your browser. Only the last four digits are saved on your receipt.</p>
          <Button onClick={confirmCard} size="lg" type="button" variant="gold">Pay {pkr.format(amount)}</Button>
        </div>
      ) : (
        <div className="grid gap-4">
          <dl className="grid gap-1 rounded-2xl border border-dashed border-forest/25 bg-white p-5 text-sm">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.14em] text-ember">Sample account · do not send real money</p>
            <div className="flex justify-between gap-4"><dt className="text-ink/60">Account title</dt><dd className="font-semibold text-forest">Ramadan Connect Sample Escrow</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink/60">IBAN</dt><dd className="font-mono font-semibold text-forest">PK00 SAMP 0000 0000 0000 0000</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-ink/60">Amount</dt><dd className="font-semibold text-forest">{pkr.format(amount)}</dd></div>
          </dl>
          <Input error={errors.transactionId} label="Transaction ID from your bank app" onChange={(event) => setBank({ ...bank, transactionId: event.target.value })} placeholder="e.g. FT2702151234" required value={bank.transactionId} />
          <label className="flex items-start gap-3 text-sm text-ink/75">
            <input checked={bank.confirmed} className="mt-0.5 size-4 accent-forest" onChange={(event) => setBank({ ...bank, confirmed: event.target.checked })} type="checkbox" />
            I have transferred {pkr.format(amount)} to the account above.
          </label>
          {errors.confirmed ? <p className="-mt-2 text-sm font-medium text-red-800" role="alert">{errors.confirmed}</p> : null}
          <Button onClick={confirmBank} size="lg" type="button" variant="gold">Confirm transfer</Button>
        </div>
      )}
    </div>
  );
}
