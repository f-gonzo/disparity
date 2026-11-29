#!/usr/bin/env python3
"""Build a versioned atlas snapshot from the public WID bulk CSV exports."""

import argparse
import csv
import hashlib
import io
import json
import math
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen
from wid_percentiles import AVERAGE, BUCKETS, crossing


TERRITORIES = (
    'WO US CA AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE GB CH NO IS AU NZ'
).split()
SERIES = 'shweal992j'
POPULATION = 'npopul992i'
PERCENTILES = {
    'p99.9p100': 'top01', 'p99p100': 'top1', 'p90p100': 'top10', 'p0p50': 'bottom50',
}
WEALTH_GROUPS = set(BUCKETS) | {'p0p100'}
DATA_DIR = Path(__file__).resolve().parents[1] / 'data' / 'wealth'
BASE_URL = 'https://wid.world/bulk_download/'


def read_series(rows, source_code):
    reader = csv.DictReader(rows, delimiter=';')
    fields = {'country', 'variable', 'percentile', 'year', 'value'}
    if not fields.issubset(reader.fieldnames or []):
        raise ValueError(f'Unexpected CSV columns for {source_code}')

    values = {}
    grades = {}
    averages = {}
    populations = {}
    for row in reader:
        group = row['percentile']
        key = PERCENTILES.get(group) if row['variable'] == SERIES else None
        is_average = row['variable'] == AVERAGE and group in WEALTH_GROUPS
        is_population = row['variable'] == POPULATION and group == 'p0p100'
        if row['country'] != source_code or (key is None and not is_average and not is_population):
            continue
        year = int(row['year'])
        if not 1800 <= year <= 2100:
            continue
        raw_value = row['value'].strip()
        if not raw_value or raw_value == '.':
            continue
        value = float(raw_value)
        if not math.isfinite(value):
            raise ValueError(f'Non-finite WID value for {source_code} {year} {key}')
        if is_population:
            if value <= 0 or not value.is_integer() or (year in populations and populations[year] != value):
                raise ValueError(f'Invalid adult population for {source_code} {year}')
            populations[year] = int(value)
            continue
        if is_average:
            means = averages.setdefault(year, {})
            if group in means and means[group] != value:
                raise ValueError(f'Conflicting WID wealth average for {source_code} {year} {group}')
            means[group] = value
            continue
        observation = values.setdefault(year, dict.fromkeys(PERCENTILES.values()))
        if observation[key] is not None and observation[key] != value:
            raise ValueError(f'Conflicting WID values for {source_code} {year} {key}')
        observation[key] = value
        quality = row.get('data_quality', '').strip()
        if quality in {'0', '1', '2', '3', '4', '5'}:
            grades.setdefault(year, set()).add(quality)

    if not values:
        raise ValueError(f'No {SERIES} observations for {source_code}')

    result = []
    for year, observation in sorted(values.items()):
        top = [observation[key] for key in ('top01', 'top1', 'top10') if observation[key] is not None]
        if any(left > right + 0.0001 for left, right in zip(top, top[1:])):
            raise ValueError(f'Invalid nested shares for {source_code} {year}')
        item = {'year': year, **observation}
        if year in populations:
            item['adults'] = populations[year]
        if year in grades:
            item['estimated'] = '0' in grades[year]
        means = averages.get(year, {})
        if WEALTH_GROUPS <= means.keys() and means['p0p100'] > 0:
            values_by_rank = [means[group] for group in BUCKETS]
            equivalents = {}
            for metric in ('top01', 'top1'):
                share = observation[metric]
                if share is None or share <= 0:
                    continue
                percentile = crossing(values_by_rank, means['p0p100'] * share)
                if percentile is not None:
                    equivalents[metric] = round(percentile, 4)
            if equivalents:
                item['equivalent'] = equivalents
        result.append(item)
    return result


def load_territory(territory, csv_dir):
    source_code = 'WO-PPP' if territory == 'WO' else territory
    filename = f'WID_data_{source_code}.csv'
    if csv_dir is not None:
        with (csv_dir / filename).open(encoding='utf-8-sig', newline='') as rows:
            return read_series(rows, source_code)
    with urlopen(BASE_URL + filename, timeout=90) as response:
        with io.TextIOWrapper(response, encoding='utf-8-sig', newline='') as rows:
            return read_series(rows, source_code)


def collect_territories(csv_dir):
    result = {}
    with ThreadPoolExecutor(max_workers=4) as pool:
        futures = {code: pool.submit(load_territory, code, csv_dir) for code in TERRITORIES}
        for code, future in futures.items():
            rows = future.result()
            result[code] = rows
            complete = sum(all(row[key] is not None for key in PERCENTILES.values()) for row in rows)
            print(f'{code}: {len(rows)} years ({rows[0]["year"]}–{rows[-1]["year"]}), {complete} complete', flush=True)
    return result


def save_snapshot(territories, data_dir):
    payload = json.dumps(territories, sort_keys=True, separators=(',', ':'), allow_nan=False)
    revision = f'wid-{hashlib.sha256(payload.encode()).hexdigest()[:16]}'
    archive_path = data_dir / 'snapshots.json'
    archive = {'latestRevision': '', 'snapshots': {}}
    if archive_path.exists():
        archive = json.loads(archive_path.read_text(encoding='utf-8'))
    if archive['latestRevision'] == revision:
        print(f'Unchanged: {revision}')
        return

    if revision not in archive['snapshots']:
        archive['snapshots'][revision] = {
            'revision': revision,
            'source': {
                'name': 'World Inequality Database',
                'url': 'https://wid.world/data/',
                'checkedAt': datetime.now(timezone.utc).replace(microsecond=0).isoformat(),
            },
            'territories': territories,
        }
    archive['latestRevision'] = revision
    data_dir.mkdir(parents=True, exist_ok=True)
    temporary_path = archive_path.with_suffix('.tmp')
    temporary_path.write_text(json.dumps(archive, separators=(',', ':'), allow_nan=False) + '\n', encoding='utf-8')
    os.replace(temporary_path, archive_path)
    print(f'Saved {revision}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--csv-dir', type=Path, help='Read an existing set of official bulk downloads.')
    arguments = parser.parse_args()
    save_snapshot(collect_territories(arguments.csv_dir), DATA_DIR)
