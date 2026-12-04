# Intellible website

Astro, static output. Every page builds to `/path/index.html` and is served at `/path`, as before.

- `npm install`, then `npm run dev`, `npm run build` (output in `dist/`) or `npm run preview`.
- Vercel runs `astro build` and serves `dist/`. `vercel.json` (noindex headers for `/v/*`) stays at the repo root.
- `public/` holds files served as they are: fonts, `analytics.js`, `og.jpg`, `audit/og.jpg`, `robots.txt`, `llms.txt`, the verification `.txt`, `/v/*` and the demo videos in `public/video/`.
- `src/data/site.ts` is the one data file for navigation, plan cards and JSON-LD (Organization, Service, Offer). `src/data/analytics-head.html` is the gtag consent snippet, byte-identical to the old pages.
- Ported question and guide pages live in `src/data/pages/*.json` and render through `src/pages/[slug].astro`. `scripts/port-aeo-pages.py` produced them from the aeo-dec-2026 branch.
- `scripts/check-build.py dist src/data/analytics-head.html` checks the analytics snippet, copy rules, headings, Organization JSON-LD, FAQ parity and internal links.
- `sitemap.xml` comes from `src/pages/sitemap.xml.ts`.
