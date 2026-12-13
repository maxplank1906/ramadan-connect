import { useCallback, useEffect, useState } from "react";
import { CalendarDays, CheckCircle2, HandHeart, Heart, MapPin, Megaphone, Share2, ShieldCheck, Utensils } from "lucide-react";
import { useParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { ConfirmationDialog } from "../../components/ui/ConfirmationDialog";
import { Breadcrumbs } from "../../components/ui/Breadcrumbs";
import { ProgressBar } from "../../components/ui/ProgressBar";
import { SampleBadge } from "../../components/ui/SampleBadge";
import { Loading } from "../../components/ui/Loading";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { CampaignMap } from "../initiatives/components/CampaignMap";
import { buttonClassNames } from "../../components/ui/buttonStyles";
import { NotFoundPage } from "../../pages/NotFoundPage";
import type { CampaignStatus, Campaign } from "./types";
import { getPublishedCampaign, listCampaignUpdates, listRecentSupporters, type CampaignSupporter, type CampaignUpdate } from "../../services/campaignService";
import { DonationCheckout } from "./checkout/DonationCheckout";
import { pkr } from "./checkout/checkoutModel";
import { VolunteerPanel } from "./VolunteerPanel";
import { ReportCampaignButton } from "./ReportCampaignButton";
import { directionsUrl } from "../map/mapCategories";

const statusStyles = {
  Open: "bg-emerald-50 text-emerald-900",
  "Filling fast": "bg-amber-50 text-amber-900",
  Closed: "bg-slate-100 text-slate-700",
  Completed: "bg-forest/10 text-forest",
} satisfies Record<CampaignStatus, string>;

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [supporters, setSupporters] = useState<CampaignSupporter[]>([]);
  const [updates, setUpdates] = useState<CampaignUpdate[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  const [contactDialogOpen, setContactDialogOpen] = useState(false);

  const refreshActivity = useCallback(async (id: string) => {
    const [supporterResult, updateResult] = await Promise.all([listRecentSupporters(id), listCampaignUpdates(id)]);
    setSupporters(supporterResult.data ?? []);
    setUpdates(updateResult.data ?? []);
  }, []);

  useEffect(() => {
    if (!campaignId) { setLoadState("missing"); return; }
    setLoadState("loading");
    let active = true;
    void getPublishedCampaign(campaignId).then((result) => {
      if (!active) return;
      if (result.error) { setLoadError(result.error); setLoadState("error"); return; }
      if (!result.data) { setLoadState("missing"); return; }
      setCampaign(result.data); setLoadState("ready");
      void refreshActivity(result.data.id);
    });
    return () => { active = false; };
  }, [campaignId, refreshActivity]);

  // Scroll to #donation / #volunteer after returning from sign-in.
  useEffect(() => {
    if (loadState !== "ready" || !window.location.hash) return;
    const target = document.getElementById(window.location.hash.slice(1));
    if (target) window.setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 200);
  }, [loadState]);

  async function reloadTotals() {
    if (!campaign) return;
    const result = await getPublishedCampaign(campaign.id);
    if (result.data) setCampaign(result.data);
    void refreshActivity(campaign.id);
  }

  if (loadState === "loading") return <div className="mx-auto max-w-7xl px-5 py-20"><Loading label="Loading campaign..." /></div>;
  if (loadState === "missing") return <NotFoundPage />;
  if (loadState === "error") return <div className="mx-auto max-w-3xl px-5 py-16"><ErrorMessage message={loadError} title="Campaign unavailable" /></div>;
  if (!campaign) return <NotFoundPage />;

  const eventDate = new Intl.DateTimeFormat("en-PK", { dateStyle: "full" }).format(
    new Date(`${campaign.eventDate}T12:00:00`),
  );
  const mealTarget = campaign.targetMeals;
  const mealsDistributed = campaign.confirmedMealsDistributed;
  const mealProgress = mealTarget && mealsDistributed !== null
    ? Math.min(100, Math.round((mealsDistributed / mealTarget) * 100))
    : 0;
  const campaignTitle = campaign.title;

  async function shareCampaign() {
    setShareError("");
    setShareMessage("");
    const shareData = {
      title: campaignTitle,
      text: `View this campaign on Ramadan Connect: ${campaignTitle}`,
      url: window.location.href,
    };

    if (typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        setShareMessage("Campaign link shared.");
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(shareData.url);
      setShareMessage("Campaign link copied to the clipboard.");
    } catch {
      setShareError("Sharing is unavailable in this browser. You can copy the page address from the address bar.");
    }
  }

  return (
    <article className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs items={[{ label: "Home", to: "/" }, { label: "Explore drives", to: "/initiatives" }, { label: campaign.title }]} />
        {campaign.isSample ? <SampleBadge /> : null}
      </div>

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-10">
        <div className="min-w-0">
          <div className="animate-fade-up relative overflow-hidden rounded-3xl bg-forest/10 shadow-lift">
            <img
              alt={campaign.imageAlt}
              className="aspect-[4/3] w-full object-cover sm:aspect-[1.7/1]"
              fetchPriority="high"
              height="900"
              src={campaign.image}
              width="1500"
            />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-forest shadow-sm backdrop-blur">{campaign.category}</span>
            </div>
          </div>

          <header className="mt-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[campaign.status]}`}>
                Campaign status: {campaign.status}
              </span>
            </div>
            <h1 className="mt-4 max-w-4xl font-display text-5xl leading-[1.08] text-forest">{campaign.title}</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-ink/75">{campaign.description}</p>
          </header>

          <dl className="mt-8 grid gap-5 rounded-3xl border border-forest/8 bg-white p-6 text-sm shadow-soft sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-ink/55">Organizer</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2 text-ink">
                {campaign.organizer}
                {campaign.organizerVerified ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-forest-secondary">
                    <ShieldCheck aria-hidden="true" size={15} /> Verified organizer
                  </span>
                ) : null}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink/55">Campaign location</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-ink"><MapPin aria-hidden="true" size={15} />{campaign.location}</dd>
              <dd className="mt-1 text-xs text-ink/55">Published campaign area</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink/55">Date and time</dt>
              <dd className="mt-1 flex items-center gap-1.5 text-ink"><CalendarDays aria-hidden="true" size={15} />{eventDate} · {campaign.eventTime}</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink/55">Campaign status</dt>
              <dd className="mt-1 text-ink">{campaign.status}</dd>
            </div>
          </dl>

          <section aria-labelledby="meal-progress-heading" className="mt-6 rounded-3xl border border-forest/8 bg-white p-7 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-semibold text-forest" id="meal-progress-heading">
                <Utensils aria-hidden="true" size={17} /> Meal distribution progress
              </h2>
            </div>
            {mealTarget !== null && mealsDistributed !== null ? (
              <>
                <p className="mt-4 font-display text-3xl text-forest">
                  {mealsDistributed.toLocaleString()} <span className="text-base text-ink/60">confirmed meals distributed</span>
                </p>
                <p className="mt-1 text-sm text-ink/65">Target: {mealTarget.toLocaleString()} meals</p>
                <div className="mt-5"><ProgressBar label={`${mealProgress}% of meal target distributed`} value={mealProgress} /></div>
              </>
            ) : (
              <p className="mt-3 text-sm leading-6 text-ink/70">Meal targets and distribution do not apply to this campaign type.</p>
            )}
          </section>

          <section aria-labelledby="required-contributions-heading" className="mt-8 grid gap-6 sm:grid-cols-2">
            <div>
              <h2 className="font-display text-2xl text-forest" id="required-contributions-heading">Required contributions</h2>
              <ul className="mt-3 grid gap-2 text-sm leading-6 text-ink/75">
                {campaign.requiredContributions.map((contribution) => <li className="flex gap-2" key={contribution}><CheckCircle2 aria-hidden="true" className="mt-1 shrink-0 text-forest-secondary" size={15} />{contribution}</li>)}
              </ul>
            </div>
            <div>
              <h2 className="font-display text-2xl text-forest">Volunteer requirements</h2>
              <ul className="mt-3 grid gap-2 text-sm leading-6 text-ink/75">
                {campaign.volunteerRequirements.map((requirement) => <li className="flex gap-2" key={requirement}><CheckCircle2 aria-hidden="true" className="mt-1 shrink-0 text-forest-secondary" size={15} />{requirement}</li>)}
              </ul>
            </div>
          </section>
        </div>

        <aside aria-label="Campaign actions" className="rounded-3xl border border-forest/8 bg-white p-6 shadow-lift lg:sticky lg:top-24">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Take part</p>
          <h2 className="mt-2 font-display text-2xl text-forest">Choose how to help</h2>
          <div className="mt-5 grid gap-2.5">
            <a className={buttonClassNames("gold", "md")} href="#donation"><HandHeart aria-hidden="true" size={17} />Donate</a>
            <a className={buttonClassNames("primary", "md")} href="#volunteer">Volunteer</a>
            <Button onClick={shareCampaign} type="button" variant="secondary"><Share2 aria-hidden="true" size={17} />Share campaign</Button>
            <Button onClick={() => setContactDialogOpen(true)} type="button" variant="secondary">Contact organizer</Button>
            <a className={buttonClassNames("subtle", "md")} href="#campaign-location-map"><MapPin aria-hidden="true" size={17} />View location on map</a>
            {campaign.coordinates ? <a className={buttonClassNames("subtle", "md")} href={directionsUrl(campaign.coordinates[0], campaign.coordinates[1])} rel="noopener noreferrer" target="_blank">Get directions</a> : null}
          </div>
          {shareMessage ? <p aria-live="polite" className="mt-3 text-sm text-forest" role="status">{shareMessage}</p> : null}
          {shareError ? <div className="mt-3"><ErrorMessage message={shareError} title="Unable to share" /></div> : null}
          <p className="mt-4 border-t border-forest/10 pt-4 text-xs leading-5 text-ink/55">
            Coordination actions require an authenticated account and are recorded according to the campaign's moderation state.
          </p>
          <div className="mt-3"><ReportCampaignButton campaignId={campaign.id} campaignTitle={campaign.title} /></div>
        </aside>
      </div>

      <div className="mt-10 grid gap-6 xl:grid-cols-2">
        <DonationCheckout campaign={campaign} onCompleted={() => void reloadTotals()} />
        <VolunteerPanel campaign={campaign} />
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-labelledby="updates-heading" className="rounded-3xl border border-forest/8 bg-white p-7 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-2xl text-forest" id="updates-heading"><Megaphone aria-hidden="true" className="text-ember" size={20} /> Updates from the organizer</h2>
          {updates.length ? (
            <ol className="mt-5 grid gap-5 border-l border-forest/12 pl-5">
              {updates.map((update) => (
                <li className="relative" key={update.id}>
                  <span aria-hidden="true" className="absolute -left-[1.6rem] top-1.5 size-2.5 rotate-45 bg-gold" />
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">{new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" }).format(new Date(update.created_at))}</p>
                  <h3 className="mt-1 font-semibold text-forest">{update.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-ink/70">{update.message}</p>
                </li>
              ))}
            </ol>
          ) : <p className="mt-4 text-sm text-ink/60">The organizer has not posted updates yet.</p>}
        </section>
        <section aria-labelledby="supporters-heading" className="rounded-3xl border border-forest/8 bg-white p-7 shadow-soft">
          <h2 className="flex items-center gap-2 font-display text-2xl text-forest" id="supporters-heading"><Heart aria-hidden="true" className="text-ember" size={20} /> Recent supporters</h2>
          <p className="mt-1 text-sm text-ink/55">{campaign.donationCount.toLocaleString()} {campaign.donationCount === 1 ? "gift" : "gifts"} so far</p>
          {supporters.length ? (
            <ul className="mt-5 grid gap-3">
              {supporters.map((supporter) => (
                <li className="flex items-start gap-3" key={supporter.id}>
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-gold-soft text-sm font-semibold text-forest">
                    {supporter.is_anonymous || !supporter.display_name ? "♥" : supporter.display_name.charAt(0)}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="flex justify-between gap-3">
                      <strong className="text-forest">{supporter.is_anonymous || !supporter.display_name ? "Anonymous supporter" : supporter.display_name}</strong>
                      <span className="shrink-0 font-semibold text-ink/70">{pkr.format(supporter.amount_pkr)}</span>
                    </span>
                    {supporter.donor_message ? <span className="mt-0.5 block text-ink/60">“{supporter.donor_message}”</span> : null}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-4 text-sm text-ink/60">Be the first to support this drive.</p>}
        </section>
      </div>

      <section aria-labelledby="campaign-location-heading" className="mt-10" id="campaign-location-map">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Location</p>
            <h2 className="mt-2 font-display text-2xl text-forest sm:text-3xl" id="campaign-location-heading">View campaign area on map</h2>
          </div>
          <p className="text-sm text-ink/60">{campaign.location} · published campaign area</p>
        </div>
        {campaign.coordinates ? (
          <CampaignMap campaigns={[campaign]} center={campaign.coordinates} zoom={11} />
        ) : (
          <p className="rounded-2xl border border-forest/10 bg-white px-5 py-4 text-sm text-ink/70">A public map location has not been provided for this campaign.</p>
        )}
      </section>

      <ConfirmationDialog
        confirmLabel="Close"
        description={campaign.approvedContactMethod
          ? `This campaign has an approved contact method: ${campaign.approvedContactMethod.label}.`
          : "No approved organizer contact method is configured for this campaign. To protect privacy, no personal contact details are displayed."}
        onClose={() => setContactDialogOpen(false)}
        onConfirm={() => setContactDialogOpen(false)}
        open={contactDialogOpen}
        showCancel={false}
        title="Contact organizer"
      >
        {campaign.approvedContactMethod ? (
          <a className="mt-4 inline-flex text-sm font-semibold text-forest underline underline-offset-2" href={campaign.approvedContactMethod.href}>
            {campaign.approvedContactMethod.label}
          </a>
        ) : null}
      </ConfirmationDialog>
    </article>
  );
}
