import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { PageHero } from "../../components/ui/PageHero";
import { SkeletonCard } from "../../components/ui/Loading";
import { Reveal } from "../../components/ui/Reveal";
import { CampaignCard } from "../campaigns/CampaignCard";
import { CampaignEmptyState } from "./components/CampaignEmptyState";
import { CampaignFilters, campaignCategoryOptions } from "./components/CampaignFilters";
import { CampaignMap } from "./components/CampaignMap";
import { CampaignViewToggle, type CampaignView } from "./components/CampaignViewToggle";
import { usePublishedCampaigns } from "./hooks/usePublishedCampaigns";
import { listOpenRescueListings, type FoodRescueListing } from "../../services/foodRescueService";

const PAGE_SIZE = 6;
type CampaignSort = "upcoming" | "recent" | "ending";

export function InitiativesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isDonateIntent = searchParams.get("intent") === "donate";
  const categoryParam = searchParams.get("category") ?? "all";
  const categoryValues = new Set(campaignCategoryOptions.map((option) => option.value));
  const category = categoryValues.has(categoryParam as (typeof campaignCategoryOptions)[number]["value"])
    ? categoryParam
    : "all";
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("all");
  const [eventDate, setEventDate] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<CampaignSort>("upcoming");
  const view: CampaignView = searchParams.get("view") === "map" ? "map" : "list";
  const [rescueListings, setRescueListings] = useState<FoodRescueListing[]>([]);
  const setView = (value: CampaignView) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value === "map") nextParams.set("view", "map"); else nextParams.delete("view");
    setSearchParams(nextParams, { replace: true });
  };

  useEffect(() => {
    if (view !== "map") return;
    let active = true;
    void listOpenRescueListings().then((result) => { if (active) setRescueListings(result.data ?? []); });
    return () => { active = false; };
  }, [view]);
  const [pageSize, setPageSize] = useState(PAGE_SIZE);
  const { state: campaignState, retry: retryCampaigns } = usePublishedCampaigns();

  useEffect(() => {
    setPageSize(PAGE_SIZE);
  }, [category, eventDate, location, search, sort, status]);

  const setCategory = (value: string) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value === "all") {
      nextParams.delete("category");
    } else {
      nextParams.set("category", value);
    }
    setSearchParams(nextParams, { replace: true });
  };

  const clearFilters = () => {
    setSearch("");
    setLocation("all");
    setEventDate("");
    setStatus("all");
    setSort("upcoming");
    setPageSize(PAGE_SIZE);
    setSearchParams(view === "map" ? { view: "map" } : {}, { replace: true });
  };

  const hasActiveFilters = category !== "all" || search.trim() !== "" || location !== "all" || eventDate !== "" || status !== "all" || sort !== "upcoming";

  const matchingCampaigns = campaignState.status === "ready"
    ? campaignState.campaigns.filter((campaign) => {
        const searchValue = search.trim().toLocaleLowerCase();
        const matchesSearch = !searchValue || [campaign.title, campaign.organizer, campaign.location]
          .some((value) => value.toLocaleLowerCase().includes(searchValue));
        return (
          (category === "all" || campaign.categorySlug === category) &&
          matchesSearch &&
          (location === "all" || campaign.locationFilter === location) &&
          (!eventDate || campaign.eventDate === eventDate) &&
          (status === "all" || campaign.status === status)
        );
      })
    : [];

  const sortedCampaigns = [...matchingCampaigns].sort((first, second) => {
    if (sort === "recent") {
      return second.publishedAt.localeCompare(first.publishedAt);
    }
    if (sort === "ending") {
      const firstUnavailable = first.status === "Completed" || first.status === "Closed";
      const secondUnavailable = second.status === "Completed" || second.status === "Closed";
      const unavailableOrder = Number(firstUnavailable) - Number(secondUnavailable);
      return unavailableOrder || first.endDate.localeCompare(second.endDate);
    }
    const completedOrder = Number(first.status === "Completed") - Number(second.status === "Completed");
    return completedOrder || first.eventDate.localeCompare(second.eventDate);
  });

  const visibleCampaigns = sortedCampaigns.slice(0, pageSize);

  return (
    <>
      <PageHero
        crumbs={[{ label: "Home", to: "/" }, { label: "Explore drives" }]}
        description={isDonateIntent
          ? "Choose a drive below and open it to pledge a contribution. Every drive shows what it needs and how far it has come."
          : "Discover published Iftar, Sehri, ration and Eid drives by place, date and need — then give, volunteer or follow along."}
        eyebrow={isDonateIntent ? "Donate to a drive" : "Community directory"}
        title={isDonateIntent ? "Pick a drive to support this Ramadan." : "Find a way to make a difference."}
      />
    <section className="relative mx-auto -mt-8 max-w-7xl px-5 pb-24 sm:px-8">
      <div>
        <CampaignFilters
          category={category}
          eventDate={eventDate}
          hasActiveFilters={hasActiveFilters}
          location={location}
          onCategoryChange={setCategory}
          onClear={clearFilters}
          onDateChange={setEventDate}
          onLocationChange={setLocation}
          onSearchChange={setSearch}
          onSortChange={(value) => setSort(value as CampaignSort)}
          onStatusChange={setStatus}
          search={search}
          sort={sort}
          status={status}
        />
      </div>

      <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="text-sm font-medium text-ink/65">
          {campaignState.status === "ready"
            ? `${sortedCampaigns.length} published ${sortedCampaigns.length === 1 ? "campaign" : "campaigns"} found`
            : campaignState.status === "error" ? "Published campaigns unavailable" : "Loading published campaigns"}
        </p>
        <CampaignViewToggle onChange={setView} value={view} />
      </div>

      <div className="mt-5">
        {campaignState.status === "loading" ? (
          <div aria-label="Loading published campaigns" className="grid gap-6 md:grid-cols-2 xl:grid-cols-3" role="status">
            {[0, 1, 2].map((item) => <SkeletonCard key={item} />)}
          </div>
        ) : null}

        {campaignState.status === "error" ? (
          <div className="grid gap-4">
            <ErrorMessage message={campaignState.message} title="Campaigns could not be loaded" />
            <div>
              <Button onClick={retryCampaigns} type="button" variant="secondary">Try again</Button>
            </div>
          </div>
        ) : null}

        {campaignState.status === "ready" && sortedCampaigns.length === 0 && !(view === "map" && (category === "all" || category === "food-rescue") && rescueListings.length) ? (
          <CampaignEmptyState hasActiveFilters={hasActiveFilters} onClear={clearFilters} />
        ) : null}

        {campaignState.status === "ready" && sortedCampaigns.length > 0 && view === "list" ? (
          <>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {visibleCampaigns.map((campaign, index) => (
                <Reveal delay={(index % 3) * 80} key={campaign.slug}>
                  <CampaignCard campaign={campaign} />
                </Reveal>
              ))}
            </div>
            {visibleCampaigns.length < sortedCampaigns.length ? (
              <div className="mt-8 flex justify-center">
                <Button onClick={() => setPageSize((current) => current + PAGE_SIZE)} type="button" variant="secondary">
                  Load more campaigns
                </Button>
              </div>
            ) : null}
          </>
        ) : null}

        {campaignState.status === "ready" && view === "map" && (sortedCampaigns.length > 0 || ((category === "all" || category === "food-rescue") && rescueListings.length > 0)) ? (
          <CampaignMap
            campaigns={sortedCampaigns}
            rescueListings={category === "all" || category === "food-rescue" ? rescueListings : []}
            title={category === "food-rescue" ? "Food rescue drives and surplus pickups" : "Published campaigns by category"}
          />
        ) : null}
      </div>
    </section>
    </>
  );
}
