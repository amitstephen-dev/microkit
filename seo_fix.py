#!/usr/bin/env python3
"""MicroKit growth fixer. Run from the site root AFTER build_registry.py; safe to re-run (idempotent).
Adds: crawlable internal links (related tools + /tools/ directory), real FAQ (visible + FAQPage schema, built only from
each tool.json facts), fixed meta descriptions, og:image, short titles. Usage: python seo_fix.py [--dry]"""
import json, re, sys, html
from pathlib import Path
ROOT = Path(__file__).resolve().parent; DRY = "--dry" in sys.argv; SITE = "https://microkit.site"; M = "<!-- mk-seo-fix -->"
FMT = {"webp": "WebP", "jpeg": "JPG", "plain": "TXT", "svg+xml": "SVG", "vnd.openxmlformats-officedocument.wordprocessingml.document": "DOCX"}
def fmt(m): s = m.split("/")[-1]; return FMT.get(s, s.upper())
E = html.escape
tools = {}
for p in sorted((ROOT / "tools").glob("*/tool.json")):
    d = json.loads(p.read_text(encoding="utf-8"))
    if d.get("status") == "published": tools[d["id"]] = d
bycat = {}
for d in tools.values(): bycat.setdefault(d["category"]["name"], []).append(d)

def new_desc(d):
    sd = d["shortDescription"].strip().rstrip("."); pr = d.get("processing", {})
    suf = "Free, private, runs in your browser." if pr.get("type") == "client-side" and not pr.get("externalApi") else "Free online tool."
    out = f"{sd}. {suf}"
    return out if len(out) <= 160 else (f"{sd}. Free online tool." if len(sd) < 140 else sd[:157] + "...")

def related(d, n=6):
    ids = [i for i in d.get("relatedTools", []) if i in tools and i != d["id"]]
    for t in bycat[d["category"]["name"]]:
        if len(ids) >= n: break
        if t["id"] not in ids and t["id"] != d["id"]: ids.append(t["id"])
    return [tools[i] for i in ids[:n]]

def faq(d):
    n, pr, q = d["name"], d.get("processing", {}), []
    q.append((f"Is {n} free?", f"Yes. {n} is free to use on MicroKit, and no account is needed."))
    if pr.get("type") == "client-side" and not pr.get("externalApi"):
        q.append((f"Is my data uploaded when I use {n}?", f"No. {n} runs in your browser, so what you enter or select stays on your device."))
    sf = d.get("supportedFormats") or {}
    if sf.get("input"): q.append((f"Which formats does {n} support?", "Input: " + ", ".join(dict.fromkeys(map(fmt, sf["input"]))) + ". Output: " + ", ".join(dict.fromkeys(map(fmt, sf.get("output") or sf["input"]))) + "."))
    if pr.get("maxFileSizeMB"): q.append((f"What is the maximum file size for {n}?", f"Files up to {pr['maxFileSizeMB']} MB are supported."))
    st = (d.get("guide") or {}).get("steps")
    if st: q.append((f"How do I use {n}?", " ".join(f"{i+1}. {s.rstrip('.')}." for i, s in enumerate(st))))
    if pr.get("offlineCapable"): q.append((f"Does {n} work offline?", "It can. Once MicroKit has loaded in your browser, this tool can work without a connection."))
    return q

