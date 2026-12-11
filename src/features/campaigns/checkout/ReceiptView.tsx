import { CheckCircle2, Printer } from "lucide-react";
import type { ReactNode } from "react";
import { inKindLabels, paymentMethodLabels, type GivingReceipt } from "../../../services/contributionService";
import { pkr } from "./checkoutModel";

interface ReceiptViewProps {
  receipt: GivingReceipt;
  actions?: ReactNode;
}

function Row({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-6 py-2.5 text-sm">
      <dt className="text-ink/60">{label}</dt>
      <dd className="text-right font-semibold text-forest">{value}</dd>
    </div>
  );
}

export function ReceiptView({ actions, receipt }: ReceiptViewProps) {
  const issued = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Karachi" }).format(new Date(receipt.createdAt));
  const isMoney = receipt.kind === "money";

  return (
    <div className="receipt-print overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-soft">
      <div className="lantern-glow relative px-6 py-6 text-cream">
        <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.14]" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-gold">
              <CheckCircle2 aria-hidden="true" size={15} /> {isMoney ? "Donation receipt" : "In-kind offer received"}
            </p>
            <p className="mt-3 font-display text-4xl text-white">{isMoney ? pkr.format(receipt.amountPkr) : inKindLabels[receipt.offerType]}</p>
            <p className="mt-1 text-sm text-cream/75">{receipt.campaignTitle}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.14em] text-cream/60">Reference</p>
            <p className="mt-1 font-mono text-base font-semibold text-gold" data-testid="receipt-reference">{receipt.referenceCode}</p>
          </div>
        </div>
      </div>
      <dl className="divide-y divide-forest/8 px-6">
        {receipt.organizationName ? <Row label="Organizer" value={receipt.organizationName} /> : null}
        <Row label="Date" value={issued} />
        {isMoney ? (
          <>
            <Row label="Method" value={`${receipt.paymentMethod ? paymentMethodLabels[receipt.paymentMethod] : "—"}${receipt.paymentLast4 ? ` ···· ${receipt.paymentLast4}` : ""}`} />
            <Row label="Shown as" value={receipt.isAnonymous ? "Anonymous supporter" : "Your first name and initial"} />
            {receipt.items.length ? (
              <Row
                label="Plans"
                value={<span className="grid gap-1">{receipt.items.map((item) => (
                  <span key={`${item.planName}-${item.unitPricePkr}`}>{item.quantity} × {item.planName} · {pkr.format(item.unitPricePkr * item.quantity)}</span>
                ))}</span>}
              />
            ) : null}
            {receipt.message ? <Row label="Your message" value={`“${receipt.message}”`} /> : null}
            <Row label="Status" value={receipt.status === "received" ? "Confirmed (simulated)" : receipt.status} />
          </>
        ) : (
          <>
            <Row label="Items" value={receipt.description} />
            {receipt.quantity ? <Row label="Quantity" value={receipt.quantity} /> : null}
            {receipt.availability ? <Row label="Availability" value={receipt.availability} /> : null}
            <Row label="Status" value={receipt.status === "submitted" ? "Sent to organizer" : receipt.status.replace(/_/g, " ")} />
          </>
        )}
      </dl>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/8 bg-cream/50 px-6 py-4 print:hidden">
        <p className="text-xs text-ink/55">{isMoney ? "Demo checkout — no real money was charged." : "The organizer will contact you to arrange pickup."}</p>
        <div className="flex flex-wrap gap-2">
          <button className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-forest hover:bg-forest/6" onClick={() => window.print()} type="button">
            <Printer aria-hidden="true" size={15} /> Print
          </button>
          {actions}
        </div>
      </div>
    </div>
  );
}
