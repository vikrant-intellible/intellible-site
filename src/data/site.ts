// One data file for site facts, navigation and JSON-LD. Plan cards and Offer schema read the same values.

export const SITE = "https://www.intellible.io";
export const CALENDLY = "https://calendly.com/vikrant-intellible/30min";
export const EMAIL = "vikrant@intellible.io";
export const LINKEDIN = "https://www.linkedin.com/company/intellible/";
export const OG_IMAGE = `${SITE}/og.jpg`;

export const OFFER_LINE =
  "Intellible ranks your churned accounts and closed-lost deals by who is worth a second call, why they left, what has changed and how to open the conversation. Your team makes the call.";

export const SHORT_DESCRIPTION =
  "Intellible is a win-back intelligence service for B2B teams. We find which churned accounts and closed-lost deals are worth winning back, why they were lost, what has changed and how to open the call.";

export const MARKETS = "UAE, KSA, the GCC and the EU";

export const NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/churned-accounts", label: "Churned accounts" },
  { href: "/win-back-lost-deals", label: "Win back lost deals" },
  { href: "/pricing", label: "Pricing" },
  { href: "/resources", label: "Resources" },
  { href: "/about", label: "About" },
];

export const AUDIT = {
  name: "Win-back audit",
  tag: "Start here",
  price: "US$1,200 one-off, excluding VAT",
  priceValue: "1200",
  currency: "USD",
  includes: [
    "A kick-off session",
    "We clean your lost and churned accounts and deals",
    "We score which are worth winning back and why they left",
    "A checked deliverable",
    "A handover session where your team makes the call",
  ],
  credit: "Fully credited toward an ongoing plan if you continue within 60 days.",
  cta: "Book a call to scope it",
};

export const COMING_SOON_PLANS = [
  {
    name: "Ongoing win-back intelligence",
    tag: "Coming soon",
    line: "The audit, run continuously. New lost accounts are scored as they appear and the list is refreshed quarterly.",
  },
  { name: "Win-back calling", tag: "Coming soon", line: "" },
];

const AREA_SERVED = [
  { "@type": "Country", name: "United Arab Emirates" },
  { "@type": "Country", name: "Saudi Arabia" },
  { "@type": "Place", name: "Gulf Cooperation Council (GCC)" },
  { "@type": "Place", name: "European Union (EU)" },
];

export const ORG_ID = `${SITE}/#org`;
export const SERVICE_ID = `${SITE}/#service`;
export const OFFER_ID = `${SITE}/#audit-offer`;

export const organization = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "Intellible",
  url: `${SITE}/`,
  logo: OG_IMAGE,
  description: SHORT_DESCRIPTION,
  email: EMAIL,
  foundingDate: "2026-08",
  address: { "@type": "PostalAddress", addressLocality: "Dubai", addressCountry: "AE" },
  foundingLocation: { "@type": "Place", name: "Dubai, United Arab Emirates" },
  disambiguatingDescription:
    'Intellible is a B2B win-back intelligence service based in Dubai. Not to be confused with the word "intelligible".',
  areaServed: AREA_SERVED,
  sameAs: [
    "https://www.linkedin.com/company/intellible/",
    "https://clutch.co/profile/intellible",
    "https://www.crunchbase.com/organization/intellible",
  ],
  founder: { "@id": `${SITE}/#founder` },
};

export const person = {
  "@type": "Person",
  "@id": `${SITE}/#founder`,
  name: "Vikrant Sharma",
  jobTitle: "Founder",
  url: `${SITE}/founder`,
  worksFor: { "@id": ORG_ID },
  sameAs: ["https://www.linkedin.com/in/vikrantsharma10/"],
  description:
    "Founder of Intellible. 9 years in operations across MENA and India at Zomato, Uber Eats, Careem and CloudKitchens. Built an XGBoost churn model himself. Lean Six Sigma Green Belt.",
};

export const website = {
  "@type": "WebSite",
  "@id": `${SITE}/#site`,
  url: `${SITE}/`,
  name: "Intellible",
  inLanguage: "en-GB",
  publisher: { "@id": ORG_ID },
};

export const auditOffer = {
  "@type": "Offer",
  "@id": OFFER_ID,
  name: AUDIT.name,
  url: `${SITE}/pricing`,
  price: AUDIT.priceValue,
  priceCurrency: AUDIT.currency,
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: AUDIT.priceValue,
    priceCurrency: AUDIT.currency,
    valueAddedTaxIncluded: false,
  },
  description: `${AUDIT.price}. ${AUDIT.credit}`,
  availability: "https://schema.org/InStock",
  itemOffered: { "@id": SERVICE_ID },
  seller: { "@id": ORG_ID },
  areaServed: AREA_SERVED,
};

