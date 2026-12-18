import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import seedListings from "@/data/seed-listings.json";
import { enrichAndSplitListings } from "./enrich";
import type { BodyLine, Listing, ListingCategory, ListingIntent, ListingsPayload, SoldStatus } from "./types";

const CONTEXT_BASE = "https://api.context.dev/v1";
const CACHE_FILE = path.join(os.tmpdir(), "uae-reddit-week-v3.json");
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
// Hard budget for a live refresh so it always finishes well inside the function limit
const SCRAPE_BUDGET_MS = 150_000;
let inFlightScrape: Promise<ListingsPayload> | null = null;

interface SubredditConfig {
  name: string;
  classifiedsOnly: boolean;
  defaultLocation: string;
  fetchTopWeek: boolean;
}

const SUBREDDITS: SubredditConfig[] = [
  { name: "dubaiclassifieds", classifiedsOnly: true, defaultLocation: "Dubai", fetchTopWeek: true },
  { name: "UAEclassifieds", classifiedsOnly: true, defaultLocation: "UAE", fetchTopWeek: true },
  { name: "SecondHandDubai", classifiedsOnly: true, defaultLocation: "Dubai", fetchTopWeek: false },
  { name: "UAEmarketplace", classifiedsOnly: true, defaultLocation: "UAE", fetchTopWeek: false },
  { name: "DubaiPetrolHeads", classifiedsOnly: false, defaultLocation: "Dubai", fetchTopWeek: true },
  { name: "dubaigaming", classifiedsOnly: false, defaultLocation: "Dubai", fetchTopWeek: true },
];

export function getUaeTimeWindows(now = new Date()) {
  const uaeOffsetMs = 4 * 60 * 60 * 1000;
  const uaeNow = new Date(now.getTime() + uaeOffsetMs);
  const year = uaeNow.getUTCFullYear();
  const month = uaeNow.getUTCMonth();
  const day = uaeNow.getUTCDate();
  const uaeMidnightUtc = new Date(Date.UTC(year, month, day, 0, 0, 0) - uaeOffsetMs);
  const dayMs = 24 * 60 * 60 * 1000;
  const threeDaysStartUtc = new Date(uaeMidnightUtc.getTime() - 2 * dayMs); // today + 2 prior days = 3 days
  const sevenDaysStartUtc = new Date(uaeMidnightUtc.getTime() - 6 * dayMs); // today + 6 prior days = 7 days

  const dateLabel = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dubai",
  }).format(now);

  return { uaeMidnightUtc, threeDaysStartUtc, sevenDaysStartUtc, dateLabel };
}

interface ScrapeResponse {
  markdown?: { data?: string };
  images?: { data?: Array<{ url?: string; alt?: string | null }> };
}

async function contextScrape(url: string, withImages = true, timeoutMs = 30_000): Promise<ScrapeResponse | null> {
  const apiKey = process.env.CONTEXT_DEV_API_KEY;
  if (!apiKey) {
    throw new Error("CONTEXT_DEV_API_KEY is not set");
  }

  const res = await fetch(`${CONTEXT_BASE}/web/scrape`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      url,
      formats: {
        markdown: true,
        images: withImages,
      },
    }),
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!res.ok) {
    console.error(`[scrape] ${url} -> HTTP ${res.status}`);
    return null;
  }
  return (await res.json()) as ScrapeResponse;
}

