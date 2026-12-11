import { ArrowUpRight, CalendarDays, MapPin, ShieldCheck } from "lucide-react";
import { Link } from "react-router";
import type { DemoCampaign } from "./demoCampaigns";
import { Badge } from "../../components/ui/Badge";
import { DemoBadge } from "../../components/ui/DemoBadge";
import { ProgressBar } from "../../components/ui/ProgressBar";

interface CampaignCardProps {
  campaign: DemoCampaign;
  isDemo?: boolean;
}

const pkr = new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 });

const statusTone = {
  Open: "success",
  "Filling fast": "warning",
  Closed: "neutral",
  Completed: "forest",
} as const;

export function CampaignCard({ campaign, isDemo = false }: CampaignCardProps) {
  const targetMeals = campaign.targetMeals;
  const mealsDistributed = campaign.confirmedMealsDistributed ?? 0;
  const progress = targetMeals && targetMeals > 0 ? (mealsDistributed / targetMeals) * 100 : 0;
  const fundingProgress = campaign.amountTarget > 0 ? (campaign.amountPledged / campaign.amountTarget) * 100 : 0;
  const eventDate = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", year: "numeric" })
    .format(new Date(`${campaign.eventDate}T12:00:00`));

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-forest/8 bg-white shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-lift">
      <div className="relative aspect-[16/11] overflow-hidden bg-forest/10">
        <img
          alt={campaign.imageAlt}
          className="size-full object-cover transition duration-700 group-hover:scale-[1.06]"
          height="660"
          loading="lazy"
          src={campaign.image}
          width="960"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-night/55 via-transparent to-transparent" />
        <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-2">
          <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest shadow-sm backdrop-blur">{campaign.category}</span>
          {isDemo ? <DemoBadge /> : null}
        </div>
        <p className="absolute bottom-3 left-4 flex items-center gap-1.5 text-sm font-semibold text-white">
          <CalendarDays aria-hidden="true" size={15} /> {eventDate}
        </p>
      </div>

      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center justify-between gap-3">
          <Badge tone={statusTone[campaign.status]}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-current" /> {campaign.status}
          </Badge>
          <span className="text-xs text-ink/50">{campaign.eventTime}</span>
        </div>
        <h3 className="mt-4 font-display text-[1.45rem] leading-snug text-forest">
          <Link
            className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-focus-within:underline"
            to={`/campaigns/${campaign.id}`}
          >
            {campaign.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink/65">
          {campaign.organizer}
          {campaign.organizerVerifiedDemo ? <ShieldCheck aria-label="Verified organizer" className="text-forest-secondary" size={15} /> : null}
        </p>
        <p className="mt-1.5 flex items-start gap-1.5 text-sm leading-5 text-ink/55">
          <MapPin aria-hidden="true" className="mt-0.5 shrink-0" size={14} />
          <span className="line-clamp-1">{campaign.location}</span>
        </p>

        <div className="mt-auto pt-6">
          {campaign.amountTarget > 0 ? (
            <>
              <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate"><strong className="font-display text-lg text-forest">{pkr.format(campaign.amountPledged)}</strong> <span className="text-ink/55">pledged of {pkr.format(campaign.amountTarget)}</span></span>
                <span className="shrink-0 font-semibold text-ember">{Math.round(fundingProgress)}%</span>
              </div>
              <ProgressBar label={`${Math.round(fundingProgress)}% of funding goal pledged`} tone="gold" value={fundingProgress} />
              {targetMeals ? <p className="mt-2.5 text-xs text-ink/50">{mealsDistributed.toLocaleString()} of {targetMeals.toLocaleString()} meals distributed</p> : null}
            </>
          ) : targetMeals ? (
            <>
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span><strong className="font-display text-lg text-forest">{mealsDistributed.toLocaleString()}</strong> <span className="text-ink/55">of {targetMeals.toLocaleString()} meals</span></span>
                <span className="font-semibold text-forest-secondary">{Math.round(progress)}%</span>
              </div>
              <ProgressBar label={`${Math.round(progress)}% of meal target distributed`} value={progress} />
            </>
          ) : (
            <p className="rounded-xl bg-cream px-3 py-2.5 text-sm text-ink/60">Support in kind — no meal target for this drive.</p>
          )}
          <span className="mt-5 flex items-center justify-between border-t border-forest/8 pt-4 text-sm font-semibold text-forest">
            View drive
            <span className="flex size-8 items-center justify-center rounded-full bg-cream transition-all duration-300 group-hover:bg-gold group-hover:text-night">
              <ArrowUpRight aria-hidden="true" size={16} />
            </span>
          </span>
        </div>
      </div>
    </article>
  );
}
