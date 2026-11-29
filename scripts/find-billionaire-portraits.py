#!/usr/bin/env python3
"""Find Wikimedia Commons portrait candidates across the archive for editorial review."""

import argparse
import collections
import concurrent.futures
import json
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
USER_AGENT = "Disparity/0.1 (https://github.com/f-gonzo/disparity; portrait attribution)"
BUSINESS = re.compile(
    r"business|billionaire|entrepreneur|investor|heiress|industrialist|financier|"
    r"executive|tycoon|founder|chairman|real estate|philanthropist|millionaire|banker",
    re.I,
)


def api(host, **params):
    url = "https://" + host + "/w/api.php?" + urllib.parse.urlencode(
        dict(format="json", formatversion=2, maxlag=5, **params)
    )
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                data = json.load(response)
            if data.get("error", {}).get("code") != "maxlag":
                return data
        except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError):
            if attempt == 2:
                raise
        time.sleep(2 ** (attempt + 1))
    raise RuntimeError("Wikimedia is busy")


def simplify(name):
    value = unicodedata.normalize("NFKD", name.casefold())
    return "".join(char for char in value if char.isalnum())


def claims(entity, identifier):
    return [
        claim["mainsnak"]["datavalue"]["value"]
        for claim in entity.get("claims", {}).get(identifier, [])
        if claim["rank"] != "deprecated" and "datavalue" in claim["mainsnak"]
    ]


def find(batch):
    titles = [re.sub(r"\s*(?:&|and) family\s*$", "", row[1], flags=re.I) for row in batch]
    lookup = collections.defaultdict(list)
    for title, row in zip(titles, batch):
        lookup[simplify(title)].append(row)
    records = api(
        "www.wikidata.org", action="wbgetentities", sites="enwiki", titles="|".join(titles),
        props="claims|descriptions|labels|sitelinks", languages="en", sitefilter="enwiki",
    )
    matches = []
    for qid, entity in records.get("entities", {}).items():
        images = claims(entity, "P18")
        if not images or not any(value["id"] == "Q5" for value in claims(entity, "P31")):
            continue
        description = entity.get("descriptions", {}).get("en", {}).get("value", "")
        if not BUSINESS.search(description):
            continue
        label = entity.get("labels", {}).get("en", {}).get("value", "")
        title = entity.get("sitelinks", {}).get("enwiki", {}).get("title", "")
        for row in lookup.get(simplify(title), lookup.get(simplify(label), [])):
            matches.append([row[0], row[1], row[3], row[4], row[7], qid, description, images[0]])
    return matches


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--limit", type=int)
    args = parser.parse_args()
    rows = json.loads((ROOT / "data/billionaires/gapminder-2025.json").read_text())
    rows = [row for row in rows[:args.limit] if not row[5] and "|" not in row[1]]
    batches = [rows[start:start + 30] for start in range(0, len(rows), 30)]
    rank = {row[0]: index for index, row in enumerate(rows)}
    matches = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as workers:
        for index, result in enumerate(workers.map(find, batches), 1):
            matches.extend(result)
            if index % 5 == 0 or index == len(batches):
                args.output.write_text(
                    json.dumps(sorted(matches, key=lambda row: rank[row[0]]), ensure_ascii=False, indent=2) + "\n"
                )
                print(f"{index}/{len(batches)} batches, {len(matches)} candidates", flush=True)


if __name__ == "__main__":
    main()
