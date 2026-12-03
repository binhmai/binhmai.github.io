#!/usr/bin/env python3
"""
Add a new publication to data/publications.json from a DOI via the Crossref API.

Usage:
    python scripts/add_paper.py 10.1021/jacs.6c00001 --category "Biocatalysis"
    python scripts/add_paper.py 10.1038/s41929-026-00001-0 --category "Homogeneous Catalysis" --corresponding
"""

import argparse
import json
import os
import urllib.parse
import urllib.request

VALID_CATEGORIES = [
    "Homogeneous Catalysis",
    "Biocatalysis",
    "Machine Learning",
    "Biosimulations & Drug Design",
    "Solid State Chemistry",
]

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB_JSON = os.path.join(ROOT, "data", "publications.json")


def fetch_crossref(doi: str) -> dict:
    clean_doi = doi.strip().removeprefix("https://doi.org/").removeprefix("http://doi.org/")
    url = f"https://api.crossref.org/works/{urllib.parse.quote(clean_doi, safe='')}"
    req = urllib.request.Request(url, headers={"User-Agent": "binhmai.github.io/1.0 (mailto:binh.mai@pitt.edu)"})
    with urllib.request.urlopen(req, timeout=15) as resp:
        return json.loads(resp.read().decode("utf-8"))["message"]


def format_authors(author_list: list) -> str:
    names = []
    for a in author_list:
        given = a.get("given", "").strip()
        family = a.get("family", "").strip()
        names.append(f"{given} {family}".strip())
    if len(names) > 1:
        return ", ".join(names[:-1]) + ", and " + names[-1]
    return names[0] if names else ""


def main():
    parser = argparse.ArgumentParser(description="Add a publication by DOI to data/publications.json")
    parser.add_argument("doi", help="Paper DOI (e.g., 10.1021/jacs.5c10238)")
    parser.add_argument("--category", "-c", required=True, choices=VALID_CATEGORIES, help="Research category")
    parser.add_argument("--corresponding", action="store_true", help="Mark Binh Khanh Mai as corresponding author (*)")
    parser.add_argument("--equal", action="store_true", help="Mark equal contribution (§)")
    parser.add_argument("--sharedit", default="", help="Optional SharedIt URL")
    args = parser.parse_args()

    meta = fetch_crossref(args.doi)
    with open(PUB_JSON, encoding="utf-8") as f:
        data = json.load(f)

    next_num = max(p["num"] for p in data["publications"]) + 1
    title = (meta.get("title") or ["Untitled"])[0].strip()
    journal = (meta.get("short-container-title") or meta.get("container-title") or ["Unknown Journal"])[0].strip()
    date_parts = (meta.get("published-print") or meta.get("published-online") or meta.get("issued") or {}).get("date-parts", [[2026]])
    year = int(date_parts[0][0])
    volume = meta.get("volume", "")
    page = meta.get("page") or meta.get("article-number") or ""
    details = ", ".join(x for x in [volume, page] if x) + "." if (volume or page) else ""
    authors = format_authors(meta.get("author", []))
    if args.corresponding and "Binh Khanh Mai*" not in authors:
        authors = authors.replace("Binh Khanh Mai", "Binh Khanh Mai*")

    doi = meta.get("DOI", args.doi.strip())
    entry = {
        "num": next_num,
        "year": year,
        "authors": authors,
        "title": title,
        "journal": journal,
        "citation_details": details,
        "full_citation": f"{journal}, {year}, {details}".strip(),
        "doi": doi,
        "url": f"https://doi.org/{doi}",
        "extra_links": [{"label": "SharedIt link", "url": args.sharedit}] if args.sharedit else [],
        "highlights": [],
        "categories": [args.category],
        "corresponding": args.corresponding,
        "equal_contribution": args.equal,
        "hot_paper": False,
        "book_chapter": False,
        "book_note": None,
        "images": [],
    }

    data["publications"].insert(0, entry)
    data["meta"]["total"] = len(data["publications"])
    data["meta"]["year_max"] = max(p["year"] for p in data["publications"])
    for cat_obj in data["meta"]["categories"]:
        cat_obj["count"] = sum(1 for p in data["publications"] if cat_obj["name"] in p["categories"])

    with open(PUB_JSON, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2, ensure_ascii=False)

    print(f"Added publication #{next_num}: {title} ({journal}, {year})")


if __name__ == "__main__":
    main()
