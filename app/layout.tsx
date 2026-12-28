import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed } from "next/font/google";
import { CartDrawer } from "@/components/CartDrawer";
import { MobileTabBar } from "@/components/MobileTabBar";
import { StoreHydrator } from "@/components/Providers";
import { isDemoHost, siteUrl } from "@/content/site";
import { bestSellers, pharmacistPicks } from "@/content/merchandising";
import { getCatalog } from "@/lib/catalog";
import { canBuy } from "@/lib/format";
import { JsonLd, organizationLd } from "@/lib/structuredData";
import { Analytics } from "@/components/Analytics";
import "./globals.css";
import { ClerkProvider } from "@clerk/nextjs";
import { clerkAppearance } from "@/components/auth/appearance";
import { WishlistSync } from "@/components/auth/WishlistSync";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-barlow", display: "swap" });
const barlowCondensed = Barlow_Condensed({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-barlow-condensed", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // The default is the home page's title: it says what Organoli is ("supplements in Lebanon"),
  // which the home page is meant to rank for and which tells Google what the brand is.
  title: { default: "Organoli — Pharmacist-curated supplements in Lebanon", template: "%s · Organoli" },
  description: "Pharmacist-curated supplements in Beirut. Every product checked on arrival and listed with its full specification — dose, form and what it is for.",
  openGraph: { siteName: "Organoli", type: "website", locale: "en_LB" },
  // organoli.com's existing Google Search Console ownership tag (set by Site Kit on the old
  // WordPress site). Kept so the property — and its search history — stays verified after launch.
  verification: { google: "_OUtTBR500CcTxIMxeZqv8aD1d_h9cButlqtiSy1nEM" },
  ...(isDemoHost ? { robots: { index: false, follow: false } } : {}),
};

export const viewport: Viewport = { themeColor: "#F2F1ED" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const catalog = await getCatalog();
  return (
    <html lang="en" className={`${barlow.variable} ${barlowCondensed.variable}`}>
      <body className="min-h-dvh bg-paper font-sans text-ink">
        <JsonLd data={organizationLd()} />
        <Analytics />
        <ClerkProvider appearance={clerkAppearance} signInUrl="/sign-in" signUpUrl="/sign-up">
        <a href="#main" className="sr-only z-[200] rounded-sm bg-ink px-4 py-3 text-paper focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
          Skip to content
        </a>
        {children}
        <CartDrawer pairs={catalog.cardsFor([...pharmacistPicks, ...bestSellers]).filter(canBuy)} />
        <MobileTabBar />
        <StoreHydrator />
        <WishlistSync />
        </ClerkProvider>
      </body>
    </html>
  );
}
