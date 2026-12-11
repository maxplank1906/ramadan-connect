import { ArrowRight, HandHeart, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import type { CSSProperties } from "react";
import { Link } from "react-router";
import { buttonClassNames } from "../../../components/ui/buttonStyles";

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

export function HeroSection() {
  return (
    <section className="lantern-glow relative overflow-hidden text-cream">
      <div aria-hidden="true" className="pattern-geo absolute inset-0 opacity-[0.14]" />
      <div aria-hidden="true" className="animate-spin-slow absolute -left-40 -top-40 size-[520px] rounded-full border border-dashed border-gold/15" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-20">
        <div className="max-w-2xl">
          <p className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-gold/30 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold backdrop-blur" style={delay(0)}>
            <Sparkles aria-hidden="true" size={14} /> Ramadan 2027 · Community drives
          </p>
          <h1 className="animate-fade-up mt-7 font-display text-[3.4rem] leading-[1.02] text-white xl:text-[4.25rem]" style={delay(90)}>
            A little kindness can make someone&apos;s <span className="text-gradient-gold italic">Ramadan</span> special.
          </h1>
          <p className="animate-fade-up mt-6 max-w-xl text-lg leading-8 text-cream/70" style={delay(180)}>
            Find Iftar, Sehri, ration and Eid drives near you. Pledge a meal, give your time, or organize your own — all in one trusted place.
          </p>
          <div className="animate-fade-up mt-9 flex flex-wrap gap-3" style={delay(270)}>
            <Link className={buttonClassNames("gold", "lg")} to="/initiatives?intent=donate">
              <HandHeart aria-hidden="true" size={19} /> Donate to a drive
            </Link>
            <Link className={buttonClassNames("light", "lg")} to="/initiatives">
              Explore drives <ArrowRight aria-hidden="true" size={18} />
            </Link>
          </div>
          <dl className="animate-fade-up mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-7" style={delay(360)}>
            {[
              { term: "Drive types", detail: "Iftar · Sehri · Eid" },
              { term: "Ways to help", detail: "Give · Serve · Lead" },
              { term: "Every pledge", detail: "Tracked & receipted" },
            ].map((item) => (
              <div key={item.term}>
                <dt className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold/80">{item.term}</dt>
                <dd className="mt-1.5 text-sm font-semibold text-white">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative mx-auto hidden w-full max-w-xl lg:block">
          <div aria-hidden="true" className="absolute -inset-6 rounded-[2.5rem] bg-gold/10 blur-3xl" />
          <div className="animate-fade-up relative overflow-hidden rounded-[2rem] border border-white/10 shadow-[0_40px_80px_rgb(0_0_0/35%)]" style={delay(150)}>
            <img
              alt="An ornate Ramadan lantern glowing warmly against a dark wall"
              className="aspect-[4/5] w-full object-cover"
              fetchPriority="high"
              height="1250"
              src="https://images.unsplash.com/photo-1779599790541-2f50889661ed?auto=format&fit=crop&w=1200&q=80"
              width="1000"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-night/80 via-transparent to-transparent" />
            <div className="absolute inset-x-6 bottom-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Together is a good place to start</p>
              <p className="mt-2 font-display text-3xl leading-tight text-white">One table. Many ways to care.</p>
            </div>
          </div>
          <div className="animate-float absolute -left-14 top-16 w-60 rounded-2xl border border-white/60 bg-white/95 p-4 text-ink shadow-lift backdrop-blur">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-forest-secondary"><ShieldCheck aria-hidden="true" size={20} /></span>
              <div>
                <p className="text-sm font-semibold text-forest">Verified organizers</p>
                <p className="text-xs text-ink/55">Reviewed before publishing</p>
              </div>
            </div>
          </div>
          <div className="animate-float absolute -right-8 bottom-28 w-56 rounded-2xl border border-white/60 bg-white/95 p-4 text-ink shadow-lift backdrop-blur" style={{ animationDelay: "1.6s" }}>
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-gold-soft text-ember"><UsersRound aria-hidden="true" size={20} /></span>
              <div>
                <p className="text-sm font-semibold text-forest">Volunteer shifts</p>
                <p className="text-xs text-ink/55">Pick a time that suits you</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <svg aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 w-full text-cream" preserveAspectRatio="none" viewBox="0 0 1440 48"><path d="M0 48h1440V20C1200 44 960 48 720 30S240 0 0 24z" fill="currentColor" /></svg>
    </section>
  );
}
