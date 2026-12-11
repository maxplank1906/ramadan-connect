import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Button } from "../../components/ui/Button";
import { ErrorMessage } from "../../components/ui/ErrorMessage";
import { Loading } from "../../components/ui/Loading";
import { CampaignCard } from "../campaigns/CampaignCard";
import { CampaignEmptyState } from "./components/CampaignEmptyState";
import { CampaignFilters, campaignCategoryOptions } from "./components/CampaignFilters";
import { CampaignMap } from "./components/CampaignMap";
import { CampaignViewToggle, type CampaignView } from "./components/CampaignViewToggle";
import { usePublishedCampaigns } from "./hooks/usePublishedCampaigns";

const PAGE_SIZE = 6;
type CampaignSort = "upcoming" | "recent" | "ending";

export function InitiativesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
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
  const [view, setView] = useState<CampaignView>("list");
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
    setSearchParams({}, { replace: true });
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
    <section className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-col gap-3 border-b border-forest/10 pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-forest-secondary">Community directory</p>
          <h1 className="mt-3 font-display text-4xl leading-tight text-forest sm:text-5xl">Find a Way to Make a Difference</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-ink/70">
            Discover published Ramadan and Eid initiatives by campaign, place, and date.
          </p>
        </div>
      </div>


      <div className="mt-6">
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
        <p aria-live="polite" className="text-sm text-ink/70">
          {campaignState.status === "ready"
            ? `${sortedCampaigns.length} published ${sortedCampaigns.length === 1 ? "campaign" : "campaigns"} found`
            : campaignState.status === "error" ? "Published campaigns unavailable" : "Loading published campaigns"}
        </p>
        <CampaignViewToggle onChange={setView} value={view} />
      </div>

      <div className="mt-5">
        {campaignState.status === "loading" ? (
          <div className="rounded-lg border border-forest/10 bg-white px-5 py-12 text-center">
            <Loading label="Loading published campaigns…" />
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

        {campaignState.status === "ready" && sortedCampaigns.length === 0 ? (
          <CampaignEmptyState onClear={clearFilters} />
        ) : null}

        {campaignState.status === "ready" && sortedCampaigns.length > 0 && view === "list" ? (
          <>
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {visibleCampaigns.map((campaign) => <CampaignCard campaign={campaign} key={campaign.slug} />)}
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

        {campaignState.status === "ready" && sortedCampaigns.length > 0 && view === "map" ? (
          <CampaignMap campaigns={sortedCampaigns} />
        ) : null}
      </div>
    </section>
  );
}
