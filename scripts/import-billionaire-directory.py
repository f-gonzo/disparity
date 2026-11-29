#!/usr/bin/env python3
"""Prepare Disparity's 2025 directory from Gapminder's open DDF source tables."""

import argparse
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PORTRAITS = {
    "elon_musk": "musk", "jeff_bezos": "bezos", "larry_page": "page",
    "michael_dell": "dell", "sergey_brin": "brin", "mark_zuckerberg": "zuckerberg",
    "larry_ellison": "ellison", "bernard_arnault": "arnault", "warren_buffett": "buffett",
    "steve_ballmer": "ballmer", "bill_gates": "gates",
}


def import_directory(directory):
    with (directory / "ddf--entities--person.csv").open(encoding="utf-8", newline="") as table:
        people = {row["person"]: row for row in csv.DictReader(table)}
    entries = {}
    with (directory / "ddf--datapoints--worth--by--person--time.csv").open(encoding="utf-8", newline="") as table:
        for row in csv.DictReader(table):
            if row["time"] != "2025":
                continue
            key = row["person"]
            person = people[key]
            worth = int(row["worth"])
            if not person["name"].strip() or worth <= 0 or key in entries:
                raise ValueError(f"Invalid or duplicate 2025 entry: {key}")
            entries[key] = [
                key, person["name"].strip(), worth, person["country"],
                person["source"].strip() or person["company"].strip() or person["industry"].strip(),
                PORTRAITS.get(key, ""), person["industry"].strip(), person["company"].strip(),
            ]
    if not entries:
        raise ValueError("No 2025 data")
    return sorted(entries.values(), key=lambda row: (-row[2], row[1].casefold()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("csv_dir", type=Path)
    args = parser.parse_args()
    rows = import_directory(args.csv_dir)
    output = ROOT / "data" / "billionaires" / "gapminder-2025.json"
    output.write_text(json.dumps(rows, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Imported {len(rows):,} entries")
