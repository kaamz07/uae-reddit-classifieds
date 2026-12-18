import { ALL_CATEGORIES, type Listing, type ListingCategory, type ListingIntent, type SoldStatus } from "./types";

interface ExtractedItem {
  title: string;
  priceAmount: number | null;
  negotiable: boolean;
  category: ListingCategory;
  intent: ListingIntent;
  soldStatus: SoldStatus;
  soldReason: string | null;
  location: string | null;
  summary: string;
}

interface PostExtraction {
  postId: string;
  items: ExtractedItem[];
}

const VALID_CATEGORIES = new Set<string>(ALL_CATEGORIES);

function normalizeCategory(cat: string | undefined, fallback: ListingCategory): ListingCategory {
  if (cat && VALID_CATEGORIES.has(cat)) return cat as ListingCategory;
  return fallback;
}

function formatPrice(amount: number | null): string | null {
  if (amount == null || !Number.isFinite(amount)) return null;
  if (amount === 0) return "Free";
  if (amount < 0 || amount > 50_000_000) return null;
  return `AED ${Math.round(amount).toLocaleString("en-US")}`;
}

export type EnrichStats = Record<string, number>;

function bump(stats: EnrichStats, key: string) {
  stats[key] = (stats[key] ?? 0) + 1;
}

const SAVE_LISTINGS_TOOL = {
  name: "save_listings",
  description: "Save the cleaned marketplace product cards for every post in the batch.",
  input_schema: {
    type: "object",
    properties: {
      posts: {
        type: "array",
        items: {
          type: "object",
          properties: {
            postId: { type: "string" },
            items: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  priceAmount: { type: ["integer", "null"] },
                  negotiable: { type: "boolean" },
                  category: { type: "string", enum: ALL_CATEGORIES },
                  intent: { type: "string", enum: ["selling", "buying", "other"] },
                  soldStatus: { type: "string", enum: ["active", "partial", "sold"] },
                  soldReason: { type: ["string", "null"] },
                  location: { type: ["string", "null"] },
                  summary: { type: "string" },
                },
                required: ["title", "priceAmount", "category", "intent", "soldStatus", "summary"],
              },
            },
          },
          required: ["postId", "items"],
        },
      },
    },
    required: ["posts"],
  },
};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function callClaudeBatch(
  posts: Listing[],
  deadline: number,
  stats: EnrichStats,
): Promise<Map<string, ExtractedItem[]>> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const out = new Map<string, ExtractedItem[]>();
  if (!apiKey || posts.length === 0) return out;

  const compactInput = posts.map((p) => ({
    postId: p.postId,
    subreddit: p.subreddit,
    flair: p.flair,
    title: p.title,
    body: p.bodyLines
      .map((l) => (l.struck ? `~~${l.text}~~` : l.text))
      .join("\n")
      .slice(0, 1400),
  }));

  const systemPrompt = `You clean and structure UAE Reddit classifieds posts into individual marketplace product cards.
Call the save_listings tool once with every post: one entry per postId, each with its items.

Rules:
1. MULTI-ITEM SPLITTING: If a post lists multiple distinct products for sale (e.g. a moving-out sale, bundle of 3+ separate items with individual names/prices), output ONE item object per product (up to 8 items max per post). If it's a single product (or a cohesive single setup sold together like "PS5 + 2 controllers for AED 1500"), output 1 item.
2. CLEAN TITLE: Short, crisp marketplace product title (no [WTS]/[WTB] prefixes, no price repeated in the title, no ALL CAPS shouting).
3. PRICE: Extract numeric AED price as integer (0 if explicitly Free, null if not stated or "DM for price"). Convert "3.9k" -> 3900.
4. CATEGORY: Must be one of: ${ALL_CATEGORIES.join(", ")}. Pick the most accurate specific category for THAT product.
5. INTENT: "selling" (for sale / WTS), "buying" (looking to buy / WTB / wanted), or "other" (services, promos, hiring, general).
6. SOLD / STRIKETHROUGH DETECTION:
   - If the post flair, title, or body says SOLD / Closed / Taken / Gone / [deleted] / [removed], OR if a specific item line is wrapped in ~~strikethrough~~ or labeled SOLD next to it, set soldStatus: "sold" and soldReason (e.g. "Crossed out in post" or "Marked sold").
   - If a single-item post says some accessories sold, or a bundle wasn't split and some parts are crossed out, set soldStatus: "partial".
   - Otherwise "active".
7. LOCATION: UAE emirate or Dubai area if mentioned (e.g. "Dubai Marina", "Abu Dhabi", "Sharjah", "Dubai"), else null.
8. SUMMARY: One clean sentence (<= 110 chars) describing condition/specs, no markdown.`;

  // Retry rate limits (429), overloads (529) and server errors with backoff while time remains
  let res: Response | null = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < 8_000) {
      bump(stats, "out_of_time");
      return out;
    }
    try {
      res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-haiku-4-5-20251001",
          max_tokens: 8192,
          temperature: 0,
          system: systemPrompt,
          // Forcing a tool call makes the API return structured, always-parseable input
          tools: [SAVE_LISTINGS_TOOL],
          tool_choice: { type: "tool", name: SAVE_LISTINGS_TOOL.name },
          messages: [
            {
              role: "user",
              content: JSON.stringify(compactInput),
            },
          ],
        }),
        signal: AbortSignal.timeout(Math.min(60_000, remaining)),
      });
    } catch (err) {
      bump(stats, err instanceof Error && err.name === "TimeoutError" ? "timeout" : "network_error");
      return out;
    }
    if (res.ok) break;
    const retryable = res.status === 429 || res.status === 529 || res.status >= 500;
    bump(stats, `http_${res.status}`);
    console.error(`[enrich] Anthropic HTTP ${res.status} (attempt ${attempt + 1})`);
    if (!retryable) return out;
    const retryAfter = Number(res.headers.get("retry-after"));
    const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2 ** attempt * 2000;
    await sleep(Math.min(waitMs, 15_000) + Math.random() * 1000);
    res = null;
  }
  if (!res || !res.ok) return out;

  const json = (await res.json()) as {
    content?: Array<{ type: string; text?: string; name?: string; input?: { posts?: PostExtraction[] } }>;
    stop_reason?: string;
  };
  if (json.stop_reason === "max_tokens") {
    bump(stats, "truncated");
    console.error(`[enrich] output truncated for a batch of ${posts.length} posts`);
  }
  const toolUse = json.content?.find((c) => c.type === "tool_use" && c.name === SAVE_LISTINGS_TOOL.name);
  const parsed = toolUse?.input?.posts;
  if (!Array.isArray(parsed)) {
    bump(stats, "no_tool_output");
    console.error(`[enrich] no structured output for a batch of ${posts.length} posts`);
    return out;
  }
  for (const entry of parsed) {
    if (entry?.postId && Array.isArray(entry.items) && entry.items.length > 0) {
      out.set(String(entry.postId), entry.items);
    }
  }
  bump(stats, "ok");

  return out;
}

