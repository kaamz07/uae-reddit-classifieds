import { NextRequest, NextResponse } from "next/server";
import { getTodayListings } from "@/lib/scraper";

export const dynamic = "force-dynamic";
export const maxDuration = 200;

export async function GET(req: NextRequest) {
  try {
    const refresh = req.nextUrl.searchParams.get("refresh") === "1";
    const data = await getTodayListings(refresh);
    return NextResponse.json(data, {
      headers: refresh
        ? { "Cache-Control": "no-store" }
        : { "Cache-Control": "public, s-maxage=900, stale-while-revalidate=3600" },
    });
  } catch (err) {
    console.error("[api/listings]", err);
    const message = err instanceof Error ? err.message : "Failed to load listings";
    return NextResponse.json({ error: message }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
