export type CampaignStatus = "Open" | "Filling fast" | "Closed" | "Completed";

export interface VolunteerShift {
  id: string;
  label: string;
  time: string;
  availableSpots: number;
}

export interface ApprovedContactMethod {
  label: string;
  href: string;
}

export interface DemoCampaign {
  id: string;
  slug: string;
  title: string;
  description: string;
  organizer: string;
  organizerVerifiedDemo: boolean;
  location: string;
  locationFilter: "Islamabad" | "Rawalpindi" | "Lahore" | "Karachi" | "Other";
  category: string;
  categorySlug: string;
  eventDate: string;
  eventTime: string;
  endDate: string;
  publishedAt: string;
  targetMeals: number | null;
  confirmedMealsDistributed: number | null;
  currency: "PKR";
  amountTarget: number;
  amountPledged: number;
  amountReceived: number;
  requiredContributions: string[];
  volunteerRequirements: string[];
  availableShifts: VolunteerShift[];
  approvedContactMethod: ApprovedContactMethod | null;
  status: CampaignStatus;
  isPublished: boolean;
  coordinates: [number, number] | null;
  image: string;
  imageAlt: string;
  summary: string;
}

type DemoCampaignSeed = Omit<
  DemoCampaign,
  | "id"
  | "description"
  | "currency"
  | "amountTarget"
  | "amountPledged"
  | "amountReceived"
  | "requiredContributions"
  | "volunteerRequirements"
  | "availableShifts"
  | "approvedContactMethod"
>;

