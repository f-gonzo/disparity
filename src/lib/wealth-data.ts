import archive from '../../data/wealth/snapshots.json';
import type { WealthSnapshot } from './contracts';

const snapshots: Record<string, WealthSnapshot> = archive.snapshots;

// Preserve pinned wealth figures. A previously published view can display the same-year
// WID adult population once that series is present in the atlas archive.
const firstPopulationSnapshot = Object.values(snapshots).find(snapshot => snapshot.territories.WO?.some(row => row.adults !== undefined));
const populationByTerritory = Object.fromEntries(Object.entries(firstPopulationSnapshot?.territories ?? {}).map(([code, rows]) =>
  [code, new Map(rows.map(row => [row.year, row.adults]))]));

export function getSnapshot(revision: string): WealthSnapshot | null {
  if (!Object.hasOwn(snapshots, revision)) return null;
  const snapshot = snapshots[revision];
  if (snapshot.territories.WO?.some(row => row.adults !== undefined)) return snapshot;
  const territories = Object.fromEntries(Object.entries(snapshot.territories).map(([code, rows]) =>
    [code, rows.map(row => ({ ...row, adults: populationByTerritory[code]?.get(row.year) }))]));
  return { ...snapshot, territories };
}

export function getLatestSnapshot(): WealthSnapshot {
  const snapshot = getSnapshot(archive.latestRevision);
  if (!snapshot) throw new Error('The latest wealth snapshot is missing.');
  return snapshot;
}
