#!/usr/bin/env python3
"""Port the aeo-dec-2026 question pages into JSON data for the Astro build.

Usage: extract.py <dir with slug.html files> <out dir>
Keeps title, meta, canonical, OG, JSON-LD and the article text. Applies copy-rule fixes,
rebuilds FAQPage JSON-LD from the visible FAQ so it matches word for word.
"""
import json, re, sys, glob, os
from bs4 import BeautifulSoup, Comment

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)

ICP_OLD = "Our focus is B2B SaaS, fintech, edtech payments, foodtech and cloud kitchen operators"
ICP_NEW = ("Our focus is B2B companies with recurring revenue and about 50 to 500 staff: B2B SaaS, "
           "payroll and EOR, contract logistics, B2B marketplaces, retainer agencies and managed services")

# (old, new) string fixes applied to the raw HTML, head and JSON-LD included.
FIXES = [
    (", CloudKitchens and EasyOrder", " and CloudKitchens"),
    ("Pull every churned account from the last 24 months in your CRM.", "Pull your churned accounts from your CRM."),
    ("EasyOrder arrived as a LinkedIn message from the person who would become my manager: we were in the same industry, and would I be open to a chat.",
     "The next role arrived as a LinkedIn message from the person who would become my manager at a restaurant technology company: we were in the same industry, and would I be open to a chat."),
    ("After EasyOrder I went into fractional consulting", "After that role I went into fractional consulting"),
    ("A deal that never turned into a customer. It is a different list from churned accounts and needs different work, so it sits outside win-back intelligence.",
     "A deal that never turned into a customer, also called a closed-lost deal. It needs different evidence from a churned account: the stage reached, the reason given and how the deal behaved. Win-back intelligence covers both lists."),
    ("It covers churned accounts: companies that once paid you and have since left.",
     "It covers churned accounts, companies that once paid you and have since left, and closed-lost deals, prospects who went quiet or chose someone else."),
    ("/#steps", "/#how"), ("/#rehearse", "/#how"), ("/#who", "/#offers"),
]

LINK_FIX = {"/#steps": "/#how", "/#rehearse": "/#how", "/#who": "/#offers"}
DROP_CLASSES = {"glass", "reveal", "sol"}


def fix_text(s):
    for a, b in FIXES:
        s = s.replace(a, b)
    return s.replace(ICP_OLD, ICP_NEW)


def text_of(el):
    return re.sub(r"\s+", " ", el.get_text(" ", strip=True)).replace(" ,", ",").replace(" .", ".").replace(" ?", "?").replace(" :", ":").replace(" ;", ";").replace("( ", "(").replace(" )", ")").strip()


pages = []
for f in sorted(glob.glob(os.path.join(src, "*.html"))):
    slug = os.path.basename(f)[:-5]
    raw = fix_text(open(f, encoding="utf-8").read())
    s = BeautifulSoup(raw, "lxml")
    meta = lambda **kw: (s.find("meta", attrs=kw) or {}).get("content")
    d = {
        "slug": slug,
        "title": s.title.string.strip(),
        "description": meta(name="description"),
        "canonical": s.find("link", rel="canonical")["href"],
        "ogType": meta(property="og:type") or "article",
        "ogTitle": meta(property="og:title"),
        "ogDescription": meta(property="og:description"),
        "ogImage": meta(property="og:image"),
    }
    art = s.find("article")
    # Drop the old closing CTA block; the layout renders a CTA band with the same copy.
    for el in art.select(".q-close"):
        el.decompose()
    for c in art.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    for el in art.find_all(True):
        cls = [c for c in el.get("class", []) if c not in DROP_CLASSES]
        if cls:
            el["class"] = cls
        elif "class" in el.attrs:
            del el["class"]
        if el.name == "a" and el.get("href") in LINK_FIX:
            el["href"] = LINK_FIX[el["href"]]
        el.attrs.pop("style", None)
    h1 = art.find("h1")
    d["h1"] = text_of(h1)

    # Visible FAQ (details/summary) to rebuild FAQPage JSON-LD exactly.
    faq = []
    for det in art.select("details"):
        q = text_of(det.summary)
        parts = [text_of(x) for x in det.find_all(["p", "li"], recursive=True) if x.find_parent("details") is det]
        ans = " ".join(p for p in parts if p)
        faq.append({"q": q, "a": ans})

    graph = []
    for sc in s.find_all("script", type="application/ld+json"):
        j = json.loads(sc.string)
        for n in j.get("@graph", [j]):
            n.pop("@context", None)
            t = n.get("@type")
            if isinstance(n.get("alumniOf"), list):
                n["alumniOf"] = [a for a in n["alumniOf"] if a.get("name") != "EasyOrder"]
            if t == "Organization":
                continue  # the layout adds the full Organization node on every page
            if t == "FAQPage":
                if not faq:
                    continue
                n["mainEntity"] = [{"@type": "Question", "name": x["q"],
                                    "acceptedAnswer": {"@type": "Answer", "text": x["a"]}} for x in faq]
            graph.append(n)
    d["jsonld"] = graph
    d["faqCount"] = len(faq)
    body = art.decode_contents()
    body = re.sub(r"\n\s*\n+", "\n", body).strip()
    d["bodyHtml"] = body
    pages.append(d)
    with open(os.path.join(out, slug + ".json"), "w", encoding="utf-8") as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1)
    print(slug, "| h1:", d["h1"], "| faq:", len(faq), "| ld:", [n.get("@type") for n in graph])
