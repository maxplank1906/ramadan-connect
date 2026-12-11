import { useCallback, useEffect, useState } from "react";
import { listPublishedCampaigns } from "../data/campaignRepository";
import type { DemoCampaign } from "../../campaigns/demoCampaigns";

type CampaignState =
  | { status: "loading" }
  | { status: "ready"; campaigns: DemoCampaign[] }
  | { status: "error"; message: string };

export function usePublishedCampaigns() {
  const [state, setState] = useState<CampaignState>({ status: "loading" });
  const [reloadKey, setReloadKey] = useState(0);
  const retry = useCallback(() => setReloadKey((current) => current + 1), []);

  useEffect(() => {
    let isMounted = true;
    setState({ status: "loading" });

    listPublishedCampaigns()
      .then((campaigns) => {
        if (isMounted) {
          setState({ status: "ready", campaigns });
        }
      })
      .catch(() => {
        if (isMounted) {
          setState({
            status: "error",
            message: "Published campaigns could not be loaded from Supabase. Check the project connection and public read access, then try again.",
          });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [reloadKey]);

  return { state, retry };
}
