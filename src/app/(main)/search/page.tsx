import type { Metadata } from "next";
import { Suspense } from "react";
import SearchBox from "@/components/media/search-box";

export const metadata: Metadata = { title: "Search" };

export default function SearchPage() {
  return (
    <Suspense>
      <SearchBox />
    </Suspense>
  );
}
