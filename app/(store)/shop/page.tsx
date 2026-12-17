import type { Metadata } from "next";
import { ShopPage } from "@/components/shop/ShopPage";

// Prerendered and cacheable: the page never reads its query string (filters are applied in the
// browser), so every filtered view of /shop points search engines to /shop itself. Single-goal
// and single-brand views have their own indexable landing pages under /goals and /brands.
export const metadata: Metadata = {
  title: "Shop all products",
  description: "Every supplement on the Organoli shelf, filterable by goal, brand, ingredient form, diet and format.",
  alternates: { canonical: "/shop" },
};

// Rebuilt every 5 minutes (and at once on hader's product webhooks), like product pages.
export const revalidate = 300;

export default function Page() {
  return <ShopPage />;
}