function rotateImages(images: string[], offset: number): string[] {
  if (images.length <= 1 || offset === 0) return images;
  const shift = offset % images.length;
  return [...images.slice(shift), ...images.slice(0, shift)];
}

export async function enrichAndSplitListings(
  rawListings: Listing[],
  deadline = Date.now() + 60_000,
): Promise<{ listings: Listing[]; enrichedPostCount: number; enrichStats: EnrichStats }> {
  if (!process.env.ANTHROPIC_API_KEY || rawListings.length === 0) {
    return { listings: rawListings, enrichedPostCount: 0, enrichStats: {} };
  }

  // Small batches keep each call fast and well under the output limit, so a single
  // truncated response can't wipe out a large group of posts
  const BATCH_SIZE = 8;
  const batches: Listing[][] = [];
  for (let i = 0; i < rawListings.length; i += BATCH_SIZE) {
    batches.push(rawListings.slice(i, i + BATCH_SIZE));
  }

  const maps: Array<Map<string, ExtractedItem[]>> = [];
  // Worker pool: keep up to CONCURRENCY calls in flight, start new batches until the deadline
  const stats: EnrichStats = {};
  const CONCURRENCY = 8;
  let next = 0;
  async function worker() {
    while (next < batches.length) {
      const remaining = deadline - Date.now();
      if (remaining < 10_000) return; // out of time: remaining posts keep heuristic parsing
      const batch = batches[next++];
      const result = await callClaudeBatch(batch, deadline, stats).catch((err) => {
        console.error("[enrich] batch failed:", err instanceof Error ? err.message : err);
        return new Map<string, ExtractedItem[]>();
      });
      maps.push(result);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, batches.length) }, worker));

  const merged = new Map<string, ExtractedItem[]>();
  for (const m of maps) {
    for (const [k, v] of m.entries()) merged.set(k, v);
  }

  const expanded: Listing[] = [];

  for (const base of rawListings) {
    const extracted = merged.get(base.postId);
    if (!extracted || extracted.length === 0) {
      expanded.push(base);
      continue;
    }

    const isMulti = extracted.length > 1;
    extracted.forEach((item, idx) => {
      const amount =
        typeof item.priceAmount === "number" && Number.isFinite(item.priceAmount)
          ? Math.round(item.priceAmount)
          : isMulti
            ? null
            : base.priceAmount;
      const priceLabel = formatPrice(amount);
      const soldStatus: SoldStatus =
        item.soldStatus === "sold" || item.soldStatus === "partial" || item.soldStatus === "active"
          ? item.soldStatus
          : base.soldStatus;

      expanded.push({
        ...base,
        id: isMulti ? `${base.postId}-${idx + 1}` : base.postId,
        cleanTitle: (item.title || base.cleanTitle).trim(),
        priceAmount: amount,
        priceLabel,
        negotiable: typeof item.negotiable === "boolean" ? item.negotiable : base.negotiable,
        category: normalizeCategory(item.category, base.category),
        intent:
          item.intent === "selling" || item.intent === "buying" || item.intent === "other"
            ? item.intent
            : base.intent,
        soldStatus,
        soldReason: item.soldReason || (soldStatus === base.soldStatus ? base.soldReason : null),
        location: (item.location && item.location.trim()) || base.location,
        snippet: (item.summary && item.summary.trim()) || base.snippet,
        images: isMulti ? rotateImages(base.images, idx) : base.images,
        multiItem: isMulti,
        bundleCount: extracted.length,
        bundleTitle: isMulti ? base.cleanTitle : null,
      });
    });
  }

  return { listings: expanded, enrichedPostCount: merged.size, enrichStats: stats };
}
