import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Bookmark, Compass, HandHeart, ReceiptText, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { Card } from "../../../components/ui/Card";
import { EmptyState } from "../../../components/ui/EmptyState";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { Loading } from "../../../components/ui/Loading";
import { listMyGiving, type GivingReceipt } from "../../../services/contributionService";
import { listPublishedCampaigns } from "../../../services/campaignService";
import type { Campaign } from "../../campaigns/types";
import { supabase } from "../../../lib/supabase";
import { useAuth } from "../AuthProvider";
import { DashboardFrame } from "../components/DashboardFrame";

type Tab = "overview" | "giving" | "saved" | "recommended";
interface SavedCampaign { id: string; campaign_id: string; created_at: string; campaign: Campaign | null }

const tabs = [
  { id: "overview" as const, label: "Overview", icon: HandHeart },
  { id: "giving" as const, label: "Giving history", icon: ReceiptText },
  { id: "saved" as const, label: "Saved drives", icon: Bookmark },
  { id: "recommended" as const, label: "For you", icon: Sparkles },
];

function money(value: number) {
  return `PKR ${value.toLocaleString("en-PK")}`;
}

export function DonorDashboardPage() {
  const { profile, user } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [receipts, setReceipts] = useState<GivingReceipt[]>([]);
  const [saved, setSaved] = useState<SavedCampaign[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user || !supabase) {
        setError("Your giving workspace is not available. Check that the account service is configured.");
        setLoading(false);
        return;
      }
      setLoading(true);
      setError("");
      try {
      const [givingResult, savedResult, campaignResult] = await Promise.all([
        listMyGiving(user.id),
        supabase.from("saved_campaigns")
          .select("id,campaign_id,created_at")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        listPublishedCampaigns(),
      ]);
      if (!active) return;
      if (givingResult.error) setError(givingResult.error);
      else setReceipts(givingResult.data ?? []);
      if (campaignResult.error) setError((current) => current || campaignResult.error || "");
      const loadedCampaigns = campaignResult.data ?? [];
      setCampaigns(loadedCampaigns);
      if (savedResult.error) setError((current) => current || "Saved drives could not be loaded. Please try again.");
      else {
        setSaved((savedResult.data ?? []).map((row) => {
          const raw = row as { id: string; campaign_id: string; created_at: string };
          return { ...raw, campaign: loadedCampaigns.find((campaign) => campaign.id === raw.campaign_id) ?? null };
        }));
      }
      setLoading(false);
      } catch {
        if (!active) return;
        setError("We could not reach Supabase to load your giving dashboard. Check the connection and try again.");
        setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [user?.id]);

  const totalGiven = useMemo(
    () => receipts.filter((receipt) => receipt.kind === "money" && receipt.status === "received")
      .reduce((sum, receipt) => sum + (receipt.kind === "money" ? receipt.amountPkr : 0), 0),
    [receipts],
  );
  const recommendations = useMemo(() => {
    const city = profile?.preferred_city;
    return [...campaigns]
      .filter((campaign) => !saved.some((entry) => entry.campaign_id === campaign.id))
      .sort((a, b) => Number(b.locationFilter === city) - Number(a.locationFilter === city))
      .slice(0, 4);
  }, [campaigns, profile?.preferred_city, saved]);

  return (
    <DashboardFrame
      activeSection={tab}
      description="Track your contributions, keep useful drives close, and find community initiatives that match your interests."
      eyebrow="Donor workspace"
      onSectionChange={setTab}
      sections={tabs}
      title={`Giving dashboard${profile?.full_name ? ` · ${profile.full_name.split(" ")[0]}` : ""}`}
    >
      {error ? <div className="mb-5"><ErrorMessage message={error} title="Some donor information could not be loaded" /></div> : null}
      {loading ? <Loading label="Loading your giving dashboard..." /> : null}
      {!loading && tab === "overview" ? (
        <div className="grid gap-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <Card><p className="text-xs font-bold uppercase tracking-wide text-ink/50">Money given</p><p className="mt-2 font-display text-3xl text-forest">{money(totalGiven)}</p></Card>
            <Card><p className="text-xs font-bold uppercase tracking-wide text-ink/50">Giving records</p><p className="mt-2 font-display text-3xl text-forest">{receipts.length}</p></Card>
            <Card><p className="text-xs font-bold uppercase tracking-wide text-ink/50">Saved drives</p><p className="mt-2 font-display text-3xl text-forest">{saved.length}</p></Card>
          </div>
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-display text-2xl text-forest">Recent giving</h2><p className="mt-1 text-sm text-ink/60">Your receipts are private to your account.</p></div>
              <button className="text-sm font-semibold text-forest underline underline-offset-2" onClick={() => setTab("giving")} type="button">View all</button>
            </div>
            {receipts.length ? <ReceiptList receipts={receipts.slice(0, 4)} /> : <EmptyState icon={HandHeart} title="Your giving history starts here" description="Explore current drives and make a contribution when a cause feels right." actions={<Link className="font-semibold text-forest underline underline-offset-2" to="/initiatives">Explore drives</Link>} />}
          </Card>
          <div className="grid gap-5 xl:grid-cols-2">
            <CampaignList campaigns={recommendations.slice(0, 2)} title="Recommended for you" empty="We will show more drives as they become available." />
            <Card><h2 className="font-display text-2xl text-forest">Your account</h2><p className="mt-2 text-sm leading-6 text-ink/65">Browse community initiatives, save campaigns for later, and keep each receipt in one place.</p><Link className="mt-5 inline-flex items-center gap-2 font-semibold text-forest underline underline-offset-2" to="/initiatives">Browse open drives <ArrowUpRight aria-hidden="true" size={16} /></Link></Card>
          </div>
        </div>
      ) : null}
      {!loading && tab === "giving" ? <Card><h2 className="font-display text-2xl text-forest">Giving and receipts</h2>{receipts.length ? <ReceiptList receipts={receipts} /> : <EmptyState icon={ReceiptText} title="No giving records yet" description="Your money and in-kind contribution receipts will appear here." actions={<Link className="font-semibold text-forest underline underline-offset-2" to="/initiatives">Find a drive</Link>} />}</Card> : null}
      {!loading && tab === "saved" ? <CampaignList campaigns={saved.map((entry) => entry.campaign).filter((campaign): campaign is Campaign => campaign !== null)} title="Saved drives" empty="Save a drive from its details page and it will be listed here." /> : null}
      {!loading && tab === "recommended" ? <CampaignList campaigns={recommendations} title="Recommended drives" empty="There are no open drives to recommend right now." /> : null}
    </DashboardFrame>
  );
}