const campaignSeeds: DemoCampaignSeed[] = [
  {
    slug: "iftar-dastarkhwan-g10",
    title: "Iftar Dastarkhwan in G-10",
    organizer: "Sukoon Community Kitchen",
    organizerVerifiedDemo: true,
    location: "G-10 Markaz, Islamabad",
    locationFilter: "Islamabad",
    category: "Iftar",
    categorySlug: "iftar",
    eventDate: "2027-02-25",
    eventTime: "5:42 PM",
    endDate: "2027-02-25",
    publishedAt: "2026-12-04T10:00:00Z",
    targetMeals: 600,
    confirmedMealsDistributed: 0,
    status: "Open",
    isPublished: true,
    coordinates: [33.687, 73.056],
    image: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Neighbours gathered around a shared meal",
    summary: "A sample evening meal drive welcoming neighbours, students, and families to break their fast together.",
  },
  {
    slug: "sehri-shift-workers-rawalpindi",
    title: "Sehri for Early Shift Workers",
    organizer: "Subah Circle Foundation",
    organizerVerifiedDemo: true,
    location: "Saddar, Rawalpindi",
    locationFilter: "Rawalpindi",
    category: "Sehri",
    categorySlug: "sehri",
    eventDate: "2027-02-22",
    eventTime: "3:55 AM",
    endDate: "2027-02-22",
    publishedAt: "2026-12-02T08:30:00Z",
    targetMeals: 280,
    confirmedMealsDistributed: 0,
    status: "Filling fast",
    isPublished: true,
    coordinates: [33.595, 73.052],
    image: "https://images.unsplash.com/photo-1498837167922-ddd27525d352?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Fresh vegetables and ingredients prepared for a meal",
    summary: "A fictional pre-dawn meal initiative with nourishing, easy-to-carry food for local shift workers.",
  },
  {
    slug: "community-meal-route-lahore",
    title: "Community Meal Route: Model Town",
    organizer: "Dastarkhwan Neighbourhood Network",
    organizerVerifiedDemo: false,
    location: "Model Town, Lahore",
    locationFilter: "Lahore",
    category: "Food Distribution",
    categorySlug: "food-distribution",
    eventDate: "2027-02-27",
    eventTime: "5:38 PM",
    endDate: "2027-02-27",
    publishedAt: "2026-11-29T14:15:00Z",
    targetMeals: 900,
    confirmedMealsDistributed: 0,
    status: "Open",
    isPublished: true,
    coordinates: [31.483, 74.323],
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A colourful prepared meal ready to be shared",
    summary: "A sample community meal route showing how organizers might coordinate food distribution across a neighbourhood.",
  },
  {
    slug: "ramadan-ration-kits-karachi",
    title: "Ramadan Ration Kits for Korangi",
    organizer: "Khair Household Support Circle",
    organizerVerifiedDemo: true,
    location: "Korangi, Karachi",
    locationFilter: "Karachi",
    category: "Ration",
    categorySlug: "ration",
    eventDate: "2027-02-18",
    eventTime: "11:00 AM",
    endDate: "2027-02-20",
    publishedAt: "2026-12-01T11:00:00Z",
    targetMeals: null,
    confirmedMealsDistributed: null,
    status: "Open",
    isPublished: true,
    coordinates: [24.827, 67.126],
    image: "https://images.unsplash.com/photo-1606787366850-de6330128bfc?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "Ingredients arranged for preparing food at home",
    summary: "A fictional grocery support campaign for assembling essential pantry items with local organizers.",
  },
  {
    slug: "eid-clothing-multan",
    title: "Eid Clothes, Chosen with Care",
    organizer: "Bright Morning Community Circle",
    organizerVerifiedDemo: false,
    location: "Multan, Punjab",
    locationFilter: "Other",
    category: "Eid Support",
    categorySlug: "eid-support",
    eventDate: "2027-03-19",
    eventTime: "10:00 AM",
    endDate: "2027-03-20",
    publishedAt: "2026-11-27T09:00:00Z",
    targetMeals: null,
    confirmedMealsDistributed: null,
    status: "Open",
    isPublished: true,
    coordinates: [30.157, 71.525],
    image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A shopper browsing a clothing rack",
    summary: "An example Eid clothing campaign focused on offering families choice, dignity, and a joyful celebration.",
  },
  {
    slug: "surplus-to-iftar-islamabad",
    title: "Surplus to Iftar: F-7 Collection",
    organizer: "Harvest Link Neighbourhood Network",
    organizerVerifiedDemo: true,
    location: "F-7, Islamabad",
    locationFilter: "Islamabad",
    category: "Food Rescue",
    categorySlug: "food-rescue",
    eventDate: "2027-02-24",
    eventTime: "4:30 PM",
    endDate: "2027-02-24",
    publishedAt: "2026-12-05T12:45:00Z",
    targetMeals: 360,
    confirmedMealsDistributed: 72,
    status: "Filling fast",
    isPublished: true,
    coordinates: [33.721, 73.061],
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A freshly prepared meal with vegetables and grains",
    summary: "A demo example of a food partner coordinating surplus food for timely pickup by community volunteers.",
  },
  {
    slug: "iftar-week-lahore-complete",
    title: "Neighbourhood Iftar Week",
    organizer: "The Neighbourhood Table Collective",
    organizerVerifiedDemo: true,
    location: "Gulberg, Lahore",
    locationFilter: "Lahore",
    category: "Iftar",
    categorySlug: "iftar",
    eventDate: "2026-03-12",
    eventTime: "5:51 PM",
    endDate: "2026-03-18",
    publishedAt: "2026-02-12T10:00:00Z",
    targetMeals: 500,
    confirmedMealsDistributed: 486,
    status: "Completed",
    isPublished: true,
    coordinates: [31.514, 74.354],
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A warmly lit dining space set for a shared meal",
    summary: "A completed fictional campaign used only to demonstrate how a past initiative might appear in the directory.",
  },
  {
    slug: "iftar-pantry-karachi",
    title: "Iftar Pantry and Family Meals",
    organizer: "Neighbourhood Care Partners",
    organizerVerifiedDemo: false,
    location: "Gulshan-e-Iqbal, Karachi",
    locationFilter: "Karachi",
    category: "Food Distribution",
    categorySlug: "food-distribution",
    eventDate: "2027-02-28",
    eventTime: "5:55 PM",
    endDate: "2027-02-28",
    publishedAt: "2026-12-06T09:00:00Z",
    targetMeals: 420,
    confirmedMealsDistributed: 0,
    status: "Closed",
    isPublished: true,
    coordinates: [24.921, 67.096],
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A bowl of fresh food prepared for a community meal",
    summary: "A fictional listing demonstrating a drive that has stopped accepting new volunteers while details remain visible.",
  },
  {
    slug: "unpublished-sample-drive",
    title: "Unpublished Sample Drive",
    organizer: "Demo Organization",
    organizerVerifiedDemo: false,
    location: "Islamabad",
    locationFilter: "Islamabad",
    category: "Iftar",
    categorySlug: "iftar",
    eventDate: "2027-02-26",
    eventTime: "5:40 PM",
    endDate: "2027-02-26",
    publishedAt: "2026-12-07T10:00:00Z",
    targetMeals: 100,
    confirmedMealsDistributed: 0,
    status: "Open",
    isPublished: false,
    coordinates: [33.7, 73.05],
    image: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1200&q=85",
    imageAlt: "A sample community meal",
    summary: "This record is intentionally unpublished and must never appear in the public directory or map.",
  },
];

const campaignActionDetails: Record<
  string,
  Pick<
    DemoCampaign,
    | "id"
    | "currency"
    | "amountTarget"
    | "amountPledged"
    | "amountReceived"
    | "requiredContributions"
    | "volunteerRequirements"
    | "availableShifts"
    | "approvedContactMethod"
  >
