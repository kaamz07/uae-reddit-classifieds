"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useSpring, useTransform } from "motion/react";
import {
  Armchair,
  ArrowUp,
  ArrowUpRight,
  Bed,
  Bike,
  BookOpen,
  Briefcase,
  Camera,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Coffee,
  Dumbbell,
  EyeOff,
  Flag,
  Gamepad2,
  Headphones,
  Home,
  Laptop,
  Layers,
  MapPin,
  Monitor,
  Music,
  Package,
  Plug,
  RefreshCw,
  Search,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Tag,
  Ticket,
  Tv,
  Watch,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Listing, ListingCategory, ListingIntent, ListingsPayload } from "@/lib/types";

function timeAgoShort(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

function formatDubaiTime(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dubai",
  }).format(new Date(iso));
}

function formatDubaiDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Dubai",
  }).format(new Date(iso));
}

function getListingIcon(item: Listing): { Icon: LucideIcon; tint: string } {
  const text = `${item.cleanTitle} ${item.snippet}`.toLowerCase();

  // Specific keyword matches first for higher relevance
  if (/\b(ipad|tablet|tab s\d|kindle)\b/.test(text))
    return { Icon: Tablet, tint: "text-sky-700 bg-sky-50" };
  if (/\b(iphone|samsung|galaxy|pixel|oneplus|xiaomi|phone|smartphone|airpod|sim)\b/.test(text))
    return { Icon: Smartphone, tint: "text-sky-700 bg-sky-50" };
  if (/\b(macbook|laptop|thinkpad|ultrabook|chromebook|surface)\b/.test(text))
    return { Icon: Laptop, tint: "text-indigo-700 bg-indigo-50" };
  if (/\b(tv|oled|qled|projector)\b/.test(text))
    return { Icon: Tv, tint: "text-indigo-700 bg-indigo-50" };
  if (/\b(monitor|display|imac|desktop|mac mini)\b/.test(text))
    return { Icon: Monitor, tint: "text-indigo-700 bg-indigo-50" };
  if (/\b(headphone|airpods|earbud|speaker|bose|sonos|marshall|audio|microphone)\b/.test(text))
    return { Icon: Headphones, tint: "text-violet-700 bg-violet-50" };
  if (/\b(camera|lens|canon|nikon|fujifilm|gopro|drone|dji)\b/.test(text))
    return { Icon: Camera, tint: "text-slate-700 bg-slate-100" };
  if (/\b(ps5|ps4|playstation|xbox|nintendo|switch|steam deck|rtx|gpu|gaming|controller)\b/.test(text))
    return { Icon: Gamepad2, tint: "text-purple-700 bg-purple-50" };
  if (/\b(bike|bicycle|scooter|e-?bike|motorcycle|vespa|helmet)\b/.test(text))
    return { Icon: Bike, tint: "text-emerald-700 bg-emerald-50" };
  if (/\b(car|bmw|mercedes|audi|porsche|toyota|nissan|lexus|jeep|ford|tesla|patrol|civic|camry|plate|tyre|tire|rims|suv|sedan|coupe)\b/.test(text))
    return { Icon: Car, tint: "text-zinc-800 bg-zinc-100" };
  if (/\b(bed|mattress|bunk|crib|pillow)\b/.test(text))
    return { Icon: Bed, tint: "text-amber-800 bg-amber-50" };
  if (/\b(sofa|couch|chair|desk|table|wardrobe|cabinet|shelf|ikea|rug|curtain|lamp|furniture)\b/.test(text))
    return { Icon: Armchair, tint: "text-amber-800 bg-amber-50" };
  if (/\b(apartment|studio|villa|room|flat|bedspace|rent)\b/.test(text))
    return { Icon: Home, tint: "text-amber-800 bg-amber-50" };
  if (/\b(coffee|espresso|nespresso|kettle|air fryer|blender|kitchen)\b/.test(text))
    return { Icon: Coffee, tint: "text-orange-700 bg-orange-50" };
  if (/\b(fridge|freezer|washer|washing|dryer|dishwasher|microwave|vacuum|dyson|oven|ac|air purifier)\b/.test(text))
    return { Icon: Plug, tint: "text-teal-700 bg-teal-50" };
  if (/\b(watch|rolex|omega|tissot|seiko|casio|garmin|apple watch|tag heuer)\b/.test(text))
    return { Icon: Watch, tint: "text-rose-700 bg-rose-50" };
  if (/\b(shoe|sneaker|nike|adidas|jordan|jacket|bag|handbag|perfume|cologne|dress|shirt|abayas?|hoodie)\b/.test(text))
    return { Icon: Shirt, tint: "text-rose-700 bg-rose-50" };
  if (/\b(ticket|tickets|concert|pass|event|f1|formula|match|festival|vip|voucher)\b/.test(text))
    return { Icon: Ticket, tint: "text-fuchsia-700 bg-fuchsia-50" };
  if (/\b(gym|treadmill|dumbbell|weights|fitness|golf|tennis|padel|yoga|bench|barbell)\b/.test(text))
    return { Icon: Dumbbell, tint: "text-emerald-700 bg-emerald-50" };
  if (/\b(guitar|piano|keyboard|vinyl|drum|music|amp)\b/.test(text))
    return { Icon: Music, tint: "text-violet-700 bg-violet-50" };
  if (/\b(book|books|manga|textbook|novel)\b/.test(text))
    return { Icon: BookOpen, tint: "text-amber-800 bg-amber-50" };

  // Category fallback
  switch (item.category) {
    case "Phones & Tablets":
      return { Icon: Smartphone, tint: "text-sky-700 bg-sky-50" };
    case "Laptops & Tech":
      return { Icon: Laptop, tint: "text-indigo-700 bg-indigo-50" };
    case "Gaming":
      return { Icon: Gamepad2, tint: "text-purple-700 bg-purple-50" };
    case "Cars & Motors":
      return { Icon: Car, tint: "text-zinc-800 bg-zinc-100" };
    case "Furniture & Home":
      return { Icon: Armchair, tint: "text-amber-800 bg-amber-50" };
    case "Appliances":
      return { Icon: Plug, tint: "text-teal-700 bg-teal-50" };
    case "Watches & Fashion":
      return { Icon: Watch, tint: "text-rose-700 bg-rose-50" };
    case "Tickets & Events":
      return { Icon: Ticket, tint: "text-fuchsia-700 bg-fuchsia-50" };
    case "Sports & Fitness":
      return { Icon: Dumbbell, tint: "text-emerald-700 bg-emerald-50" };
    case "Services & Other":
      return { Icon: Briefcase, tint: "text-stone-700 bg-stone-100" };
    default:
      return { Icon: Package, tint: "text-stone-700 bg-stone-100" };
  }
}

