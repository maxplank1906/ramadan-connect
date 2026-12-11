import { ArrowRight, LockKeyhole, UsersRound } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { buttonClassNames } from "../components/ui/buttonStyles";

type ActionPageKind = "sign-in" | "join" | "campaign-create";

interface ActionNoticePageProps {
  kind: ActionPageKind;
}

const pageContent: Record<ActionPageKind, { eyebrow: string; title: string; description: string }> = {
  "sign-in": {
    eyebrow: "Welcome back",
    title: "Account access is coming later.",
    description: "Sign-in is not connected in this prototype. No account details are collected here.",
  },
  join: {
    eyebrow: "Join the movement",
    title: "There is a place for you here.",
    description: "Donor, volunteer, and organizer registration are not connected in this preview. Explore the sample drives to see the kinds of efforts the platform is designed to support.",
  },
  "campaign-create": {
    eyebrow: "For campaign organizers",
    title: "Campaign publishing is not connected yet.",
    description: "The live organizer flow will let authorized campaign owners share an initiative and coordinate participation. This preview does not accept or publish submissions.",
  },
};

export function ActionNoticePage({ kind }: ActionNoticePageProps) {
  const [searchParams] = useSearchParams();
  const role = searchParams.get("role");
  const content = pageContent[kind];
  const roleLabel = role === "donor" ? "contributor" : role === "volunteer" ? "volunteer" : null;

  return (
    <section className="mx-auto flex min-h-[58vh] max-w-7xl items-center px-5 py-14 sm:px-8">
      <div className="max-w-2xl">
        <span className="flex size-12 items-center justify-center rounded-full bg-forest text-cream">
          {kind === "sign-in" ? <LockKeyhole aria-hidden="true" size={21} /> : <UsersRound aria-hidden="true" size={21} />}
        </span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">{content.eyebrow}</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-forest sm:text-5xl">{content.title}</h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-ink/70">{content.description}</p>
        {roleLabel ? (
          <p className="mt-4 rounded-md border border-gold/50 bg-white px-4 py-3 text-sm text-ink/70">
            You selected the {roleLabel} path. No registration or contribution will be submitted.
          </p>
        ) : null}
        <div className="mt-7 flex flex-wrap gap-3">
          <Link className={buttonClassNames("primary", "md")} to="/initiatives">
            Browse sample drives <ArrowRight aria-hidden="true" size={17} />
          </Link>
          <Link className={buttonClassNames("secondary", "md")} to="/">
            Return home
          </Link>
        </div>
      </div>
    </section>
  );
}
