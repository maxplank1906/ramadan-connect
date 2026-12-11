import { ArrowRight, Play } from "lucide-react";
import { Link } from "react-router";
import { DemoBadge } from "../../../components/ui/DemoBadge";
import { buttonClassNames } from "../../../components/ui/buttonStyles";

export function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-cream">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-12 pt-9 sm:px-8 sm:pb-16 sm:pt-12 lg:grid-cols-[0.94fr_1.06fr] lg:gap-14 lg:py-16">
        <div className="relative z-10 max-w-2xl">
          <DemoBadge className="mb-5" />
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-forest-secondary">
            Community, connected
          </p>
          <h1 className="font-display text-[2.6rem] leading-[1.08] text-forest sm:text-6xl">
            A Little Kindness Can Make Someone&apos;s Ramadan Special.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink/75 sm:text-lg sm:leading-8">
            Discover community drives, contribute meals, volunteer, and spread happiness this Ramadan.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link className={buttonClassNames("primary", "lg")} to="/initiatives">
              Explore Drives <ArrowRight aria-hidden="true" size={18} />
            </Link>
            <Link className={buttonClassNames("secondary", "lg")} to="/campaigns/new">
              <Play aria-hidden="true" className="fill-current" size={14} />
              Start a Campaign
            </Link>
          </div>
          <p className="mt-4 max-w-md text-xs leading-5 text-ink/60">
            Sample campaigns and figures on this preview are demonstrations, not live community activity.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-2xl lg:ml-auto">
          <div className="absolute -left-3 -top-3 z-0 h-24 w-24 rounded-full border border-gold/70 sm:-left-5 sm:-top-5 sm:h-32 sm:w-32" />
          <div className="relative z-10 overflow-hidden rounded-lg bg-forest shadow-[0_24px_70px_rgba(18,61,50,0.20)]">
            <img
              alt="Neighbours gathered around a shared meal"
              className="aspect-[1.18/1] w-full object-cover sm:aspect-[1.32/1]"
              fetchPriority="high"
              height="900"
              src="https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1600&q=90"
              width="1200"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-forest/90 via-forest/35 to-transparent px-5 pb-5 pt-20 text-white sm:px-7 sm:pb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gold">
                Together is a good place to start
              </p>
              <p className="mt-2 max-w-sm font-display text-2xl leading-tight sm:text-3xl">
                One table. Many ways to care.
              </p>
            </div>
          </div>
          <div className="absolute -bottom-5 -right-2 z-20 hidden max-w-[190px] rounded-md border border-forest/10 bg-white p-4 shadow-xl sm:block lg:-right-5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-forest-secondary">
              Ramadan Connect
            </p>
            <p className="mt-1 text-sm leading-5 text-ink/75">
              Community drives, coordinated in one place.
            </p>
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-forest via-forest-secondary to-gold" />
    </section>
  );
}
