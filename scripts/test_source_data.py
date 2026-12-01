import hashlib
import json
import math
import unittest
from datetime import date, datetime
from importlib import import_module
from pathlib import Path
from urllib.parse import urlparse

from wid_percentiles import BOUNDARIES


ROOT = Path(__file__).resolve().parents[1]
wid = import_module('update-wid')


def read_data(path):
    return json.loads((ROOT / 'data' / path).read_text(encoding='utf-8'))


class SourceDataTests(unittest.TestCase):
    def assert_source_url(self, url, hostname=None, schemes=('https',)):
        parsed = urlparse(url)
        self.assertIn(parsed.scheme, schemes, url)
        self.assertTrue(parsed.hostname and not parsed.username and not parsed.password, url)
        if hostname:
            self.assertEqual(parsed.hostname, hostname, url)
        return parsed.path

    def test_wid_archive_matches_revision_ids_and_import_contract(self):
        archive = read_data('wealth/snapshots.json')
        snapshots = archive['snapshots']
        self.assertIn(archive['latestRevision'], snapshots)
        self.assertEqual(set(snapshots[archive['latestRevision']]['territories']), set(wid.TERRITORIES))
        for revision, snapshot in snapshots.items():
            with self.subTest(revision=revision):
                territories = snapshot['territories']
                canonical = json.dumps(territories, sort_keys=True, separators=(',', ':'), allow_nan=False)
                self.assertEqual(revision, 'wid-' + hashlib.sha256(canonical.encode('utf-8')).hexdigest()[:16])
                self.assertEqual(snapshot['revision'], revision)
                source = snapshot['source']
                self.assertEqual(source['name'], 'World Inequality Database')
                self.assert_source_url(source['url'], 'wid.world')
                self.assertIsNotNone(datetime.fromisoformat(source['checkedAt']).utcoffset())
                self.assertIn('WO', territories)
                for code, rows in territories.items():
                    years = [row['year'] for row in rows]
                    self.assertTrue(years, code)
                    self.assertEqual(years, sorted(set(years)), code)
                    for row in rows:
                        scope = f'{code} {row["year"]}'
                        shares = [row[key] for key in wid.PERCENTILES.values() if row[key] is not None]
                        self.assertTrue(shares, scope)
                        self.assertTrue(all(type(value) in (int, float) for value in shares), scope)
                        if 'adults' in row:
                            self.assertIs(type(row['adults']), int, scope)
                            self.assertGreater(row['adults'], 0, scope)

    def test_wid_fortune_curves_cover_the_full_percentile_grid(self):
        data = read_data('wealth/equivalence-2024.json')
        self.assertEqual(data['year'], 2024)
        self.assertEqual(data['percentiles'], BOUNDARIES)
        self.assertEqual(set(data['series']), set(wid.TERRITORIES))
        for code, series in data['series'].items():
            with self.subTest(territory=code):
                self.assertIs(type(series['adults']), int)
                self.assertGreater(series['adults'], 0)
                values = series['usd']
                self.assertEqual(len(values), len(BOUNDARIES) - 1)
                self.assertTrue(all(type(value) in (int, float) and math.isfinite(value) for value in values))
                self.assertEqual(values, sorted(values))

    def test_gapminder_directory_preserves_the_published_slice(self):
        rows = read_data('billionaires/gapminder-2025.json')
        self.assertEqual(len(rows), 4119)
        self.assertEqual(len({row[0] for row in rows}), len(rows))
        self.assertEqual(rows, sorted(rows, key=lambda row: (-row[2], row[1].casefold())))
        for person, name, worth, country, business, portrait, industry, company in rows:
            self.assertRegex(person, r'^[a-z0-9_]+$')
            self.assertTrue(name.strip(), person)
            self.assertIs(type(worth), int, person)
            self.assertGreater(worth, 0, person)
            self.assertRegex(country, r'^(?:[a-z]{3})?$')
            self.assertTrue(all(isinstance(value, str) for value in (business, portrait, industry, company)), person)

    def test_directory_portrait_and_company_records_have_provenance(self):
        rows = read_data('billionaires/gapminder-2025.json')
        people = {row[0] for row in rows}
        archive = read_data('billionaires/portraits.json')
        legacy = read_data('billionaires/legacy-portraits.json')
        portraits_dir = ROOT / 'public' / 'portraits'
        self.assertEqual(set(archive), {path.stem for path in (portraits_dir / 'archive').glob('*.jpg')})
        self.assertEqual(set(legacy), {row[5] for row in rows if row[5]})
        self.assertTrue(set(archive) <= people, sorted(set(archive) - people))
        for slug in legacy:
            self.assertTrue((portraits_dir / f'{slug}.jpg').is_file(), slug)
        for slug, photo in (*archive.items(), *legacy.items()):
            with self.subTest(portrait=slug):
                self.assertTrue(photo['author'].strip())
                self.assertTrue(photo['license'].strip())
                source_path = self.assert_source_url(photo['source'], 'commons.wikimedia.org')
                self.assertTrue(source_path.startswith('/wiki/File:'))
                if photo['license'] != 'Public domain' or photo['licenseUrl']:
                    self.assert_source_url(photo['licenseUrl'], 'creativecommons.org', schemes=('https', 'http'))
                if slug in archive:
                    self.assertRegex(photo['wikidata'], r'^Q[1-9]\d*$')
        for slug, records in read_data('billionaires/company-control.json').items():
            self.assertIn(slug, people)
            self.assertTrue(records, slug)
            for row in records:
                with self.subTest(person=slug, company=row['name']):
                    self.assert_source_url(row['url'])
                    date.fromisoformat(row['date'] + '-01')
                    self.assertIn(row['basis'], ('majority', 'joint', 'family', 'affiliates'))
                    if 'votes' in row:
                        self.assertTrue(0.5 < row['votes'] <= 1)

    def test_sec_fallback_preserves_filing_identity_and_date(self):
        fallback = read_data('sec-form4-fallback.json')
        checked_at = datetime.fromisoformat(fallback['checkedAt'].replace('Z', '+00:00'))
        self.assertIsNotNone(checked_at.utcoffset())
        items = fallback['items']
        self.assertTrue(items)
        self.assertEqual(len({item['id'] for item in items}), len(items))
        for item in items:
            with self.subTest(filing=item['id']):
                accession = item['id'].split(':')[0]
                self.assertRegex(item['id'], r'^\d{10}-\d{2}-\d{6}(?::[1-9]\d*)?$')
                path = self.assert_source_url(item['url'], 'www.sec.gov')
                self.assertRegex(path, rf'^/Archives/edgar/data/\d+/{accession.replace("-", "")}/')
                self.assertLessEqual(date.fromisoformat(item['date']), checked_at.date())
                if item['shares'] is not None:
                    self.assertTrue(math.isfinite(item['shares']) and item['shares'] >= 0)
