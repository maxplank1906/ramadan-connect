import { useState } from "react";
import { Flag } from "lucide-react";
import { Link } from "react-router";
import { ConfirmationDialog } from "../../components/ui/ConfirmationDialog";
import { useAuth } from "../auth/AuthProvider";
import { reportCampaign } from "../../services/reportService";

export function ReportCampaignButton({ campaignId, campaignTitle }: { campaignId: string; campaignTitle: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function submit() {
    if (!user || busy) return;
    setBusy(true); setError("");
    const result = await reportCampaign(user.id, campaignId, reason);
    setBusy(false);
    if (result.error) { setError(result.error); return; }
    setSent(true); setOpen(false); setReason("");
  }

  if (sent) return <p className="text-xs text-forest" role="status">Thank you — administrators will review your report.</p>;

  return (
    <>
      <button className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink/60 underline underline-offset-2 hover:text-red-800" onClick={() => setOpen(true)} type="button">
        <Flag aria-hidden="true" size={13} /> Report a concern about this drive
      </button>
      <ConfirmationDialog
        confirmLabel={busy ? "Sending..." : "Send report"}
        description={`Tell administrators what is wrong with "${campaignTitle}". Reports are private and only visible to administrators.`}
        onClose={() => { setOpen(false); setError(""); }}
        onConfirm={() => void submit()}
        open={open}
        showCancel
        title="Report this drive"
      >
        {user ? (
          <label className="mt-4 block text-sm font-semibold text-ink">What is the concern?
            <textarea className="mt-2 min-h-24 w-full rounded-md border border-forest/20 px-3 py-2 text-sm font-normal" maxLength={1000} onChange={(event) => setReason(event.target.value)} value={reason} />
          </label>
        ) : (
          <p className="mt-4 text-sm text-ink/70"><Link className="font-semibold text-forest underline" to="/sign-in">Sign in</Link> to send a report, so administrators can follow up.</p>
        )}
        {error ? <p className="mt-2 text-sm text-red-800" role="alert">{error}</p> : null}
      </ConfirmationDialog>
    </>
  );
}