export function service(withOffer = false) {
  return {
    "@type": "Service",
    "@id": SERVICE_ID,
    name: "Win-back intelligence",
    serviceType: "Win-back intelligence",
    provider: { "@id": ORG_ID },
    description: `${SHORT_DESCRIPTION} Your team makes the call. We never contact your customers.`,
    areaServed: AREA_SERVED,
    audience: {
      "@type": "BusinessAudience",
      name: "B2B teams in sales, revenue, customer success, marketing and growth",
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Win-back intelligence",
      itemListElement: [
        { "@type": "Service", name: "Churned accounts", description: "Customers who paid and then left." },
        { "@type": "Service", name: "Win back lost deals", description: "Closed-lost deals: prospects who went quiet or chose someone else." },
      ],
    },
    ...(withOffer ? { offers: { "@id": OFFER_ID } } : {}),
  };
}

// A page-level Service for an offer page, linked to the main service and the audit Offer by @id.
export function offerService(url: string, name: string, description: string) {
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    name,
    serviceType: "Win-back intelligence",
    url,
    description,
    provider: { "@id": ORG_ID },
    areaServed: AREA_SERVED,
    audience: {
      "@type": "BusinessAudience",
      name: "B2B teams in sales, revenue, customer success, marketing and growth",
    },
    isRelatedTo: { "@id": SERVICE_ID },
    offers: { "@id": OFFER_ID },
  };
}

export function webPage(url: string, name: string, description: string, extra: Record<string, unknown> = {}) {
  return {
    "@type": "WebPage",
    "@id": `${url}#page`,
    url,
    name,
    description,
    inLanguage: "en-GB",
    isPartOf: { "@id": `${SITE}/#site` },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    datePublished: "2026-12-04",
    dateModified: "2026-12-04",
    ...extra,
  };
}

export type QA ={ q: string; a: string; html?: string };

export function faqPage(id: string, items: QA[]) {
  return {
    "@type": "FAQPage",
    "@id": id,
    mainEntity: items.map((x) => ({
      "@type": "Question",
      name: x.q,
      acceptedAnswer: { "@type": "Answer", text: x.a },
    })),
  };
}

export function breadcrumb(url: string, name: string) {
  return {
    "@type": "BreadcrumbList",
    "@id": `${url}#breadcrumb`,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name, item: url },
    ],
  };
}

// Sitemap order and lastmod. 2026-12-04 marks pages changed in the Astro rebuild.
export const CHANGED = "2026-12-04";
export const RESOURCES = {
  service: [
    { href: "/how-it-works", label: "How it works: from an export to a ranked call list" },
    { href: "/churned-accounts", label: "Win back churned customers" },
    { href: "/win-back-lost-deals", label: "Win back lost deals" },
    { href: "/pricing", label: "Pricing" },
  ],
  company: [
    { href: "/", label: "Intellible home" },
    { href: "/about", label: "About Intellible" },
    { href: "/founder", label: "Vikrant Sharma, founder" },
  ],
  guides: [
    { href: "/win-back-intelligence", label: "What is win-back intelligence?" },
    { href: "/how-to-win-back-lost-b2b-customers", label: "How do you win back lost B2B customers?" },
    { href: "/why-lost-b2b-customers-come-back", label: "Why do lost B2B customers come back?" },
    { href: "/win-back-intelligence-europe", label: "How can B2B teams in Europe win back churned customers?" },
    { href: "/who-helps-b2b-teams-win-back-churned-customers", label: "Who helps B2B teams win back churned customers?" },
  ],
  comparisons: [
    { href: "/win-back-vs-churn-prevention", label: "Churn prevention vs win-back" },
    { href: "/win-back-intelligence-vs-churn-prediction", label: "Churn prediction vs win-back intelligence" },
    { href: "/win-back-campaign-vs-account-by-account", label: "Win-back email campaign vs account by account" },
    { href: "/win-back-research-in-house", label: "Win-back research in-house with your CRM or AI" },
    { href: "/win-back-intelligence-vs-intent-data", label: "Intent data vs win-back intelligence" },
    { href: "/win-back-intelligence-vs-outsourced-calling", label: "Outsourced calling vs your own team" },
  ],
  reference: [
    { href: "/faq", label: "Questions about Intellible" },
    { href: "/glossary", label: "Win-back glossary" },
    { href: "/audit", label: "The lost accounts self-check" },
  ],
};
