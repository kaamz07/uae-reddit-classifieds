import { getTodayListings } from "@/lib/scraper";
import { ListingsBoard } from "@/components/ListingsBoard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getTodayListings(false);
  return <ListingsBoard initialData={data} />;
}
