#!/usr/bin/env python3
"""
ADAPT 3.0 — Repeatable educational link checker.
Parses every URL and expected title fragment from js/data/sources.js,
verifies HTTP status, checks for soft-404s / unrelated redirects,
and prints a concise report. Exits non-zero if any source fails.
"""
import re
import ssl
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCES_FILE = ROOT / "js" / "data" / "sources.js"

BAD_PATTERNS = [
    r"page not found",
    r"\b404\b",
    r"error occurred",
    r"access denied",
    r"document not found",
    r"article not found",
]


def parse_sources(text: str):
    entries = []
    blocks = re.findall(r"\{([^{}]*?url:\s*['\"][^'\"]+['\"][^{}]*?)\}", text, re.S)
    for b in blocks:
        def grab(field):
            m = re.search(rf"{field}:\s*(['\"])(.*?)\1", b, re.S)
            return m.group(2) if m else ""
        entries.append({
            "id": grab("id"),
            "title": grab("title"),
            "url": grab("url"),
            "check": grab("verifyKeyword"),
        })
    return entries


def check_url(entry, ctx):
    url = entry["url"]
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": (
                "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
                "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
            ),
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=12, context=ctx) as resp:
            status = resp.status
            final_url = resp.geturl()
            raw = resp.read(131072).decode("utf-8", errors="ignore")
    except Exception as exc:
        return False, f"ERR {exc}", "", url

    m = re.search(r"<title[^>]*>(.*?)</title>", raw, re.S | re.I)
    page_title = re.sub(r"\s+", " ", m.group(1)).strip() if m else ""
    low_title = page_title.lower()

    if status not in (200, 203):
        return False, f"HTTP {status}", page_title, final_url

    for pat in BAD_PATTERNS:
        if re.search(pat, low_title):
            return False, f"SOFT-404 ({pat})", page_title, final_url

    # PubMed returns a JS challenge shell (HTTP 203) to bots; verify via E-utilities title
    if "pubmed.ncbi.nlm.nih.gov" in url and (not page_title or page_title == "pubmed.ncbi.nlm.nih.gov"):
        pmid = re.search(r"/(\d+)/?", url)
        if pmid:
            try:
                api = f"https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id={pmid.group(1)}"
                with urllib.request.urlopen(api, timeout=10, context=ctx) as ar:
                    import json
                    rec = json.loads(ar.read())["result"][pmid.group(1)]
                    page_title = rec.get("title", "")
                    low_title = page_title.lower()
            except Exception as exc:
                return False, f"PUBMED-API ERR {exc}", page_title, final_url

    kw = (entry["check"] or "").lower()
    if kw and kw not in low_title and kw not in raw.lower()[:65536]:
        return False, f"KEYWORD MISMATCH ('{kw}')", page_title, final_url

    return True, f"HTTP {status}", page_title, final_url


def main():
    if not SOURCES_FILE.exists():
        print(f"Missing {SOURCES_FILE}")
        sys.exit(2)
    entries = parse_sources(SOURCES_FILE.read_text(encoding="utf-8"))
    if not entries:
        print("No sources parsed from sources.js")
        sys.exit(2)

    ctx = ssl.create_default_context()
    failures = 0
    print(f"Checking {len(entries)} educational sources...\n")
    for e in entries:
        ok, status, title, final_url = check_url(e, ctx)
        tag = "PASS" if ok else "FAIL"
        if not ok:
            failures += 1
        print(f"[{tag}] {e['id']:26s} | {status:10s} | {title[:78]}")
        if not ok:
            print(f"       URL: {e['url']} -> {final_url}")

    print(f"\nResult: {len(entries) - failures}/{len(entries)} passed, {failures} failed.")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