function ReceiptList({ receipts }: { receipts: GivingReceipt[] }) {
  return <ul className="mt-4 divide-y divide-forest/10">{receipts.map((receipt) => (
    <li className="flex flex-wrap items-center justify-between gap-3 py-4" key={`${receipt.kind}-${receipt.id}`}>
      <div><p className="font-semibold text-forest">{receipt.kind === "money" ? money(receipt.amountPkr) : receipt.description}</p><p className="mt-1 text-sm text-ink/60">{receipt.campaignTitle} · {new Intl.DateTimeFormat("en-PK", { dateStyle: "medium" }).format(new Date(receipt.createdAt))}</p></div>
      <Link className="text-sm font-semibold text-forest underline underline-offset-2" to={`/receipts/${encodeURIComponent(receipt.referenceCode)}`}>Receipt {receipt.referenceCode}</Link>
    </li>
  ))}</ul>;
}

function CampaignList({ campaigns, empty, title }: { campaigns: Campaign[]; empty: string; title: string }) {
  return <Card><h2 className="font-display text-2xl text-forest">{title}</h2>{campaigns.length ? <ul className="mt-4 grid gap-3 md:grid-cols-2">{campaigns.map((campaign) => (
    <li className="rounded-xl border border-forest/10 p-4" key={campaign.id}>
      <p className="text-xs font-bold uppercase text-forest-secondary">{campaign.category} · {campaign.locationFilter}</p><h3 className="mt-2 font-display text-xl text-forest">{campaign.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-ink/65">{campaign.summary}</p><Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-forest underline underline-offset-2" to={`/campaigns/${campaign.id}`}>View drive <ArrowUpRight aria-hidden="true" size={15} /></Link>
    </li>
  ))}</ul> : <EmptyState icon={Compass} title="Nothing to show yet" description={empty} actions={<Link className="font-semibold text-forest underline underline-offset-2" to="/initiatives">Explore drives</Link>} />}</Card>;
}
