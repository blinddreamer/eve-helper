"use client";
import { useRouter } from "next/navigation";
import MarketSearch from "./Market/MarketSearch";

// Homepage search: picking an item opens its market page
export default function HomeSearch() {
  const router = useRouter();
  return <MarketSearch large loadOnFocus onItemSelect={(item) => router.push(`/market/${item.typeId}`)} />;
}