STYLE = "<style>.mk-extra{max-width:900px;margin:32px auto;padding:0 16px;font:15px/1.6 system-ui,sans-serif;color:inherit}.mk-extra h2{font-size:1.15rem;margin:24px 0 8px}.mk-extra a{color:inherit;text-decoration:underline}.mk-extra ul{padding-left:1.2em}.mk-extra dt{font-weight:600;margin-top:10px}.mk-extra dd{margin:2px 0 0}</style>"
def patch(d):
    f = ROOT / "tools" / d["id"] / "index.html"; s = f.read_text(encoding="utf-8"); o = s; log = []
    m = re.search(r'<meta name="description" content="([^"]*)"', s)
    if m:
        old, nd = html.unescape(m.group(1)), new_desc(d)
        if old != nd:
            for a, b in ((E(old, quote=True), E(nd, quote=True)), (E(old), E(nd)), (old, nd), (json.dumps(old)[1:-1], json.dumps(nd)[1:-1])): s = s.replace(a, b)
            log.append("description")
    t = re.search(r"<title>([^<]*)</title>", s)
    if t and len(html.unescape(t.group(1))) > 60:
        short = f"{d['name']} | MicroKit"; s = s.replace(t.group(1), E(short, quote=False)).replace(f'og:title" content="{t.group(1)}"', f'og:title" content="{E(short)}"'); log.append("title")
    if "og:image" not in s and (ROOT / "tools" / d["id"] / d["thumbnail"]).exists():
        img = f"{SITE}/tools/{d['id']}/{d['thumbnail']}"
        tags = f'<meta property="og:image" content="{img}">\n<meta name="twitter:image" content="{img}">'
        s = re.sub(r'<meta name="twitter:card" content="[^"]*">', "", s)
        s = s.replace("</head>", tags + '\n<meta name="twitter:card" content="summary_large_image">\n</head>', 1); log.append("og:image")
    if M not in s:
        qa = faq(d); rel = related(d); ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": a, "acceptedAnswer": {"@type": "Answer", "text": b}} for a, b in qa]}
        block = (f'{M}{STYLE}<aside class="mk-extra"><h2>Frequently asked questions</h2><dl>' + "".join(f"<dt>{E(a)}</dt><dd>{E(b)}</dd>" for a, b in qa) + "</dl>"
                 f'<h2>Related tools</h2><ul>' + "".join(f'<li><a href="/tools/{r["id"]}/">{E(r["name"])}</a>: {E(r["shortDescription"])}</li>' for r in rel) + "</ul>"
                 f'<p>More <a href="/tools/#{d["category"]["id"]}">{E(d["category"]["name"])} tools</a> | <a href="/tools/">All free tools</a></p></aside>'
                 f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False).replace("</", "<\\/")}</script>')
        i = s.rfind("</main>"); i = i if i != -1 else s.rfind("</body>"); s = s[:i] + "\n" + block + "\n" + s[i:]; log.append("faq+related+links")
    if s != o and not DRY: f.write_text(s, encoding="utf-8")
    return log

def directory():
    items = "".join(f'<h2 id="{ts[0]["category"]["id"]}">{E(c)}</h2><ul>' + "".join(f'<li><a href="/tools/{t["id"]}/">{E(t["name"])}</a>: {E(t["shortDescription"])}</li>' for t in sorted(ts, key=lambda x: x["name"])) + "</ul>" for c, ts in sorted(bycat.items()))
    desc = f"Browse {len(tools)} free online tools for images, PDFs, text, developers and calculators. Free, private, runs in your browser."
    return (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>All Free Online Tools | MicroKit</title>'
            f'<meta name="description" content="{E(desc)}"><link rel="canonical" href="{SITE}/tools/"><meta name="robots" content="index,follow">'
            f'<meta property="og:title" content="All Free Online Tools | MicroKit"><meta property="og:description" content="{E(desc)}"><meta property="og:url" content="{SITE}/tools/"><meta property="og:type" content="website">'
            f'<style>body{{font:16px/1.6 system-ui,sans-serif;max-width:900px;margin:0 auto;padding:24px 16px}}a{{color:#2563eb}}h2{{margin-top:28px}}@media(prefers-color-scheme:dark){{body{{background:#111;color:#eee}}a{{color:#8ab4ff}}}}</style></head>'
            f'<body><h1>All free online tools</h1><p>{E(desc)} <a href="/">Open the MicroKit app</a>.</p>{items}</body></html>')
def sitemap_llms():
    p = ROOT / "sitemap.xml"; s = p.read_text(encoding="utf-8")
    if f"{SITE}/tools/</loc>" not in s and not DRY: p.write_text(s.replace("</urlset>", f"  <url><loc>{SITE}/tools/</loc><lastmod>{max(d['updatedAt'] for d in tools.values())}</lastmod></url>\n</urlset>"), encoding="utf-8")
    p = ROOT / "llms.txt"; s = p.read_text(encoding="utf-8")
    if "/tools/\n" not in s and not DRY: p.write_text(s.replace("- Sitemap:", f"- All tools (directory): {SITE}/tools/\n- Sitemap:"), encoding="utf-8")
if __name__ == "__main__":
    n = {}
    for d in tools.values():
        for k in patch(d): n[k] = n.get(k, 0) + 1
    if not DRY: (ROOT / "tools" / "index.html").write_text(directory(), encoding="utf-8"); sitemap_llms()
    print(("DRY RUN " if DRY else "") + f"{len(tools)} tools:", n or "nothing to change")
