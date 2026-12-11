export type CampaignStatus = "Open" | "Filling fast" | "Closed" | "Completed";

export interface ApprovedContactMethod {
  label: string;
  href: string;
}

export interface Campaign {
  id: string;
  slug: string;
  organizationId: string;
  title: string;
  description: string;
  organizer: string;
  organizerVerified: boolean;
  location: string;
  locationFilter: "Islamabad" | "Rawalpindi" | "Lahore" | "Karachi" | "Other";
  category: string;
  categorySlug: string;
  eventDate: string;
  eventTime: string;
  eventTimeRange: string;
  endDate: string;
  publishedAt: string;
  targetMeals: number | null;
  confirmedMealsDistributed: number | null;
  currency: "PKR";
  amountTarget: number;
  amountRaised: number;
  donationCount: number;
  requiredContributions: string[];
  volunteerRequirements: string[];
  requiredVolunteers: number;
  approvedContactMethod: ApprovedContactMethod | null;
  status: CampaignStatus;
  isPublished: boolean;
  isSample: boolean;
  coordinates: [number, number] | null;
  image: string;
  imageAlt: string;
  summary: string;
}
