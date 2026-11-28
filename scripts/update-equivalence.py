#!/usr/bin/env python3
"""Extract WID generalized wealth percentiles for a pinned editorial edition."""

import argparse
import csv
import json
import math
from decimal import Decimal
from pathlib import Path

from importlib import import_module

TERRITORIES = import_module("update-wid").TERRITORIES
CUTS = (
    list(map(Decimal, range(100)))
    + [Decimal(i) / 10 for i in range(991, 1000)]
    + [Decimal(i) / 100 for i in range(9991, 10000)]
    + [Decimal(i) / 1000 for i in range(99991, 100000)]
    + [Decimal(100)]
)
BUCKETS = [f"p{lo}p{hi}" for lo, hi in zip(CUTS, CUTS[1:])]
AVERAGE = "ahweal992j"
POPULATION = "npopul992i"
EXCHANGE = "xlcusx999i"
ROOT = Path(__file__).resolve().parents[1]


def read_territory(path, source, year):
    keys = {(AVERAGE, bucket) for bucket in BUCKETS}
    keys |= {(POPULATION, "p0p100"), (EXCHANGE, "p0p100")}
    values = {}
    with path.open(encoding="utf-8-sig", newline="") as rows:
        for row in csv.DictReader(rows, delimiter=";"):
            key = row["variable"], row["percentile"]
            if row["year"] != str(year) or row["country"] != source or key not in keys:
                continue
            raw = row["value"].strip()
            if not raw or raw == ".":
                continue
            value = float(raw)
            if not math.isfinite(value) or (key in values and values[key] != value):
                raise ValueError(f"Invalid WID value for {source} {key}")
            values[key] = value
    missing = keys - values.keys()
    if missing:
        raise ValueError(f"Missing {len(missing)} WID series for {source} in {year}")
    population = values[POPULATION, "p0p100"]
    exchange = values[EXCHANGE, "p0p100"]
    if population <= 0 or not population.is_integer() or exchange <= 0:
        raise ValueError(f"Invalid population or dollar exchange rate for {source}")
    return {"adults": int(population), "usd": [round(values[AVERAGE, bucket] / exchange, 2) for bucket in BUCKETS]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv-dir", type=Path, required=True)
    parser.add_argument("--world-csv", type=Path, required=True)
    parser.add_argument("--year", type=int, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    series = {}
    for code in TERRITORIES:
        source = "WO-MER" if code == "WO" else code
        path = args.world_csv if code == "WO" else args.csv_dir / f"WID_data_{source}.csv"
        series[code] = read_territory(path, source, args.year)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps({
        "year": args.year, "percentiles": list(map(float, CUTS)), "series": series,
    }, separators=(",", ":"), allow_nan=False) + "\n", encoding="utf-8")
    print(f"{args.year}: {len(series)} territories, {len(BUCKETS)} percentiles")


if __name__ == "__main__":
    main()
