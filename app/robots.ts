import type { MetadataRoute } from "next";
import { isDemoHost, siteUrl } from "@/content/site";

// The demo on *.vercel.app stays out of search engines; the real domain is open.
// Google's testing tools (Rich Results Test, URL Inspection) may still read the demo: they
// never add pages to search, and every demo page also carries noindex.
// AI-training and other non-search crawlers kept off the whole site. Same list Cloudflare's
// "managed robots.txt" used to prepend; it lives here instead because Cloudflare's version also
// adds Content-Signal lines, which Lighthouse reports as an invalid robots.txt. Search crawlers
// (Googlebot, Bingbot…) are not on it.
const BLOCKED_BOTS = [
  "Amazonbot",
  "Applebot-Extended",
  "Bytespider",
  "CCBot",
  "ClaudeBot",
  "Claude-Web",
  "anthropic-ai",
  "Diffbot",
  "Google-Extended",
  "GoogleOther",
  "Google-CloudVertexBot",
  "GPTBot",
  "omgili",
  "cohere-ai",
  "MistralAI-Training",
  "meta-externalagent",
  "Baiduspider",
  "PetalBot",
  "AwarioSmartBot",
  "AwarioRssBot",
  "QualifiedBot",
  "Cotoyogi",
  "ICC-Crawler",
  "atlassian-bot",
  "FishBot",
  "BorderxBot",
  "NavuBot",
  "SemrushBot-SWA",
  "WARDBot",
  "magpie-crawler",
  "KimiBot",
  "CitibotSiteCrawler",
];

export default function robots(): MetadataRoute.Robots {
  if (isDemoHost) return { rules: [{ userAgent: "Google-InspectionTool", allow: "/" }, { userAgent: "*", disallow: "/" }] };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/account", "/admin", "/checkout", "/wishlist", "/sign-in", "/sign-up"] },
      { userAgent: BLOCKED_BOTS, disallow: "/" },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
