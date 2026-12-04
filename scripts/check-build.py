#!/usr/bin/env python3
"""Checks on the built site: analytics snippet, copy rules, headings, JSON-LD, FAQ parity, links."""
import json, re, sys, os, glob
from bs4 import BeautifulSoup

dist, snippet_file = sys.argv[1], sys.argv[2]
snippet = open(snippet_file, encoding="utf-8").read().rstrip("\n")
BANNED = re.compile(r"[–—]|\b(software|SaaS platform|our platform|free|trial|refundable|refund|money-back|guarantee\w*|EasyOrder|Nango|14% to 6%)\b|\d+\s*(to|-)\s*\d+\s*months|last \d+ months|lookback|look-back", re.I)
INTELLIBLE_IS = re.compile(r"Intellible (is|as) an? (software|tool|platform|SaaS)", re.I)
problems = 0
files = sorted(glob.glob(os.path.join(dist, "**/index.html"), recursive=True))
internal = set()
for f in files:
    page = "/" + os.path.relpath(os.path.dirname(f), dist).replace(".", "").strip("/")
    html = open(f, encoding="utf-8").read()
    out = []
    if snippet not in html:
        out.append("analytics snippet not byte-identical")
    s = BeautifulSoup(html, "lxml")
    body = s.body
    for t in body(["script", "style"]):
        t.decompose()
    text = body.get_text(" ", strip=True)
    head_text = " ".join([s.title.string or ""] + [m.get("content", "") for m in s.find_all("meta")])
    for m in BANNED.finditer(text + " || " + head_text):
        ctx = (text + " || " + head_text)[max(0, m.start() - 50): m.end() + 30]
        if "©" in ctx:
            continue
        out.append(f"copy: ...{ctx}...")
    for m in INTELLIBLE_IS.finditer(text):
        out.append("copy: " + m.group(0))
    hs = [int(h.name[1]) for h in s.find_all(re.compile(r"^h[1-6]$"))]
    if hs.count(1) != 1:
        out.append(f"h1 count {hs.count(1)}")
    for a, b in zip(hs, hs[1:]):
        if b > a + 1:
            out.append(f"heading skip h{a} to h{b}")
            break
    lds = [json.loads(x.string) for x in BeautifulSoup(html, "lxml").find_all("script", type="application/ld+json")]
    types = [n.get("@type") for d in lds for n in d.get("@graph", [d])]
    if "Organization" not in types:
        out.append("no Organization")
    ld_text = json.dumps(lds, ensure_ascii=False)
    for m in BANNED.finditer(ld_text):
        out.append("ld copy: " + ld_text[max(0, m.start() - 50): m.end() + 30])
    visible = {}
    for d in s.find_all("details"):
        q = re.sub(r"\s+", " ", d.summary.get_text(" ", strip=True))
        visible[q] = re.sub(r"\s+", " ", " ".join(x.get_text(" ", strip=True) for x in d.find_all(["p", "li"])))
    for d in lds:
        for n in d.get("@graph", [d]):
            if n.get("@type") == "FAQPage":
                for qn in n["mainEntity"]:
                    q, a = qn["name"], qn["acceptedAnswer"]["text"]
                    norm = lambda x: re.sub(r"\s+([,.;:?)])", r"\1", re.sub(r"\s+", " ", x)).strip()
                    if q not in visible:
                        out.append(f"FAQ q not visible: {q}")
                    elif norm(visible[q]) != norm(a):
                        out.append(f"FAQ answer differs: {q}\n      V: {norm(visible[q])[:160]}\n      J: {norm(a)[:160]}")
    for a in s.find_all("a", href=True):
        h = a["href"]
        if h.startswith("/") and not h.startswith("//"):
            internal.add(h.split("#")[0].split("?")[0] or "/")
    print(f"{page or '/'}: {'OK' if not out else ''}; types={sorted(set(types))}")
    for o in out:
        problems += 1
        print("   !", o)
for h in sorted(internal):
    p = os.path.join(dist, h.strip("/"))
    if not (os.path.isfile(p) or os.path.isfile(os.path.join(p, "index.html"))):
        problems += 1
        print("   ! broken internal link", h)
print("problems:", problems)