function proxyImg(url: string): string {
  return `/api/img?url=${encodeURIComponent(url)}`;
}

const SPRING_SNAPPY = { type: "spring" as const, stiffness: 420, damping: 34 };
const SPRING_SOFT = { type: "spring" as const, stiffness: 320, damping: 32 };

function AnimatedCount({ value }: { value: number }) {
  const spring = useSpring(value, { stiffness: 260, damping: 28, mass: 0.6 });
  const display = useTransform(spring, (v) => Math.round(v).toLocaleString("en-US"));

  useEffect(() => {
    spring.set(value);
  }, [spring, value]);

  return <motion.span className="tabular-nums">{display}</motion.span>;
}

function ListingCard({
  item,
  index,
  isUserMarkedSold,
  onSelect,
}: {
  item: Listing;
  index: number;
  isUserMarkedSold: boolean;
  onSelect: (item: Listing) => void;
}) {
  const [imgIdx, setImgIdx] = useState(0);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [failedIndices, setFailedIndices] = useState<Set<number>>(new Set());

  const validImages = item.images
    .map((url, idx) => ({ url, idx }))
    .filter(({ idx }) => !failedIndices.has(idx));

  const activeImage = validImages[imgIdx % Math.max(1, validImages.length)];
  const hasPhoto = validImages.length > 0 && activeImage != null;
  const isSold = item.soldStatus === "sold" || isUserMarkedSold;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: isSold ? 0.55 : 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{
        layout: SPRING_SOFT,
        opacity: { duration: 0.22 },
        y: { duration: 0.28, delay: Math.min(index * 0.018, 0.22), ease: [0.22, 1, 0.36, 1] },
      }}
      onClick={() => onSelect(item)}
      className="group cursor-pointer flex flex-col"
    >
      {/* Borderless rounded media stage (Klarna / Contra / Etsy pattern + shimmer load) */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#f5f5f3] ring-1 ring-black/[0.04] transition-shadow duration-300 group-hover:shadow-[0_12px_32px_-12px_rgba(17,17,16,0.16)]">
        {hasPhoto ? (
          <>
            {!imgLoaded && <div className="skeleton-shimmer absolute inset-0" />}
            <AnimatePresence mode="wait" initial={false}>
              <motion.img
                key={activeImage.url}
                src={proxyImg(activeImage.url)}
                alt={item.cleanTitle}
                loading="lazy"
                referrerPolicy="no-referrer"
                initial={{ opacity: 0, scale: 1.02 }}
                animate={{ opacity: imgLoaded ? 1 : 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                onLoad={() => setImgLoaded(true)}
                onError={() => {
                  setFailedIndices((prev) => new Set(prev).add(activeImage.idx));
                }}
                className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                  isSold ? "grayscale" : ""
                }`}
              />
            </AnimatePresence>

            {/* Subtle bottom vignette on hover for dot contrast */}
            {validImages.length > 1 && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/30 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />
            )}

            {/* Gallery arrows + interactive dot indicators */}
            {validImages.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImgIdx((i) => (i - 1 + validImages.length) % validImages.length);
                  }}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/92 text-[#111110] shadow-sm opacity-0 backdrop-blur-md transition-all duration-200 hover:bg-white hover:scale-105 group-hover:opacity-100"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={(e) => {
                    e.stopPropagation();
                    setImgIdx((i) => (i + 1) % validImages.length);
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white/92 text-[#111110] shadow-sm opacity-0 backdrop-blur-md transition-all duration-200 hover:bg-white hover:scale-105 group-hover:opacity-100"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>

                {/* Interactive bottom dots */}
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/40 px-2 py-1 backdrop-blur-sm"
                >
                  {validImages.slice(0, 6).map((_, idx) => {
                    const active = idx === imgIdx % validImages.length;
                    return (
                      <button
                        key={idx}
                        type="button"
                        aria-label={`Photo ${idx + 1}`}
                        onClick={() => setImgIdx(idx)}
                        className={`h-1.5 rounded-full transition-all duration-200 ${
                          active ? "w-3.5 bg-white" : "w-1.5 bg-white/55 hover:bg-white/85"
                        }`}
                      />
                    );
                  })}
                </div>
              </>
            )}
          </>
        ) : (
          (() => {
            const { Icon, tint } = getListingIcon(item);
            const hasTopLeftBadge =
              isSold || item.soldStatus === "partial" || item.intent === "buying" || item.multiItem;
            return (
              <div className="flex h-full w-full flex-col justify-between bg-[#f6f6f4] p-4 transition-colors duration-300 group-hover:bg-[#f0f0ed]">
                <div className={`flex flex-1 flex-col items-start justify-center gap-3 ${hasTopLeftBadge ? "pt-6" : "pt-1"}`}>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-2xl shadow-xs ring-1 ring-black/[0.04] transition-transform duration-300 group-hover:scale-105 ${tint}`}>
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <p className="line-clamp-3 text-[13px] leading-relaxed text-[#4b4b47]">
                    {item.snippet || item.cleanTitle}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-2">
                  <span className="truncate rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-[#575753] ring-1 ring-black/[0.04]">
                    {item.category}
                  </span>
                  <span className="shrink-0 text-[10.5px] font-medium text-[#9a9a94]">Text post</span>
                </div>
              </div>
            );
          })()
        )}

        {/* Top-left status badge (only when meaningful: Sold, Wanted, or Split Bundle) */}
        <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5">
          {isSold && (
            <span className="rounded-full bg-[#111110]/85 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-md">
              Sold
            </span>
          )}
          {!isSold && item.soldStatus === "partial" && (
            <span className="rounded-full bg-amber-950/75 px-2.5 py-0.5 text-[11px] font-medium text-amber-100 backdrop-blur-md">
              Some sold
            </span>
          )}
          {!isSold && item.intent === "buying" && (
            <span className="rounded-full bg-white/92 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 shadow-xs backdrop-blur-md">
              Wanted
            </span>
          )}
          {item.multiItem && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-[10.5px] font-medium text-[#3b3b38] shadow-xs backdrop-blur-md">
              <Layers className="h-3 w-3" />
              1 of {item.bundleCount}
            </span>
          )}
        </div>

        {/* Floating direct Reddit open button on hover */}
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          title="Open original Reddit post"
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/92 text-[#111110] shadow-sm opacity-0 backdrop-blur-md transition-all duration-200 hover:bg-[#111110] hover:text-white group-hover:opacity-100"
        >
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>

      {/* Clean borderless text stack below photo */}
      <div className="pt-3 px-0.5">
        <div className="flex items-start justify-between gap-2">
          <h2
            className={`line-clamp-2 text-[14px] font-medium leading-[1.35] text-[#111110] transition-colors group-hover:text-black ${
              isSold ? "line-through text-[#71716c]" : ""
            }`}
          >
            {item.cleanTitle}
          </h2>
          <span className="tabular-nums shrink-0 pt-0.5 text-[11.5px] text-[#8c8c86]">
            {timeAgoShort(item.postedAt)}
          </span>
        </div>

        {/* Price line */}
        <div className="mt-1 flex items-baseline gap-1.5">
          {item.priceLabel ? (
            <>
              <span
                className={`tabular-nums text-[15px] font-semibold tracking-tight text-[#111110] ${
                  isSold ? "line-through text-[#8c8c86]" : ""
                }`}
              >
                {item.priceLabel}
              </span>
              {item.negotiable && !isSold && (
                <span className="text-[11px] font-medium text-[#8c8c86]">Negotiable</span>
              )}
            </>
          ) : (
            <span className="text-[13px] text-[#8c8c86]">Price on post</span>
          )}
        </div>

        {/* Quiet metadata */}
        <div className="mt-1 flex items-center gap-1.5 text-[12px] text-[#71716c]">
          <span className="truncate">{item.location}</span>
          <span className="text-[#d4d4d0]">·</span>
          <span className="truncate">{item.subreddit}</span>
        </div>
      </div>
    </motion.article>
  );
}

