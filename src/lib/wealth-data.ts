import archive from '../../data/wealth/snapshots.json';
import type { WealthSnapshot } from './contracts';

const snapshots: Record<string, WealthSnapshot> = archive.snapshots;

export function getSnapshot(revision: string): WealthSnapshot | null {
  return Object.hasOwn(snapshots, revision) ? snapshots[revision] : null;
}

export function getLatestSnapshot(): WealthSnapshot {
  const snapshot = getSnapshot(archive.latestRevision);
  if (!snapshot) throw new Error('The latest wealth snapshot is missing.');
  return snapshot;
}
