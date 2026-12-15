# UAE Reddit Classifieds

A clean, shoppable marketplace for buy & sell posts across UAE Reddit communities (`r/dubaiclassifieds`, `r/UAEclassifieds`, `r/SecondHandDubai`, `r/DubaiPetrolHeads`, `r/dubaigaming`, `r/UAEmarketplace`) — powered by [Context.dev](https://www.context.dev).

## What it does
- **Scrapes UAE subreddits live via Context.dev** (`/v1/web/scrape` for `/new/` and `/top/?t=week` + gallery image resolution).
- **Splits multi-item posts into separate product cards** (e.g. a single moving-out sale post becomes individual cards for each item, each linking back to the original Reddit post).
- **Extracts prices, categories, locations, and intent** (For Sale vs. Wanted) into 10 shopper categories.
- **Detects sold & crossed-out (`~~strikethrough~~`) items** and hides them by default while keeping available items from the same post live.
- **Instant time-window switching** across `Today`, `3 days`, and `7 days`, plus search (`⌘K`), slide-out filters, and a Quick-View modal with full galleries.

## Run locally

```bash
npm install
CONTEXT_DEV_API_KEY=... ANTHROPIC_API_KEY=... npm run dev
```
