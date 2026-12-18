export type ListingIntent = "selling" | "buying" | "other";

export type SoldStatus = "active" | "partial" | "sold";

export type ListingCategory =
  | "Phones & Tablets"
  | "Laptops & Tech"
  | "Gaming"
  | "Cars & Motors"
  | "Furniture & Home"
  | "Appliances"
  | "Watches & Fashion"
  | "Tickets & Events"
  | "Sports & Fitness"
  | "Services & Other";

export const ALL_CATEGORIES: ListingCategory[] = [
  "Phones & Tablets",
  "Laptops & Tech",
  "Gaming",
  "Cars & Motors",
  "Furniture & Home",
  "Appliances",
  "Watches & Fashion",
  "Tickets & Events",
  "Sports & Fitness",
  "Services & Other",
];

export interface BodyLine {
  text: string;
  struck: boolean;
}

export interface Listing {
  id: string;
  postId: string;
  subreddit: string;
  title: string;
  cleanTitle: string;
  url: string;
  author: string;
  postedAt: string; // ISO UTC
  flair: string | null;
  intent: ListingIntent;
  soldStatus: SoldStatus;
  soldReason: string | null;
  struckCount: number;
  priceAmount: number | null;
  priceLabel: string | null; // e.g. "AED 3,900", "Free", null
  negotiable: boolean;
  category: ListingCategory;
  location: string;
  snippet: string;
  bodyLines: BodyLine[];
  images: string[];
  hasGallery: boolean;
  multiItem: boolean;
  bundleCount: number;
  bundleTitle: string | null;
}

export interface ListingsPayload {
  dateLabel: string; // e.g. "Tuesday, 15 Dec 2026"
  uaeDayStartIso: string;
  threeDaysStartIso: string;
  sevenDaysStartIso: string;
  fetchedAt: string;
  subredditsChecked: string[];
  listings: Listing[];
  rawPostCount: number;
  enrichedPostCount?: number; // posts cleaned up by Claude in this refresh
  enrichStats?: Record<string, number>; // per-batch outcomes, e.g. { ok: 30, http_429: 2 }
  creditsUsed: number;
  cached: boolean;
}
