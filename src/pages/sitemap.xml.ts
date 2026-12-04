// sitemap.xml with real lastmod dates. 2026-12-04: every page was rebuilt in the new layout that day.
import { SITE, CHANGED } from "../data/site";

const urls: [string, string][] = [
  ["/", CHANGED],
  ["/how-it-works", CHANGED],
  ["/churned-accounts", CHANGED],
  ["/win-back-lost-deals", CHANGED],
  ["/pricing", CHANGED],
  ["/audit", CHANGED],
  ["/about", CHANGED],
  ["/founder", CHANGED],
  ["/resources", CHANGED],
  ["/win-back-intelligence", CHANGED],
  ["/how-to-win-back-lost-b2b-customers", CHANGED],
  ["/why-lost-b2b-customers-come-back", CHANGED],
  ["/win-back-vs-churn-prevention", CHANGED],
  ["/win-back-campaign-vs-account-by-account", CHANGED],
  ["/win-back-research-in-house", CHANGED],
  ["/win-back-intelligence-vs-intent-data", CHANGED],
  ["/win-back-intelligence-vs-outsourced-calling", CHANGED],
  ["/win-back-intelligence-vs-churn-prediction", CHANGED],
  ["/win-back-intelligence-europe", CHANGED],
  ["/who-helps-b2b-teams-win-back-churned-customers", CHANGED],
  ["/faq", CHANGED],
  ["/glossary", CHANGED],
];

export function GET() {
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map(([p, d]) => `  <url><loc>${p === "/" ? `${SITE}/` : SITE + p}</loc><lastmod>${d}</lastmod></url>`).join("\n") +
    `\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
