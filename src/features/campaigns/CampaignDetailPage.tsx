import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Share2,
  ShieldCheck,
  Utensils,
} from "lucide-react";
import { Link, useParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { ConfirmationDialog } from "../../components/ui/ConfirmationDialog";
import { DemoBadge } from "../../components/ui/DemoBadge";
import { Loading } from "../../components/ui/Loading";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { CampaignMap } from "../initiatives/components/CampaignMap";
import { buttonClassNames } from "../../components/ui/buttonStyles";
import { NotFoundPage } from "../../pages/NotFoundPage";
import { demoCampaigns, type CampaignStatus, type DemoCampaign } from "./demoCampaigns";
import { getPublishedCampaign } from "../../services/campaignService";
import { DonationPanel } from "./DonationPanel";
import { VolunteerPanel } from "./VolunteerPanel";

const statusStyles = {
  Open: "bg-emerald-50 text-emerald-900",
  "Filling fast": "bg-amber-50 text-amber-900",
  Closed: "bg-slate-100 text-slate-700",
  Completed: "bg-forest/10 text-forest",
} satisfies Record<CampaignStatus, string>;

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const [campaign, setCampaign] = useState<DemoCampaign | null>(null);
  const [isDemoPreview, setIsDemoPreview] = useState(false);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "missing" | "error">("loading");
  const [loadError, setLoadError] = useState("");
  const [shareMessage, setShareMessage] = useState("");
  const [shareError, setShareError] = useState("");
  const [contactDialogOpen, setContactDialogOpen] = useState(false);

  useEffect(() => {
    if (!campaignId) { setLoadState("missing"); return; }
    const matchedDemo = demoCampaigns.find((item) => item.isPublished && (item.id === campaignId || item.slug === campaignId));
    if (matchedDemo) {
      setCampaign(matchedDemo);
      setIsDemoPreview(true);
      setLoadState("ready");
      return;
    }
    setIsDemoPreview(false);
    setLoadState("loading");
    let active = true;
    void getPublishedCampaign(campaignId).then((result) => {
      if (!active) return;
      if (result.error) { setLoadError(result.error); setLoadState("error"); return; }
      if (!result.data) { setLoadState("missing"); return; }
      setCampaign(result.data); setLoadState("ready");
    });
    return () => { active = false; };
  }, [campaignId]);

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
        <Link className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-forest hover:text-forest-secondary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest-secondary" to="/initiatives">
          <ArrowLeft aria-hidden="true" size={17} /> Back to drives
        </Link>
        {isDemoPreview ? <DemoBadge /> : null}
      </div>

      <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-10">
        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-lg bg-forest/10">
            <img
              alt={campaign.imageAlt}
              className="aspect-[4/3] w-full object-cover sm:aspect-[1.7/1]"
              fetchPriority="high"
              height="900"
              src={campaign.image}
              width="1500"
            />
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest shadow-sm">{campaign.category}</span>
            </div>
          </div>

          <header className="mt-7">
            <div className="flex flex-wrap items-center gap-3">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[campaign.status]}`}>
                Campaign status: {campaign.status}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wide text-forest-secondary">{campaign.id}</span>
            </div>
            <h1 className="mt-3 max-w-4xl font-display text-4xl leading-tight text-forest sm:text-5xl">{campaign.title}</h1>
            <p className="mt-4 max-w-3xl text-base leading-7 text-ink/75">{campaign.description}</p>
          </header>

          <dl className="mt-6 grid gap-4 border-y border-forest/10 py-5 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold text-ink/55">Organizer</dt>
              <dd className="mt-1 flex flex-wrap items-center gap-2 text-ink">
                {campaign.organizer}
                {campaign.organizerVerifiedDemo ? (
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

          <section aria-labelledby="meal-progress-heading" className="mt-6 rounded-lg border border-forest/10 bg-white p-5 sm:p-6">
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
                <div
                  aria-label={`${mealProgress}% of fictional meal target distributed`}
                  aria-valuemax={100}
                  aria-valuemin={0}
                  aria-valuenow={mealProgress}
                  className="mt-4 h-2.5 overflow-hidden rounded-full bg-forest/10"
                  role="progressbar"
                >
                  <div className="h-full rounded-full bg-forest-secondary transition-[width] duration-500" style={{ width: `${mealProgress}%` }} />
                </div>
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
              <p className="mt-2 text-xs text-ink/55">Sample requirements; confirm details with an authorized organizer in a live service.</p>
            </div>
            <div>
              <h2 className="font-display text-2xl text-forest">Volunteer requirements</h2>
              <ul className="mt-3 grid gap-2 text-sm leading-6 text-ink/75">
                {campaign.volunteerRequirements.map((requirement) => <li className="flex gap-2" key={requirement}><CheckCircle2 aria-hidden="true" className="mt-1 shrink-0 text-forest-secondary" size={15} />{requirement}</li>)}
              </ul>
            </div>
          </section>
        </div>

        <aside aria-label="Campaign actions" className="rounded-lg border border-forest/10 bg-white p-5 shadow-[0_8px_24px_rgba(18,61,50,0.06)] lg:sticky lg:top-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Take part</p>
          <h2 className="mt-2 font-display text-2xl text-forest">Choose how to help</h2>
          <div className="mt-5 grid gap-2.5">
            <a className={buttonClassNames("primary", "md")} href="#donation">Donate or pledge</a>
            <a className={buttonClassNames("secondary", "md")} href="#volunteer">Volunteer</a>
            <Button onClick={shareCampaign} type="button" variant="secondary"><Share2 aria-hidden="true" size={17} />Share campaign</Button>
            <Button onClick={() => setContactDialogOpen(true)} type="button" variant="secondary">Contact organizer</Button>
            <a className={buttonClassNames("subtle", "md")} href="#campaign-location-map"><MapPin aria-hidden="true" size={17} />View location on map</a>
          </div>
          {shareMessage ? <p aria-live="polite" className="mt-3 text-sm text-forest" role="status">{shareMessage}</p> : null}
          {shareError ? <div className="mt-3"><ErrorMessage message={shareError} title="Unable to share" /></div> : null}
          <p className="mt-4 border-t border-forest/10 pt-4 text-xs leading-5 text-ink/55">
            Coordination actions require an authenticated account and are recorded according to the campaign's moderation state.
          </p>
        </aside>
      </div>

      <div className="mt-10 grid gap-6 xl:grid-cols-2">
        <DonationPanel campaign={campaign} isDemo={isDemoPreview} />
        <VolunteerPanel campaign={campaign} isDemo={isDemoPreview} />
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
          <p className="rounded-md border border-forest/10 bg-white px-4 py-3 text-sm text-ink/70">A public map location has not been provided for this campaign.</p>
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
