import { ArrowUpRight, CalendarDays, MapPin, ShieldCheck, Utensils } from "lucide-react";
import { Link } from "react-router";
import type { DemoCampaign } from "./demoCampaigns";
import { Card } from "../../components/ui/Card";
import { buttonClassNames } from "../../components/ui/buttonStyles";

interface CampaignCardProps {
  campaign: DemoCampaign;
}

export function CampaignCard({ campaign }: CampaignCardProps) {
  const targetMeals = campaign.targetMeals;
  const mealsDistributed = campaign.confirmedMealsDistributed;
  const hasMealTarget = targetMeals !== null;
  const progress = hasMealTarget && mealsDistributed !== null && targetMeals > 0
    ? Math.min(100, Math.round((mealsDistributed / targetMeals) * 100))
    : 0;
  const statusStyles: Record<DemoCampaign["status"], string> = {
    Open: "bg-emerald-50 text-emerald-900",
    "Filling fast": "bg-amber-50 text-amber-900",
    Closed: "bg-slate-100 text-slate-700",
    Completed: "bg-forest/10 text-forest",
  };
  const eventDate = new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${campaign.eventDate}T12:00:00`));

  return (
    <Card className="group overflow-hidden p-0 shadow-[0_8px_24px_rgba(18,61,50,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_16px_34px_rgba(18,61,50,0.12)]">
      <Link
        aria-label={`View campaign: ${campaign.title}`}
        className="block focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-forest-secondary"
        to={`/campaigns/${campaign.id}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-forest/10">
          <img
            alt={campaign.imageAlt}
            className="size-full object-cover transition duration-500 group-hover:scale-[1.035]"
            height="720"
            loading="lazy"
            src={campaign.image}
            width="960"
          />
          <div className="absolute left-4 top-4 flex flex-wrap gap-2">
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-forest shadow-sm">
              {campaign.category}
            </span>
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-xl leading-snug text-forest sm:text-2xl">
              {campaign.title}
            </h3>
            <ArrowUpRight aria-hidden="true" className="mt-1 shrink-0 text-forest-secondary" size={19} />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink/70">
            <span>Organized by {campaign.organizer}</span>
            {campaign.organizerVerifiedDemo ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-forest-secondary">
                <ShieldCheck aria-hidden="true" size={14} /> Verified organizer
              </span>
            ) : null}
          </div>
          <p className="mt-3 flex items-start gap-1.5 text-sm leading-5 text-ink/65">
            <MapPin aria-hidden="true" className="mt-0.5 shrink-0" size={15} />
            <span>{campaign.location}</span>
          </p>
          <p className="mt-2 flex items-center gap-1.5 text-sm text-ink/65">
            <CalendarDays aria-hidden="true" size={15} />
            {eventDate} · {campaign.eventTime}
          </p>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-forest/10 pt-4">
            <span className="text-xs font-semibold text-ink/55">Campaign status</span>
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[campaign.status]}`}>
              {campaign.status}
            </span>
          </div>

          <div className="mt-3 border-t border-forest/10 pt-4">
            {hasMealTarget ? (
              <>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <p className="leading-5 text-ink/60">
                    <Utensils aria-hidden="true" className="mb-1 text-forest-secondary" size={15} />
                    <strong className="block text-sm text-forest">{targetMeals.toLocaleString()}</strong>
                    Meals target
                  </p>
                  <p className="leading-5 text-ink/60">
                    <ShieldCheck aria-hidden="true" className="mb-1 text-forest-secondary" size={15} />
                    <strong className="block text-sm text-forest">{mealsDistributed?.toLocaleString() ?? "Not recorded"}</strong>
                    Confirmed distributed
                  </p>
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-forest/10" role="presentation">
                  <div className="h-full rounded-full bg-forest-secondary" style={{ width: `${progress}%` }} />
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <p className="leading-5 text-ink/60"><strong className="block text-sm text-forest">Not applicable</strong>Meals target</p>
                <p className="leading-5 text-ink/60"><strong className="block text-sm text-forest">Not applicable</strong>Meals distributed</p>
              </div>
            )}
          </div>

          <span className={`${buttonClassNames("secondary", "sm")} mt-5 w-full`}>
            View details
            <ArrowUpRight aria-hidden="true" size={16} />
          </span>
        </div>
      </Link>
    </Card>
  );
}