> = {
  "iftar-dastarkhwan-g10": {
    id: "RC-DEMO-001", currency: "PKR", amountTarget: 250000, amountPledged: 172000, amountReceived: 94000,
    requiredContributions: ["Meal ingredients", "Dates and drinking water", "Serving volunteers"],
    volunteerRequirements: ["Arrive for the selected shift", "Follow the organizer's food-safety guidance"],
    availableShifts: [
      { id: "meal-prep", label: "Meal preparation and packing", time: "2:00 PM to 4:00 PM", availableSpots: 6 },
      { id: "welcome", label: "Guest welcome and serving", time: "4:45 PM to 7:00 PM", availableSpots: 4 },
    ],
    approvedContactMethod: null,
  },
  "sehri-shift-workers-rawalpindi": {
    id: "RC-DEMO-002", currency: "PKR", amountTarget: 165000, amountPledged: 120000, amountReceived: 80000,
    requiredContributions: ["Portable meal boxes", "Fruit and water", "Pre-dawn packing help"],
    volunteerRequirements: ["Be available before dawn", "Follow the organizer's food-safety guidance"],
    availableShifts: [
      { id: "packing", label: "Meal packing", time: "2:30 AM to 3:30 AM", availableSpots: 5 },
      { id: "handover", label: "Collection handover", time: "3:30 AM to 4:30 AM", availableSpots: 3 },
    ],
    approvedContactMethod: null,
  },
  "community-meal-route-lahore": {
    id: "RC-DEMO-003", currency: "PKR", amountTarget: 420000, amountPledged: 302000, amountReceived: 204000,
    requiredContributions: ["Prepared meal portions", "Reusable serving supplies", "Route volunteers"],
    volunteerRequirements: ["Attend a short organizer briefing", "Be able to assist with meal distribution"],
    availableShifts: [
      { id: "sort", label: "Meal sorting and packing", time: "2:30 PM to 4:30 PM", availableSpots: 8 },
      { id: "distribution", label: "Community distribution", time: "4:45 PM to 6:45 PM", availableSpots: 5 },
    ],
    approvedContactMethod: null,
  },
  "ramadan-ration-kits-karachi": {
    id: "RC-DEMO-004", currency: "PKR", amountTarget: 300000, amountPledged: 221000, amountReceived: 150000,
    requiredContributions: ["Rice, flour, and pulses", "Cooking oil and pantry staples", "Kit packing supplies"],
    volunteerRequirements: ["Help assemble grocery kits", "Follow organizer guidance for respectful handover"],
    availableShifts: [
      { id: "kit-packing", label: "Ration kit assembly", time: "9:00 AM to 11:30 AM", availableSpots: 7 },
      { id: "inventory", label: "Stock and kit check", time: "11:30 AM to 1:00 PM", availableSpots: 3 },
    ],
    approvedContactMethod: null,
  },
  "eid-clothing-multan": {
    id: "RC-DEMO-005", currency: "PKR", amountTarget: 275000, amountPledged: 201000, amountReceived: 168000,
    requiredContributions: ["New or carefully prepared clothing", "Gift essentials", "Sorting volunteers"],
    volunteerRequirements: ["Help organize items by type and size", "Respect family choice and privacy"],
    availableShifts: [
      { id: "sorting", label: "Clothing sort and display", time: "9:00 AM to 11:00 AM", availableSpots: 4 },
      { id: "event-support", label: "Family event support", time: "11:00 AM to 1:00 PM", availableSpots: 6 },
    ],
    approvedContactMethod: null,
  },
  "surplus-to-iftar-islamabad": {
    id: "RC-DEMO-006", currency: "PKR", amountTarget: 125000, amountPledged: 86000, amountReceived: 62000,
    requiredContributions: ["Safe-to-share surplus food", "Food-safe packaging", "Pickup coordination volunteers"],
    volunteerRequirements: ["Follow food handling instructions", "Confirm pickup timing with the organizer"],
    availableShifts: [
      { id: "collection", label: "Collection and sorting", time: "3:30 PM to 5:00 PM", availableSpots: 3 },
      { id: "handoff", label: "Community handover", time: "5:00 PM to 6:00 PM", availableSpots: 4 },
    ],
    approvedContactMethod: null,
  },
  "iftar-week-lahore-complete": {
    id: "RC-DEMO-007", currency: "PKR", amountTarget: 200000, amountPledged: 200000, amountReceived: 200000,
    requiredContributions: ["Past sample campaign; contributions closed"],
    volunteerRequirements: ["This sample campaign is complete"],
    availableShifts: [],
    approvedContactMethod: null,
  },
  "iftar-pantry-karachi": {
    id: "RC-DEMO-008", currency: "PKR", amountTarget: 350000, amountPledged: 350000, amountReceived: 340000,
    requiredContributions: ["Pantry staples", "Family meal packs", "Packing supplies"],
    volunteerRequirements: ["This sample campaign is not accepting new volunteers"],
    availableShifts: [],
    approvedContactMethod: null,
  },
  "unpublished-sample-drive": {
    id: "RC-DEMO-009", currency: "PKR", amountTarget: 50000, amountPledged: 0, amountReceived: 0,
    requiredContributions: ["Unpublished sample content"],
    volunteerRequirements: ["Not available"],
    availableShifts: [],
    approvedContactMethod: null,
  },
};

export const demoCampaigns: DemoCampaign[] = campaignSeeds.map((campaign) => ({
  ...campaign,
  ...campaignActionDetails[campaign.slug],
  description: campaign.summary,
}));

export const demoImpact = [
  { value: "600", label: "meal target in a sample drive" },
  { value: "24", label: "volunteer places in a sample plan" },
  { value: "4", label: "example community campaigns" },
];