function QuickViewModal({
  item,
  isUserMarkedSold,
  onToggleSold,
  onClose,
}: {
  item: Listing;
  isUserMarkedSold: boolean;
  onToggleSold: (id: string) => void;
  onClose: () => void;
}) {
  const [imgIdx, setImgIdx] = useState(0);
  const [failedIndices, setFailedIndices] = useState<Set<number>>(new Set());

  const validImages = item.images
    .map((url, idx) => ({ url, idx }))
    .filter(({ idx }) => !failedIndices.has(idx));
  const activeImage = validImages[imgIdx % Math.max(1, validImages.length)];
  const isSold = item.soldStatus === "sold" || isUserMarkedSold;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && validImages.length > 1) {
        setImgIdx((i) => (i + 1) % validImages.length);
      }
      if (e.key === "ArrowLeft" && validImages.length > 1) {
        setImgIdx((i) => (i - 1 + validImages.length) % validImages.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, validImages.length]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-6"
    >
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={SPRING_SNAPPY}
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:flex-row sm:rounded-3xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111110] shadow-sm backdrop-blur-md transition-transform hover:scale-105 hover:bg-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left: Photo viewer */}
        {validImages.length > 0 && activeImage && (
          <div className="flex flex-col bg-[#f5f5f3] sm:w-[54%]">
            <div className="relative flex aspect-[4/3] w-full flex-1 items-center justify-center overflow-hidden bg-[#f5f5f3]">
              <AnimatePresence mode="wait" initial={false}>
                <motion.img
                  key={activeImage.url}
                  src={proxyImg(activeImage.url)}
                  alt={item.cleanTitle}
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  onError={() => setFailedIndices((p) => new Set(p).add(activeImage.idx))}
                  className="max-h-[55vh] w-full object-contain sm:max-h-[70vh]"
                />
              </AnimatePresence>

              {validImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setImgIdx((i) => (i - 1 + validImages.length) % validImages.length)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111110] shadow-sm hover:bg-white"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgIdx((i) => (i + 1) % validImages.length)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#111110] shadow-sm hover:bg-white"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {validImages.length > 1 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-[#eaeae6] bg-white p-3">
                {validImages.map((im, idx) => (
                  <button
                    key={im.url}
                    type="button"
                    onClick={() => setImgIdx(idx)}
                    className={`h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      idx === imgIdx % validImages.length
                        ? "border-[#111110]"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={proxyImg(im.url)}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Right: Details */}
        <div className="flex flex-1 flex-col overflow-y-auto p-6">
          <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
            <span className="rounded-full bg-[#f4f4f2] px-2.5 py-0.5 font-medium text-[#4b4b47]">
              {item.category}
            </span>
            <span className="rounded-full bg-[#f4f4f2] px-2.5 py-0.5 font-medium text-[#4b4b47]">
              {item.subreddit}
            </span>
            {isSold && (
              <span className="rounded-full bg-[#111110] px-2.5 py-0.5 font-medium text-white">
                Sold
              </span>
            )}
            {item.multiItem && (
              <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 font-medium text-[#575753]">
                <Layers className="h-3 w-3" />
                Split from {item.bundleCount}-item post
              </span>
            )}
          </div>

          <h2
            className={`mt-3 text-[20px] font-semibold leading-snug tracking-tight text-[#111110] ${
              isSold ? "line-through text-[#71716c]" : ""
            }`}
          >
            {item.cleanTitle}
          </h2>

          <div className="mt-2 flex items-baseline gap-2">
            <span className="tabular-nums text-[22px] font-semibold tracking-tight text-[#111110]">
              {item.priceLabel ?? "Price on post"}
            </span>
            {item.negotiable && (
              <span className="text-[12.5px] font-medium text-[#71716c]">Negotiable</span>
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[#71716c]">
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3.5 w-3.5" />
              {item.location}
            </span>
            <span>·</span>
            <span>{item.author}</span>
            <span>·</span>
            <span>Posted {formatDubaiDateTime(item.postedAt)} UAE</span>
          </div>

          {item.multiItem && item.bundleTitle && (
            <div className="mt-4 rounded-xl bg-[#f7f7f5] px-3.5 py-2.5 text-[12px] text-[#575753]">
              Part of multi-item Reddit post: <strong className="font-medium text-[#111110]">{item.bundleTitle}</strong>
            </div>
          )}

          {/* Full post text with real strikethrough rendering for sold lines */}
          <div className="mt-4 flex-1 space-y-2 border-t border-[#f0f0ed] pt-4 text-[13.5px] leading-relaxed text-[#383834]">
            {item.bodyLines.length > 0 ? (
              item.bodyLines.map((line, i) => (
                <p
                  key={i}
                  className={line.struck ? "line-through text-[#a1a19a] decoration-[#a1a19a]" : ""}
                >
                  {line.text}
                </p>
              ))
            ) : (
              <p className="text-[#71716c]">{item.snippet || "Open the Reddit post for full details."}</p>
            )}
          </div>

          {/* Actions */}
          <div className="mt-6 flex items-center gap-2.5 border-t border-[#f0f0ed] pt-4">
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#111110] px-5 py-3 text-[13.5px] font-medium text-white transition-colors hover:bg-[#2a2a28]"
            >
              Open on Reddit
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <button
              type="button"
              onClick={() => onToggleSold(item.id)}
              title={isUserMarkedSold ? "Unmark as sold" : "Flag as sold to hide"}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-3 text-[13px] font-medium transition-colors ${
                isUserMarkedSold
                  ? "border-[#111110] bg-[#111110] text-white"
                  : "border-[#e5e5e2] bg-white text-[#4b4b47] hover:border-[#111110] hover:text-[#111110]"
              }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {isUserMarkedSold ? "Flagged sold" : "Flag sold"}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

const LATEST_DATA_KEY = "uae-reddit-latest-data";

export function ListingsBoard({ initialData }: { initialData: ListingsPayload }) {
  const [data, setData] = useState<ListingsPayload>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [timeWindow, setTimeWindow] = useState<"today" | "3d" | "7d">("today");
  const [intent, setIntent] = useState<"all" | ListingIntent>("all");
  const [category, setCategory] = useState<"all" | ListingCategory>("all");
  const [subreddit, setSubreddit] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [photosOnly, setPhotosOnly] = useState(false);
  const [pricedOnly, setPricedOnly] = useState(false);
  const [hideSold, setHideSold] = useState(true);
  const [sortBy, setSortBy] = useState<"newest" | "price-asc" | "price-desc">("newest");

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Listing | null>(null);
  const [userSoldIds, setUserSoldIds] = useState<Set<string>>(new Set());
  const [showBackTop, setShowBackTop] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onScroll = () => setShowBackTop(window.scrollY > 640);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Server instances only keep refreshed data in memory/tmp, so a reload can land on an instance
  // that still serves the bundled snapshot. Prefer the newest copy this browser has seen.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LATEST_DATA_KEY);
      if (!saved) return;
      const local = JSON.parse(saved) as ListingsPayload;
      if (
        Array.isArray(local.listings) &&
        new Date(local.fetchedAt).getTime() > new Date(initialData.fetchedAt).getTime()
      ) {
        setData(local);
      }
    } catch {
      // ignore corrupt storage
    }
  }, [initialData]);

  // Load locally flagged sold items
  useEffect(() => {
    try {
      const saved = localStorage.getItem("uae-reddit-sold-ids");
      if (saved) setUserSoldIds(new Set(JSON.parse(saved) as string[]));
    } catch {
      // ignore
    }
  }, []);

  // Cmd/Ctrl+K shortcut to focus search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  function toggleUserSold(id: string) {
    setUserSoldIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem("uae-reddit-sold-ids", JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  }

  async function handleRefresh() {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch("/api/listings?refresh=1", { cache: "no-store" });
      if (!res.ok) {
        let detail = "";
        try {
          const body = (await res.json()) as { error?: string };
          detail = body.error ?? "";
        } catch {
          // Non-JSON body, e.g. a platform timeout page
        }
        if (!detail && (res.status === 504 || res.status === 502)) {
          detail = "the live scrape took too long and timed out";
        }
        throw new Error(`Could not refresh listings (HTTP ${res.status})${detail ? `: ${detail}` : ""}`);
      }
      const next = (await res.json()) as ListingsPayload;
      setData(next);
      try {
        localStorage.setItem(LATEST_DATA_KEY, JSON.stringify(next));
      } catch {
        // Storage full or unavailable: keep the in-memory copy
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  }

  const windowCutoffIso =
    timeWindow === "today"
      ? data.uaeDayStartIso
      : timeWindow === "3d"
        ? data.threeDaysStartIso
        : data.sevenDaysStartIso;

  const windowedListings = useMemo(
    () => data.listings.filter((l) => l.postedAt >= windowCutoffIso),
    [data.listings, windowCutoffIso],
  );

  const windowCounts = useMemo(() => {
    let today = 0;
    let d3 = 0;
    let d7 = 0;
    for (const l of data.listings) {
      if (hideSold && (l.soldStatus === "sold" || userSoldIds.has(l.id))) continue;
      if (l.postedAt >= data.uaeDayStartIso) today++;
      if (l.postedAt >= data.threeDaysStartIso) d3++;
      if (l.postedAt >= data.sevenDaysStartIso) d7++;
    }
    return { today, d3, d7 };
  }, [data.listings, data.uaeDayStartIso, data.threeDaysStartIso, data.sevenDaysStartIso, hideSold, userSoldIds]);

  const soldCount = useMemo(
    () => windowedListings.filter((l) => l.soldStatus === "sold" || userSoldIds.has(l.id)).length,
    [windowedListings, userSoldIds],
  );

  const visibleBase = useMemo(
    () =>
      hideSold
        ? windowedListings.filter((l) => l.soldStatus !== "sold" && !userSoldIds.has(l.id))
        : windowedListings,
    [windowedListings, hideSold, userSoldIds],
  );

  const categoryCounts = useMemo(() => {
    const map = new Map<ListingCategory, number>();
    for (const item of visibleBase) {
      map.set(item.category, (map.get(item.category) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [visibleBase]);

  const activeSubreddits = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of visibleBase) {
      map.set(item.subreddit, (map.get(item.subreddit) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [visibleBase]);

  const activeLocations = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of visibleBase) {
      map.set(item.location, (map.get(item.location) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [visibleBase]);

  const intentCounts = useMemo(() => {
    let selling = 0;
    let buying = 0;
    for (const item of visibleBase) {
      if (item.intent === "selling") selling++;
      else if (item.intent === "buying") buying++;
    }
    return { all: visibleBase.length, selling, buying };
  }, [visibleBase]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const maxP = maxPrice.trim() ? Number(maxPrice) : null;

    const list = visibleBase.filter((item) => {
      if (intent !== "all" && item.intent !== intent) return false;
      if (category !== "all" && item.category !== category) return false;
      if (subreddit !== "all" && item.subreddit !== subreddit) return false;
      if (locationFilter !== "all" && item.location !== locationFilter) return false;
      if (photosOnly && item.images.length === 0) return false;
      if (pricedOnly && item.priceAmount == null) return false;
      if (maxP != null && Number.isFinite(maxP) && maxP > 0) {
        if (item.priceAmount == null || item.priceAmount > maxP) return false;
      }
      if (q) {
        const hay =
          `${item.cleanTitle} ${item.title} ${item.snippet} ${item.location} ${item.subreddit} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => (a.priceAmount ?? Infinity) - (b.priceAmount ?? Infinity));
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => (b.priceAmount ?? -1) - (a.priceAmount ?? -1));
    }
    return list;
  }, [visibleBase, query, intent, category, subreddit, locationFilter, maxPrice, photosOnly, pricedOnly, sortBy]);

  const drawerFilterCount =
    (subreddit !== "all" ? 1 : 0) +
    (locationFilter !== "all" ? 1 : 0) +
    (maxPrice.trim() !== "" ? 1 : 0) +
    (photosOnly ? 1 : 0) +
    (pricedOnly ? 1 : 0) +
    (sortBy !== "newest" ? 1 : 0);

  const hasAnyFilter = query.trim() !== "" || intent !== "all" || category !== "all" || drawerFilterCount > 0;

  function resetAll() {
    setQuery("");
    setIntent("all");
    setCategory("all");
    setSubreddit("all");
    setLocationFilter("all");
    setMaxPrice("");
    setPhotosOnly(false);
    setPricedOnly(false);
    setSortBy("newest");
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Minimal Sticky Header (Shop / Klarna / Faire inspired) */}
      <header className="sticky top-0 z-30 border-b border-[#f0f0ed] bg-white/88 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3.5 sm:px-8">
          {/* Left: Clean Wordmark */}
          <div className="flex shrink-0 items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111110] text-white text-[13px] font-semibold tracking-tight">
              r/
            </div>
            <div className="hidden sm:block">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-[#111110]">
                  UAE Reddit
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f4f4f2] px-2 py-0.5 text-[11px] font-medium text-[#575753]">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  </span>
                  {timeWindow === "today" ? "Today" : timeWindow === "3d" ? "3 days" : "7 days"}
                </span>
              </div>
            </div>
          </div>

          {/* Center: Floating Pill Search */}
          <div className="relative flex-1 max-w-xl">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8c8c86]" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search MacBook, iPhone, PS5, furniture..."
              className="w-full rounded-full border border-transparent bg-[#f4f4f2] py-2.5 pl-10 pr-16 text-[13.5px] text-[#111110] placeholder:text-[#8c8c86] transition-all duration-200 focus:border-[#d4d4d0] focus:bg-white focus:shadow-[0_2px_12px_rgba(0,0,0,0.05)] focus:outline-none"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#8c8c86] hover:bg-[#e7e7e4] hover:text-[#111110]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-3.5 top-1/2 hidden -translate-y-1/2 rounded-md border border-[#e3e3df] bg-white px-1.5 py-0.5 text-[10.5px] font-medium text-[#8c8c86] sm:inline-block">
                ⌘K
              </kbd>
            )}
          </div>

          {/* Right: Filters drawer trigger + Refresh */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[13px] font-medium transition-all ${
                drawerFilterCount > 0
                  ? "border-[#111110] bg-[#111110] text-white"
                  : "border-[#e5e5e2] bg-white text-[#111110] hover:border-[#111110]"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Filters</span>
              {drawerFilterCount > 0 && (
                <span className="tabular-nums ml-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-white text-[10.5px] font-semibold text-[#111110]">
                  {drawerFilterCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing}
              title={`Last synced ${formatDubaiTime(data.fetchedAt)} UAE`}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#e5e5e2] bg-white text-[#111110] transition-colors hover:border-[#111110] disabled:opacity-50 sm:w-auto sm:gap-1.5 sm:px-3.5"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden text-[13px] font-medium sm:inline">
                {refreshing ? "Syncing" : "Refresh"}
              </span>
            </button>
          </div>
        </div>

        {/* Single Sleek Gliding Category + Intent Row */}
        <div className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 pb-3 pt-0.5 sm:px-8">
          {/* Gliding Intent Segmented Control */}
          <LayoutGroup id="intent-tabs">
            <div className="inline-flex shrink-0 items-center rounded-full bg-[#f4f4f2] p-0.5 text-[12.5px]">
              {(
                [
                  ["all", "All"],
                  ["selling", "For Sale"],
                  ["buying", "Wanted"],
                ] as const
              ).map(([val, label]) => {
                const active = intent === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setIntent(val)}
                    className={`relative rounded-full px-3 py-1 font-medium transition-colors ${
                      active ? "text-[#111110]" : "text-[#71716c] hover:text-[#111110]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="active-intent-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-full bg-white shadow-xs"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>

          <span className="h-4 w-px shrink-0 bg-[#ebebea]" />

          {/* Gliding Category Pills */}
          <LayoutGroup id="category-tabs">
            <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                  category === "all" ? "text-white" : "text-[#575753] hover:text-[#111110]"
                }`}
              >
                {category === "all" && (
                  <motion.span
                    layoutId="active-cat-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-full bg-[#111110]"
                  />
                )}
                <span className="relative z-10">Everything</span>
              </button>

              {categoryCounts.map(([cat, count]) => {
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(active ? "all" : cat)}
                    className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors ${
                      active ? "text-white" : "text-[#575753] hover:text-[#111110]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="active-cat-pill"
                        transition={SPRING_SNAPPY}
                        className="absolute inset-0 rounded-full bg-[#111110]"
                      />
                    )}
                    <span className="relative z-10">
                      {cat}{" "}
                      <span className={`tabular-nums ml-0.5 ${active ? "text-white/70" : "text-[#a1a19a]"}`}>
                        {count}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8">
        {error && (
          <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-800">
            {error}
          </div>
        )}

        {/* Quiet Editorial Sub-header + Time Window Switcher */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-tight text-[#111110]">
              {category === "all"
                ? timeWindow === "today"
                  ? "Today in UAE"
                  : timeWindow === "3d"
                    ? "Last 3 days in UAE"
                    : "Last 7 days in UAE"
                : category}
            </h1>
            <span className="tabular-nums text-[13.5px] text-[#71716c]">
              <AnimatedCount value={filtered.length} /> {filtered.length === 1 ? "item" : "items"}
            </span>

            {soldCount > 0 && (
              <button
                type="button"
                onClick={() => setHideSold((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full bg-[#f4f4f2] px-2.5 py-0.5 text-[11.5px] font-medium text-[#575753] transition-colors hover:bg-[#eaeae6] hover:text-[#111110]"
              >
                <EyeOff className="h-3 w-3" />
                {hideSold ? `${soldCount} sold hidden · Show` : `Showing ${soldCount} sold · Hide`}
              </button>
            )}

            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAll}
                className="text-[12.5px] font-medium text-[#111110] underline underline-offset-4 hover:opacity-70"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Gliding Time Window Switcher */}
            <LayoutGroup id="time-window-tabs">
              <div className="inline-flex items-center rounded-full bg-[#f4f4f2] p-0.5 text-[12.5px]">
                {(
                  [
                    ["today", "Today", windowCounts.today],
                    ["3d", "3 days", windowCounts.d3],
                    ["7d", "7 days", windowCounts.d7],
                  ] as const
                ).map(([val, label, count]) => {
                  const active = timeWindow === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTimeWindow(val)}
                      className={`relative rounded-full px-3 py-1 font-medium transition-colors ${
                        active ? "text-[#111110]" : "text-[#71716c] hover:text-[#111110]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="active-window-pill"
                          transition={SPRING_SNAPPY}
                          className="absolute inset-0 rounded-full bg-white shadow-xs"
                        />
                      )}
                      <span className="relative z-10">
                        {label}{" "}
                        <span className="tabular-nums text-[11px] text-[#9a9a94]">{count}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </LayoutGroup>

            <p className="hidden text-[12px] text-[#8c8c86] md:block">
              Updated {formatDubaiTime(data.fetchedAt)} UAE
            </p>
          </div>
        </div>

        {/* Listings Grid */}
        {filtered.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center rounded-3xl bg-[#f7f7f5] py-24 text-center"
          >
            <p className="text-[16px] font-medium text-[#111110]">No listings match those filters</p>
            <p className="mt-1 text-[13.5px] text-[#71716c]">
              Try clearing a filter or refresh to check for new Reddit posts today.
            </p>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAll}
                className="mt-5 rounded-full bg-[#111110] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[#2a2a28]"
              >
                Reset filters
              </button>
            )}
          </motion.div>
        ) : (
          <motion.div
            layout
            className="grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            <AnimatePresence mode="popLayout">
              {filtered.map((item, idx) => (
                <ListingCard
                  key={item.id}
                  item={item}
                  index={idx}
                  isUserMarkedSold={userSoldIds.has(item.id)}
                  onSelect={setSelectedItem}
                />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>

      {/* Minimal Footer */}
      <footer className="mt-12 border-t border-[#f0f0ed]">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-5 text-[12px] text-[#8c8c86] sm:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {data.subredditsChecked.map((sub) => (
              <a
                key={sub}
                href={`https://www.reddit.com/${sub}/new/`}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-colors hover:text-[#111110]"
              >
                {sub}
              </a>
            ))}
          </div>
          <a
            href="https://www.context.dev"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#ebebea] bg-[#fafaf9] px-3 py-1 text-[11.5px] font-medium text-[#575753] transition-colors hover:border-[#111110] hover:text-[#111110]"
          >
            <Sparkles className="h-3 w-3 text-[#111110]" />
            Powered by Context.dev
          </a>
        </div>
      </footer>

      {/* Floating Back-to-Top Pill */}
      <AnimatePresence>
        {showBackTop && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={SPRING_SNAPPY}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
            className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-1.5 rounded-full border border-[#e5e5e2] bg-white/92 px-3.5 py-2 text-[12.5px] font-medium text-[#111110] shadow-lg backdrop-blur-md transition-colors hover:bg-[#111110] hover:text-white"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            Top
          </motion.button>
        )}
      </AnimatePresence>

      {/* Shop-style Slide-Out Filter Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
          >
            <motion.aside
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={SPRING_SNAPPY}
              onClick={(e) => e.stopPropagation()}
              className="flex h-full w-full max-w-sm flex-col bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#f0f0ed] px-6 py-4">
                <h2 className="text-[16px] font-semibold text-[#111110]">Filters</h2>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f4f2] text-[#111110] hover:bg-[#eaeae6]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
                {/* Sort */}
                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[#8c8c86]">
                    Sort by
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {(
                      [
                        ["newest", "Newest first"],
                        ["price-asc", "Price: Low to High"],
                        ["price-desc", "Price: High to Low"],
                      ] as const
                    ).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setSortBy(val)}
                        className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-[13.5px] font-medium transition-colors ${
                          sortBy === val
                            ? "bg-[#111110] text-white"
                            : "bg-[#f7f7f5] text-[#383834] hover:bg-[#efefec]"
                        }`}
                      >
                        {label}
                        {sortBy === val && <Check className="h-4 w-4" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Max Price */}
                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[#8c8c86]">
                    Max price (AED)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={50}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="e.g. 2000"
                    className="w-full rounded-xl border border-[#e5e5e2] bg-white px-3.5 py-2.5 text-[14px] text-[#111110] placeholder:text-[#a1a19a] focus:border-[#111110] focus:outline-none"
                  />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["500", "1500", "3000", "5000"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMaxPrice(maxPrice === preset ? "" : preset)}
                        className={`tabular-nums rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                          maxPrice === preset
                            ? "bg-[#111110] text-white"
                            : "bg-[#f4f4f2] text-[#575753] hover:bg-[#eaeae6]"
                        }`}
                      >
                        Under {Number(preset).toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Toggles */}
                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[#8c8c86]">
                    Display
                  </label>
                  <div className="space-y-2">
                    {[
                      { label: "Hide sold & crossed-out items", icon: EyeOff, value: hideSold, set: setHideSold },
                      { label: "With photos only", icon: Camera, value: photosOnly, set: setPhotosOnly },
                      { label: "With price listed only", icon: Tag, value: pricedOnly, set: setPricedOnly },
                    ].map(({ label, icon: Icon, value, set }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => set(!value)}
                        className="flex w-full items-center justify-between rounded-xl bg-[#f7f7f5] px-3.5 py-2.5 text-[13.5px] font-medium text-[#111110] transition-colors hover:bg-[#efefec]"
                      >
                        <span className="inline-flex items-center gap-2">
                          <Icon className="h-4 w-4 text-[#71716c]" />
                          {label}
                        </span>
                        <span
                          className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${
                            value ? "bg-[#111110]" : "bg-[#d4d4d0]"
                          }`}
                        >
                          <span
                            className={`h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${
                              value ? "translate-x-4" : "translate-x-0"
                            }`}
                          />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Location */}
                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[#8c8c86]">
                    Location
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLocationFilter("all")}
                      className={`rounded-full px-3 py-1 text-[12.5px] font-medium ${
                        locationFilter === "all"
                          ? "bg-[#111110] text-white"
                          : "bg-[#f4f4f2] text-[#575753] hover:bg-[#eaeae6]"
                      }`}
                    >
                      All UAE
                    </button>
                    {activeLocations.map(([loc, count]) => (
                      <button
                        key={loc}
                        type="button"
                        onClick={() => setLocationFilter(locationFilter === loc ? "all" : loc)}
                        className={`rounded-full px-3 py-1 text-[12.5px] font-medium ${
                          locationFilter === loc
                            ? "bg-[#111110] text-white"
                            : "bg-[#f4f4f2] text-[#575753] hover:bg-[#eaeae6]"
                        }`}
                      >
                        {loc} <span className="opacity-65">{count}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Subreddit */}
                <div>
                  <label className="mb-2 block text-[12px] font-semibold uppercase tracking-wider text-[#8c8c86]">
                    Subreddit
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSubreddit("all")}
                      className={`rounded-full px-3 py-1 text-[12.5px] font-medium ${
                        subreddit === "all"
                          ? "bg-[#111110] text-white"
                          : "bg-[#f4f4f2] text-[#575753] hover:bg-[#eaeae6]"
                      }`}
                    >
                      All
                    </button>
                    {activeSubreddits.map(([sub, count]) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSubreddit(subreddit === sub ? "all" : sub)}
                        className={`rounded-full px-3 py-1 text-[12.5px] font-medium ${
                          subreddit === sub
                            ? "bg-[#111110] text-white"
                            : "bg-[#f4f4f2] text-[#575753] hover:bg-[#eaeae6]"
                        }`}
                      >
                        {sub} <span className="opacity-65">{count}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 border-t border-[#f0f0ed] px-6 py-4">
                <button
                  type="button"
                  onClick={resetAll}
                  className="flex-1 rounded-full border border-[#e5e5e2] py-2.5 text-[13.5px] font-medium text-[#111110] hover:border-[#111110]"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="flex-1 rounded-full bg-[#111110] py-2.5 text-[13.5px] font-medium text-white hover:bg-[#2a2a28]"
                >
                  Show {filtered.length} items
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick-View Detail Modal */}
      <AnimatePresence>
        {selectedItem && (
          <QuickViewModal
            item={selectedItem}
            isUserMarkedSold={userSoldIds.has(selectedItem.id)}
            onToggleSold={toggleUserSold}
            onClose={() => setSelectedItem(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
