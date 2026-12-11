import { useEffect, useState } from "react";
import { listPublishedCampaigns } from "../data/campaignRepository";
import type { DemoCampaign } from "../../campaigns/demoCampaigns";

type CampaignState =
  | { status: "loading" }
  | { status: "ready"; campaigns: DemoCampaign[] }
  | { status: "error"; message: string };

export function usePublishedCampaigns() {
  const [state, setState] = useState<CampaignState>({ status: "loading" });

  useEffect(() => {
    let isMounted = true;

    listPublishedCampaigns()
      .then((campaigns) => {
        if (isMounted) {
          setState({ status: "ready", campaigns });
        }
      })
      .catch(() => {
        if (isMounted) {
          setState({ status: "error", message: "Campaigns could not be loaded. Please try again." });
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return state;
}