function unescapeMarkdown(text: string): string {
  return text
    .replace(/\\([\[\]()*_~`#>-])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function stripTitlePrefix(title: string): string {
  return (
    title
      .replace(/^\s*[\[\(]?\s*(?:WTS|WTB|WTT|FS|LF|FOR SALE|SELLING|BUYING|WANTED|SOLD)\s*[\]\)]?\s*[:\-–—]?\s*/i, "")
      .trim() || title
  );
}

function detectIntent(title: string, flair: string | null, body: string): ListingIntent {
  const f = (flair || "").toLowerCase();
  const t = title.toLowerCase();

  if (
    /\b(wtb|buying|looking for|wanted|lf|iso)\b/i.test(f) ||
    /^\s*[\[\(]?\s*(wtb|lf|buying|wanted)\b/i.test(t) ||
    /\b(looking to buy|want to buy|anyone selling)\b/i.test(t)
  ) {
    return "buying";
  }
  if (
    /\b(wts|selling|for sale|fs|sale)\b/i.test(f) ||
    /^\s*[\[\(]?\s*(wts|fs|selling|for sale)\b/i.test(t) ||
    /\b(for sale|selling)\b/i.test(t)
  ) {
    return "selling";
  }
  if (/\b(hiring|job|for hire|service|promo|offer)\b/i.test(f)) {
    return "other";
  }
  if (/\b(aed|dhs|dirham|price)\b/i.test(title) || /\b(selling|for sale|wts)\b/i.test(body.slice(0, 200))) {
    return "selling";
  }
  return "other";
}

function parseBodyLines(body: string): BodyLine[] {
  const rawLines = body.split("\n");
  const result: BodyLine[] = [];

  for (const raw of rawLines) {
    // Drop pure media/gallery URL lines
    const withoutLinks = raw
      .replace(/\[https?:\/\/[^\]]+\]\([^)]+\)/g, "")
      .replace(/https?:\/\/\S+/g, "")
      .trim();
    if (!withoutLinks) continue;

    // Detect markdown strikethrough ~~...~~ or escaped \~\~...\~\~
    const normalized = withoutLinks.replace(/\\~/g, "~");
    const hasStrike = /~~[^~]+~~/.test(normalized);
    const cleaned = normalized
      .replace(/~~/g, "")
      .replace(/[*_`#>]/g, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleaned) continue;
    result.push({ text: cleaned, struck: hasStrike });
  }
  return result.slice(0, 40);
}

function detectSoldStatus(
  title: string,
  flair: string | null,
  bodyLines: BodyLine[],
): { soldStatus: SoldStatus; soldReason: string | null; struckCount: number } {
  const f = (flair || "").toLowerCase();
  const t = title.toLowerCase();
  const struckCount = bodyLines.filter((l) => l.struck).length;

  if (/\b(sold|closed|expired|completed|taken|gone)\b/i.test(f)) {
    return { soldStatus: "sold", soldReason: `Flair: ${flair}`, struckCount };
  }
  if (/^\s*[\[\(]?\s*sold\b|\[\s*sold\s*\]|\(\s*sold\s*\)|\bsold\s*out\b/i.test(t) || /~~.+~~/.test(title)) {
    return { soldStatus: "sold", soldReason: "Marked sold in title", struckCount };
  }

  const bodyJoined = bodyLines.map((l) => l.text).join("\n");
  if (/^\s*\[(deleted|removed)\]\s*$/i.test(bodyJoined.trim())) {
    return { soldStatus: "sold", soldReason: "Post removed", struckCount };
  }
  if (/(?:^|\n)\s*(?:edit|update)?\s*[:\-–]?\s*(?:all\s+)?sold\b/i.test(bodyJoined)) {
    return { soldStatus: "sold", soldReason: "Updated as sold", struckCount };
  }

  if (struckCount > 0) {
    if (struckCount >= bodyLines.length && bodyLines.length <= 3) {
      return { soldStatus: "sold", soldReason: "Crossed out in post", struckCount };
    }
    return {
      soldStatus: "partial",
      soldReason: `${struckCount} ${struckCount === 1 ? "line" : "lines"} crossed out`,
      struckCount,
    };
  }

  return { soldStatus: "active", soldReason: null, struckCount: 0 };
}

function extractPrice(title: string, body: string): {
  amount: number | null;
  label: string | null;
  negotiable: boolean;
} {
  const combined = `${title}\n${body}`;
  const negotiable = /\b(neg|negotiable|obo|ono|or best offer)\b/i.test(combined);

  if (/\b(free|giveaway|aed\s*0)\b/i.test(title)) {
    return { amount: 0, label: "Free", negotiable: false };
  }

  const patterns = [
    /\b(?:AED|DHS|DIRHAMS?)\s*[:.]?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\b/i,
    /\b(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\s*(?:AED|DHS|DIRHAMS?)\b/i,
    /\b(?:price|asking|selling\s*(?:for|at))\s*[:\-–]?\s*(?:AED|DHS)?\s*(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(k)?\b/i,
    /\b(\d{2,6})\/-\b/,
  ];

  for (const source of [title, body]) {
    for (const re of patterns) {
      const m = source.match(re);
      if (m) {
        let num = Number(m[1].replace(/,/g, ""));
        if (m[2]?.toLowerCase() === "k") num *= 1000;
        if (Number.isFinite(num) && num >= 1 && num <= 50_000_000) {
          const rounded = Math.round(num);
          return {
            amount: rounded,
            label: `AED ${rounded.toLocaleString("en-US")}`,
            negotiable,
          };
        }
      }
    }
  }

  return { amount: null, label: null, negotiable };
}

function detectCategory(subreddit: string, title: string, body: string): ListingCategory {
  if (subreddit.toLowerCase() === "dubaipetrolheads") return "Cars & Motors";
  if (subreddit.toLowerCase() === "dubaigaming") return "Gaming";

  const text = `${title} ${body.slice(0, 400)}`.toLowerCase();

  if (/\b(iphone|samsung|galaxy|pixel|ipad|tablet|airpods|oneplus|xiaomi|huawei|z fold|z flip|phone)\b/.test(text)) {
    return "Phones & Tablets";
  }
  if (/\b(ps5|ps4|playstation|xbox|nintendo|switch|steam deck|rtx|gtx|gpu|gaming pc|sim racing|moza|logitech|fanatec|controller)\b/.test(text)) {
    return "Gaming";
  }
  if (/\b(macbook|laptop|thinkpad|dell|asus|lenovo|hp|imac|monitor|camera|sony a7|canon|lens|drone|dji|router|ssd|ram|pc|keyboard|mouse|speaker|headphone|bose|wh-1000)\b/.test(text)) {
    return "Laptops & Tech";
  }
  if (/\b(car|suv|sedan|nissan|toyota|bmw|mercedes|porsche|lexus|honda|ford|jeep|patrol|land cruiser|motorcycle|scooter|e-scooter|tyre|tire|rims|exhaust|dashcam)\b/.test(text)) {
    return "Cars & Motors";
  }
  if (/\b(fridge|refrigerator|washer|washing machine|dishwasher|microwave|air fryer|coffee machine|espresso|vacuum|dyson|air purifier|oven|blender|appliance)\b/.test(text)) {
    return "Appliances";
  }
  if (/\b(sofa|couch|bed|mattress|ikea|desk|chair|table|furniture|wardrobe|tv|oled|bookshelf|rug|lamp|curtain)\b/.test(text)) {
    return "Furniture & Home";
  }
  if (/\b(ticket|tickets|concert|f1|formula 1|coldplay|festival|pass|voucher|vip|event|match|show)\b/.test(text)) {
    return "Tickets & Events";
  }
  if (/\b(watch|apple watch|rolex|omega|seiko|tissot|casio|g-shock|bag|handbag|sneakers|shoes|nike|adidas|jordan|perfume|fragrance|sunglasses|jacket|dress|abayas?)\b/.test(text)) {
    return "Watches & Fashion";
  }
  if (/\b(bicycle|bike|treadmill|dumbbell|weights|gym|padel|tennis|golf|camping|tent|kayak|fitness)\b/.test(text)) {
    return "Sports & Fitness";
  }
  return "Services & Other";
}

function detectLocation(defaultLoc: string, title: string, body: string): string {
  const text = `${title} ${body.slice(0, 500)}`;
  const areas: Array<[RegExp, string]> = [
    [/\b(abu\s*dhabi|yas island|saadiyat|al reem|khalifa city)\b/i, "Abu Dhabi"],
    [/\b(sharjah|aljada|muwaileh|al majaz)\b/i, "Sharjah"],
    [/\b(ajman)\b/i, "Ajman"],
    [/\b(ras al khaimah|\brak\b)\b/i, "Ras Al Khaimah"],
    [/\b(fujairah)\b/i, "Fujairah"],
    [/\b(al ain)\b/i, "Al Ain"],
    [
      /\b(dubai marina|jbr|jlt|downtown dubai|business bay|jvc|palm jumeirah|difc|deira|bur dubai|al barsha|motor city|sports city|silicon oasis|dso|internet city|karama|mirdif|dubai hills|al quoz|sheikh zayed road|szr|dubai)\b/i,
      "Dubai",
    ],
  ];
  for (const [re, label] of areas) {
    if (re.test(text)) return label;
  }
  return defaultLoc;
}

function isGoodPhotoUrl(url: string): boolean {
  if (!url || !url.startsWith("https://")) return false;
  if (/styles\.redditmedia\.com|redditstatic\.com|communityIcon|profileIcon|avatar|emoji|award|snoo/i.test(url)) {
    return false;
  }
  return /i\.redd\.it|preview\.redd\.it|external-preview\.redd\.it|i\.imgur\.com/i.test(url);
}

function parseSubredditMarkdown(
  md: string,
  feedImages: string[],
  config: SubredditConfig,
  uaeMidnightUtc: Date,
): Listing[] {
  const headerRe =
    /^## \[([^\n]+?)\]\((https:\/\/www\.reddit\.com\/r\/[^/]+\/comments\/([a-z0-9]+)\/[^)]*)\)\s*$/gm;
  const matches = [...md.matchAll(headerRe)];
  const listings: Listing[] = [];

  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const rawTitle = m[1];
    const url = m[2];
    const postId = m[3];
    const blockStart = (m.index ?? 0) + m[0].length;
    const blockEnd = i + 1 < matches.length ? (matches[i + 1].index ?? md.length) : md.length;
    const block = md.slice(blockStart, blockEnd).trim();

    const lines = block.split("\n");
    const metaLineIdx = lines.findIndex((l) => l.includes("·") && /\d{4}-\d{2}-\d{2}T/.test(l));
    if (metaLineIdx === -1) continue;

    const metaLine = lines[metaLineIdx];
    const parts = metaLine.split("·").map((p) => p.trim());
    const datePart = parts.find((p) => /^\d{4}-\d{2}-\d{2}T/.test(p));
    if (!datePart) continue;

    const postedDate = new Date(datePart);
    if (Number.isNaN(postedDate.getTime()) || postedDate < uaeMidnightUtc) {
      continue;
    }

    const authorPart = parts.find((p) => p.startsWith("u/")) || "u/unknown";
    const dateIdx = parts.indexOf(datePart);
    const flair = dateIdx >= 0 && parts.length > dateIdx + 1 ? parts.slice(dateIdx + 1).join(" · ") : null;

    const bodyText = lines.slice(metaLineIdx + 1).join("\n").trim();
    const title = unescapeMarkdown(rawTitle);
    const intent = detectIntent(title, flair, bodyText);

    if (!config.classifiedsOnly) {
      const explicitFlair = /\b(wts|wtb|for sale|selling|buying|classified|marketplace)\b/i.test(flair || "");
      const explicitTitle = /^\s*[\[\(]?\s*(wts|wtb|fs|lf|for sale|selling)\b/i.test(title);
      if (!explicitFlair && !explicitTitle) {
        continue;
      }
    }

    const bodyLines = parseBodyLines(bodyText);
    const sold = detectSoldStatus(title, flair, bodyLines);

    const images: string[] = [];
    const urlMatches = bodyText.matchAll(/https?:\/\/[^\s)\]]+/g);
    let hasGallery = false;
    for (const um of urlMatches) {
      const candidate = um[0].replace(/[.,;]+$/, "");
      if (candidate.includes("/gallery/")) {
        hasGallery = true;
      } else if (isGoodPhotoUrl(candidate) && !images.includes(candidate)) {
        images.push(candidate);
      }
    }

    if (images.length === 0) {
      const slugMatch = url.match(/\/comments\/[a-z0-9]+\/([^/]+)\/?/);
      const slug = slugMatch?.[1]?.replace(/_/g, "-").toLowerCase();
      if (slug && slug.length >= 6) {
        const prefix = slug.slice(0, 24);
        const matched = feedImages.filter((u) => u.toLowerCase().includes(prefix));
        for (const img of matched) {
          if (!images.includes(img)) images.push(img);
        }
      }
    }

    const price = extractPrice(title, bodyText);
    const snippet = bodyLines
      .filter((l) => !l.struck)
      .map((l) => l.text)
      .join(" ")
      .slice(0, 200);

    listings.push({
      id: postId,
      postId,
      subreddit: `r/${config.name}`,
      title,
      cleanTitle: stripTitlePrefix(title),
      url,
      author: authorPart,
      postedAt: postedDate.toISOString(),
      flair,
      intent,
      soldStatus: sold.soldStatus,
      soldReason: sold.soldReason,
      struckCount: sold.struckCount,
      priceAmount: price.amount,
      priceLabel: price.label,
      negotiable: price.negotiable,
      category: detectCategory(config.name, title, bodyText),
      location: detectLocation(config.defaultLocation, title, bodyText),
      snippet,
      bodyLines,
      images: images.slice(0, 8),
      hasGallery,
      multiItem: false,
      bundleCount: 1,
      bundleTitle: null,
    });
  }

  return listings;
}

async function resolveGalleryImages(listings: Listing[]): Promise<number> {
  const needsImages = listings.filter((l) => l.hasGallery && l.images.length === 0).slice(0, 12);
  if (needsImages.length === 0) return 0;

  let credits = 0;
  // Run all lookups at once with a short timeout so slow galleries never block the refresh
  {
    await Promise.all(
      needsImages.map(async (item) => {
        try {
          const res = await contextScrape(item.url, true, 15_000);
          credits += 1;
          const imgs = (res?.images?.data ?? [])
            .map((im) => im.url ?? "")
            .filter(isGoodPhotoUrl);
          const seen = new Set<string>();
          const picked: string[] = [];
          for (const u of imgs) {
            const key = u.split("?")[0].split("/").pop() || u;
            if (seen.has(key)) continue;
            seen.add(key);
            picked.push(u);
          }
          if (picked.length > 0) {
            item.images = picked.slice(0, 8);
          }
        } catch {
          // Ignore individual gallery lookup failures
        }
      }),
    );
  }
  return credits;
}

function readCache(uaeDayStartIso: string): ListingsPayload | null {
  try {
    if (!fs.existsSync(CACHE_FILE)) return null;
    const raw = JSON.parse(fs.readFileSync(CACHE_FILE, "utf-8")) as ListingsPayload;
    if (raw.uaeDayStartIso !== uaeDayStartIso || !raw.sevenDaysStartIso) return null;
    const age = Date.now() - new Date(raw.fetchedAt).getTime();
    if (age > CACHE_TTL_MS) return null;
    return { ...raw, cached: true };
  } catch {
    return null;
  }
}

function writeCache(payload: ListingsPayload) {
  try {
    fs.writeFileSync(CACHE_FILE, JSON.stringify(payload));
  } catch {
    // non-fatal
  }
}

async function runLiveScrape(): Promise<ListingsPayload> {
  const startedAt = Date.now();
  const { uaeMidnightUtc, threeDaysStartUtc, sevenDaysStartUtc, dateLabel } = getUaeTimeWindows();
  const uaeDayStartIso = uaeMidnightUtc.toISOString();
  const threeDaysStartIso = threeDaysStartUtc.toISOString();
  const sevenDaysStartIso = sevenDaysStartUtc.toISOString();

  let creditsUsed = 0;

  const jobs: Array<{ cfg: SubredditConfig; url: string }> = [];
  for (const cfg of SUBREDDITS) {
    jobs.push({ cfg, url: `https://www.reddit.com/r/${cfg.name}/new/` });
    if (cfg.fetchTopWeek) {
      jobs.push({ cfg, url: `https://www.reddit.com/r/${cfg.name}/top/?t=week` });
    }
  }

  const perJobResults = await Promise.all(
    jobs.map(async ({ cfg, url }) => {
      try {
        const res = await contextScrape(url, true, 25_000);
        creditsUsed += 1;
        const md = res?.markdown?.data ?? "";
        const feedImages = (res?.images?.data ?? [])
          .map((im) => im.url ?? "")
          .filter(isGoodPhotoUrl);
        return parseSubredditMarkdown(md, feedImages, cfg, sevenDaysStartUtc);
      } catch (err) {
        console.error(`[scrape] ${url} failed:`, err instanceof Error ? err.message : err);
        return [] as Listing[];
      }
    }),
  );

  const byId = new Map<string, Listing>();
  for (const list of perJobResults) {
    for (const item of list) {
      const existing = byId.get(item.postId);
      if (!existing) {
        byId.set(item.postId, item);
      } else if (existing.images.length === 0 && item.images.length > 0) {
        existing.images = item.images;
      }
    }
  }

  const rawListings = [...byId.values()].sort(
    (a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime(),
  );

  if (rawListings.length === 0) {
    throw new Error("Reddit scrape returned no posts (Context.dev may be failing or out of credits)");
  }

  creditsUsed += await resolveGalleryImages(rawListings);

  // Split multi-item posts, clean titles, improve categorization, and detect per-item sold/strikethrough
  // Enrichment gets whatever time is left in the budget; unfinished batches fall back to heuristics
  const { listings, enrichedPostCount, enrichStats } = await enrichAndSplitListings(rawListings, startedAt + SCRAPE_BUDGET_MS);


  const payload: ListingsPayload = {
    dateLabel,
    uaeDayStartIso,
    threeDaysStartIso,
    sevenDaysStartIso,
    fetchedAt: new Date().toISOString(),
    subredditsChecked: SUBREDDITS.map((s) => `r/${s.name}`),
    listings,
    rawPostCount: rawListings.length,
    enrichedPostCount,
    enrichStats,
    creditsUsed,
    cached: false,
  };

  writeCache(payload);
  return payload;
}

export async function getTodayListings(forceRefresh = false): Promise<ListingsPayload> {
  const { uaeMidnightUtc } = getUaeTimeWindows();
  const uaeDayStartIso = uaeMidnightUtc.toISOString();

  if (!forceRefresh) {
    const cached = readCache(uaeDayStartIso);
    if (cached) return cached;

    // Instant cold-start fallback to bundled snapshot when available
    const seed = seedListings as unknown as ListingsPayload;
    if (seed && Array.isArray(seed.listings) && seed.listings.length > 0) {
      return { ...seed, cached: true };
    }
  }

  if (!inFlightScrape) {
    inFlightScrape = runLiveScrape().finally(() => {
      inFlightScrape = null;
    });
  }
  return inFlightScrape;
}
