import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CalendarClock, HandHeart, Heart, ReceiptText } from "lucide-react";
import { Link, useParams } from "react-router";
import { PageHero } from "../../components/ui/PageHero";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Loading } from "../../components/ui/Loading";
import { useAuth } from "../auth/AuthProvider";
import { getMyReceipt, listMyGiving, type GivingReceipt } from "../../services/contributionService";
import { formatShiftWindow, listMyVolunteerApplications, type MyVolunteerApplication } from "../../services/volunteerService";
import { inKindLabels, paymentMethodLabels } from "../../services/contributionService";
import { pkr } from "../campaigns/checkout/checkoutModel";
import { ReceiptView } from "../campaigns/checkout/ReceiptView";

function ReceiptSummary({ receipt }: { receipt: GivingReceipt }) {
  const title = receipt.kind === "money" ? pkr.format(receipt.amountPkr) : inKindLabels[receipt.offerType];
  const summary = receipt.kind === "money"
    ? `${receipt.items.length ? receipt.items.map((item) => `${item.quantity} × ${item.planName}`).join(", ") : receipt.paymentMethod ? paymentMethodLabels[receipt.paymentMethod] : "Donation"} · ${receipt.status === "received" ? "Confirmed (simulated)" : receipt.status}`
    : receipt.description;
  const date = new Intl.DateTimeFormat("en-PK", { dateStyle: "medium", timeZone: "Asia/Karachi" }).format(new Date(receipt.createdAt));
  return (
    <li className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-soft">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold-soft text-forest"><ReceiptText aria-hidden="true" size={18} /></span>
        <div className="min-w-0">
          <p className="font-semibold text-forest">{title}</p>
          <p className="mt-0.5 truncate text-sm text-ink/65">{receipt.campaignTitle}</p>
          <p className="mt-1 text-xs text-ink/50">Ref {receipt.referenceCode} · {date}</p>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <p className="hidden max-w-44 text-right text-xs text-ink/55 sm:block">{summary}</p>
        <Link aria-label={`Open receipt ${receipt.referenceCode}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-forest/15 px-4 text-sm font-semibold text-forest hover:bg-cream" to={`/receipts/${encodeURIComponent(receipt.referenceCode)}`}>
          View <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </div>
    </li>
  );
}

export function MyGivingPage() {
  const { user } = useAuth();
  const [receipts, setReceipts] = useState<GivingReceipt[] | null>(null);
  const [applications, setApplications] = useState<MyVolunteerApplication[]>([]);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) return;
    const [giving, volunteer] = await Promise.all([listMyGiving(user.id), listMyVolunteerApplications(user.id)]);
    if (giving.error) { setError(giving.error); return; }
    if (volunteer.error) { setError(volunteer.error); return; }
    setError("");
    setReceipts(giving.data ?? []);
    setApplications((volunteer.data ?? []).filter((item) => item.status !== "withdrawn"));
  }, [user]);

  useEffect(() => { void refresh(); }, [refresh]);

  return (
    <>
      <PageHero eyebrow="Your account" title="My giving" description="Your donation receipts, in-kind offers and volunteer applications in one place." crumbs={[{ label: "Home", to: "/" }, { label: "My giving" }]} />
      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {error ? <div className="mb-6 grid gap-3"><ErrorMessage message={error} title="Your activity could not be loaded" /><Button className="w-fit" onClick={() => void refresh()} type="button" variant="secondary">Try again</Button></div> : null}
        {receipts === null && !error ? <Loading label="Loading your receipts..." /> : null}
        {receipts?.length ? (
          <section aria-labelledby="receipt-list-heading">
            <h2 className="mb-4 font-display text-2xl text-forest" id="receipt-list-heading">Receipts and offers</h2>
            <ul className="grid gap-3">{receipts.map((receipt) => <ReceiptSummary key={receipt.id} receipt={receipt} />)}</ul>
          </section>
        ) : null}
        {receipts?.length === 0 && !error ? (
          <EmptyState
            actions={<Link className="inline-flex min-h-11 items-center rounded-full bg-forest px-5 text-sm font-semibold text-white" to="/initiatives?intent=donate">Explore live drives</Link>}
            description="When you donate or offer items, your reference and receipt will appear here."
            icon={Heart}
            title="No contributions yet"
          />
        ) : null}

        <section aria-labelledby="applications-heading" className="mt-10">
          <h2 className="mb-4 flex items-center gap-2 font-display text-2xl text-forest" id="applications-heading"><HandHeart aria-hidden="true" size={20} /> Volunteer applications</h2>
          {applications.length ? (
            <ul className="grid gap-3">
              {applications.map((application) => (
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/10 bg-white p-5 shadow-soft" key={application.id}>
                  <div>
                    <p className="font-semibold text-forest">{application.opportunityTitle}</p>
                    <p className="mt-1 text-sm text-ink/65">{application.campaignTitle}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-ink/55"><CalendarClock aria-hidden="true" size={13} /> {formatShiftWindow(application.startsAt, application.endsAt)} PKT</p>
                  </div>
                  <span className="rounded-full bg-cream px-3 py-1 text-xs font-semibold capitalize text-forest">{application.status}</span>
                </li>
              ))}
            </ul>
          ) : <p className="rounded-2xl border border-dashed border-forest/15 bg-white px-5 py-4 text-sm text-ink/60">No active volunteer applications.</p>}
        </section>
      </main>
    </>
  );
}

export function ReceiptPage() {
  const { user } = useAuth();
  const { reference: routeReference } = useParams();
  const reference = routeReference ? decodeURIComponent(routeReference) : "";
  const [receipt, setReceipt] = useState<GivingReceipt | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!user || !reference) { setStatus("missing"); return; }
    void getMyReceipt(user.id, reference).then((result) => {
      if (!active) return;
      if (result.error) { setError(result.error); setStatus("error"); return; }
      if (!result.data) { setStatus("missing"); return; }
      setReceipt(result.data);
      setStatus("ready");
    });
    return () => { active = false; };
  }, [user, reference]);

  return (
    <>
      <PageHero eyebrow="Your account" title="Receipt" description="A private record of your gift to the community." crumbs={[{ label: "Home", to: "/" }, { label: "My giving", to: "/my-giving" }, { label: "Receipt" }]} />
      <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8 sm:py-14">
        {status === "loading" ? <Loading label="Loading receipt..." /> : null}
        {status === "error" ? <ErrorMessage message={error} title="Receipt unavailable" /> : null}
        {status === "missing" ? <EmptyState actions={<Link className="font-semibold text-forest underline underline-offset-2" to="/my-giving">Back to My giving</Link>} description="We could not find a receipt for this reference in your account." icon={ReceiptText} title="Receipt not found" /> : null}
        {status === "ready" && receipt ? <ReceiptView actions={<Link className="rounded-full px-3 py-1.5 text-sm font-semibold text-forest hover:bg-forest/6" to="/my-giving">All my giving</Link>} receipt={receipt} /> : null}
      </main>
    </>
  );
}
