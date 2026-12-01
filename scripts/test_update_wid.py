import importlib.util
import io
import json
import tempfile
import unittest
from pathlib import Path


spec = importlib.util.spec_from_file_location('update_wid', Path(__file__).with_name('update-wid.py'))
update_wid = importlib.util.module_from_spec(spec)
spec.loader.exec_module(update_wid)


HEADER = 'country;variable;percentile;year;value;data_quality\n'


class WidImportTests(unittest.TestCase):
    def test_imports_nesting_negative_shares_and_missing_values(self):
        csv = io.StringIO(HEADER + '\n'.join([
            'WO-PPP;shweal992j;p99.9p100;2024;0.2;1',
            'WO-PPP;shweal992j;p99p100;2024;0.36;1',
            'WO-PPP;shweal992j;p90p100;2024;0.74;1',
            'WO-PPP;shweal992j;p0p50;2024;-0.01;0',
            'WO-PPP;shweal992j;p99p100;2023;0.34;1',
            'WO-PPP;shweal992i;p99.9p100;2023;0.19;1',
            'US;shweal992j;p99.9p100;2024;0.21;1',
        ]))
        first, second = update_wid.read_series(csv, 'WO-PPP')
        self.assertEqual(first, {
            'year': 2023, 'top01': None, 'top1': 0.34, 'top10': None,
            'bottom50': None, 'estimated': False,
        })
        self.assertEqual(second['bottom50'], -0.01)
        self.assertTrue(second['estimated'])

    def test_equivalent_crossing_carries_negative_wealth_forward(self):
        shares = ['US;shweal992j;p99.9p100;2024;0.2;1', 'US;npopul992i;p0p100;2024;702100;5']
        distribution = [
            f'US;ahweal992j;{bucket};2024;{-200 if index == 0 else 100};1'
            for index, bucket in enumerate(update_wid.BUCKETS)
        ]
        averages = ['US;ahweal992j;p0p100;2024;97;1', *distribution]
        row, = update_wid.read_series(io.StringIO(HEADER + '\n'.join(shares + averages)), 'US')
        self.assertEqual(row['equivalent'], {'top01': 22.4})
        self.assertEqual(row['adults'], 702100)

    def test_equivalent_crossing_distinguishes_an_exact_boundary_from_exhausting_the_curve(self):
        values = [0] * len(update_wid.BUCKETS)
        values[:3] = [-200, 500, 100]
        self.assertEqual(update_wid.crossing(values, 3), 2)
        self.assertEqual(update_wid.crossing(values, 3.5), 2.5)
        self.assertEqual(update_wid.crossing(values, 4), 3)
        self.assertIsNone(update_wid.crossing(values, 5))

    def test_identical_duplicates_are_harmless_and_conflicts_fail(self):
        row = 'US;shweal992j;p99.9p100;2024;0.2;1\n'
        self.assertEqual(len(update_wid.read_series(io.StringIO(HEADER + row + row), 'US')), 1)
        conflicting = row.replace(';0.2;', ';0.3;')
        with self.assertRaisesRegex(ValueError, 'Conflicting WID values'):
            update_wid.read_series(io.StringIO(HEADER + row + conflicting), 'US')

    def test_bad_nesting_fails(self):
        csv = io.StringIO(HEADER + '\n'.join([
            'US;shweal992j;p99.9p100;2024;0.6;1',
            'US;shweal992j;p99p100;2024;0.2;1',
        ]))
        with self.assertRaisesRegex(ValueError, 'Invalid nested shares'):
            update_wid.read_series(csv, 'US')

    def test_archive_preserves_prior_revisions_and_noop_is_byte_stable(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory)
            archive_file = target / 'snapshots.json'
            first = {'WO': [{'year': 2024, 'top1': 0.37}]}
            second = {'WO': [{'year': 2024, 'top1': 0.38}]}
            update_wid.save_snapshot(first, target)
            initial = archive_file.read_bytes()
            first_id = json.loads(initial)['latestRevision']
            update_wid.save_snapshot(first, target)
            self.assertEqual(archive_file.read_bytes(), initial)
            update_wid.save_snapshot(second, target)
            archive = json.loads(archive_file.read_bytes())
            self.assertNotEqual(archive['latestRevision'], first_id)
            self.assertEqual(archive['snapshots'][first_id]['territories'], first)


if __name__ == '__main__':
    unittest.main()
