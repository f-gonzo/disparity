import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-50m.json';
import { territoryAnchors, territoryCodesByNumericId, PALETTE, NO_DATA, mapThresholds } from '@/lib/geography';
import type { Metric, TerritoryCode, WealthSnapshot } from '@/lib/contracts';

type Point = [x: number, y: number];
type Polygon = Point[][];

export interface MapCountry {
  id: string;
  code?: TerritoryCode;
  polygons: Polygon[];
}

const topology = countries as unknown as Parameters<typeof feature>[0];
const countryGeometry = topology.objects.countries;
const mapFeatures = countryGeometry.type === 'GeometryCollection' ? feature(topology, countryGeometry).features : [];

export function project(longitude: number, latitude: number): Point {
  const radians = latitude * Math.PI / 180;
  return [longitude * (0.85 + 0.15 * Math.cos(radians)), (latitude - 12) * 1.18];
}

function unwrapRing(ring: number[][], reference = ring[0]?.[0] ?? 0): Point[] {
  let previous = reference;
  return ring.slice(0, -1).map(([longitude, latitude]) => {
    const unwrapped = longitude + Math.round((previous - longitude) / 360) * 360;
    previous = unwrapped;
    return [unwrapped, latitude];
  });
}

function clipLongitudes(ring: Point[], boundary: number, direction: -1 | 1): Point[] {
  if (ring.length === 0) return [];
  const result: Point[] = [];
  let previous = ring[ring.length - 1];
  let wasInside = (previous[0] - boundary) * direction >= 0;

  for (const point of ring) {
    const inside = (point[0] - boundary) * direction >= 0;
    if (inside !== wasInside) {
      const ratio = (boundary - previous[0]) / (point[0] - previous[0]);
      result.push([boundary, previous[1] + (point[1] - previous[1]) * ratio]);
    }
    if (inside) result.push(point);
    previous = point;
    wasInside = inside;
  }

  return result;
}

function projectPolygon([outline, ...holes]: number[][][]): Polygon[] {
  if (!outline || outline.length < 4) return [];
  const outer = unwrapRing(outline);
  const longitudes = outer.map(([longitude]) => longitude);
  const firstStrip = Math.floor((Math.min(...longitudes) + 180) / 360);
  const lastStrip = Math.floor((Math.max(...longitudes) + 180) / 360);

  if (firstStrip === 0 && lastStrip === 0) {
    return [[outline, ...holes].map(ring => ring.map(([longitude, latitude]) => project(longitude, latitude)))];
  }

  // A polygon can cross the date line. Clip its unwrapped rings into separate
  // pieces before projecting them so country edges cannot cross the whole map.
  const rings = [outer, ...holes.map(hole => unwrapRing(hole, outer[0][0]))];
  const pieces: Polygon[] = [];
  for (let strip = firstStrip; strip <= lastStrip; strip += 1) {
    const offset = strip * 360;
    const clipped = rings.map(ring => clipLongitudes(clipLongitudes(ring, offset - 180, 1), offset + 180, -1));
    if (clipped[0].length < 3) continue;
    const projected = clipped.filter(ring => ring.length >= 3).map(ring => {
      const closed = [...ring, ring[0]];
      return closed.map(([longitude, latitude]) => project(longitude - offset, latitude));
    });
    pieces.push(projected);
  }
  return pieces;
}

export const mapCountries: MapCountry[] = mapFeatures.flatMap(({ id, geometry, properties }, index) => {
  if (id === '010' || properties?.name === 'Antarctica') return [];
  const code = territoryCodesByNumericId[String(id).padStart(3, '0')];
  const polygons = geometry.type === 'Polygon' ? [geometry.coordinates]
    : geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
  return [{
    // The atlas assigns the same country code to some separate features.
    id: `feature-${index}`,
    code,
    polygons: polygons.flatMap(projectPolygon),
  }];
});

// Small states omitted at this map scale retain a visible, selectable mark.
for (const code of ['CY', 'LU', 'MT']) {
  if (mapCountries.some(country => country.code === code)) continue;
  const [x, y] = project(...territoryAnchors[code]);
  const ring = Array.from({ length: 13 }, (_, step): Point => {
    const angle = step * Math.PI / 6;
    return [x + 0.8 * Math.cos(angle), y + 0.8 * Math.sin(angle)];
  });
  mapCountries.push({ id: code, code, polygons: [[ring]] });
}

let countryPaths: { code?: TerritoryCode; path: Path2D }[] | undefined;

export function mapCountryPaths() {
  return countryPaths ??= mapCountries.map(({ code, polygons }) => {
    const path = new Path2D();
    for (const polygon of polygons) {
      for (const ring of polygon) {
        if (ring.length === 0) continue;
        path.moveTo(...ring[0]);
        for (const point of ring.slice(1)) path.lineTo(...point);
        path.closePath();
      }
    }
    return { code, path };
  });
}

export function countryAtPoint(context: CanvasRenderingContext2D, x: number, y: number) {
  for (const { code, path } of mapCountryPaths()) {
    if (code && context.isPointInPath(path, x, y, 'evenodd')) return code;
  }
  return null;
}

export const graticule: Point[][] = [
  ...[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map(lon => (
    Array.from({ length: 31 }, (_, step) => project(lon, -65 + step * 5))
  )),
  ...[-60, -30, 0, 30, 60].map(lat => (
    Array.from({ length: 37 }, (_, step) => project(-180 + step * 10, lat))
  )),
];

export { PALETTE, NO_DATA, GRID, OUTLINE, HIGHLIGHT, mapThresholds as thresholds } from '@/lib/geography';

export function colorsForYear(snapshot: WealthSnapshot, year: number, metric: Metric, equivalence: boolean) {
  const stops = mapThresholds(metric, equivalence);
  return Object.fromEntries(Object.entries(snapshot.territories).map(([code, rows]) => {
    const row = rows.find(row => row.year === year);
    const value = equivalence ? row?.equivalent?.[metric] : (row?.[metric] ?? NaN) * 100;
    if (typeof value !== 'number' || !Number.isFinite(value)) return [code, NO_DATA];
    const index = stops.findIndex(stop => value < stop);
    return [code, index === -1 ? PALETTE.at(-1)! : PALETTE[index]];
  }));
}

export interface View {
  x: number;
  y: number;
  scale: number;
}

const focusScale: Record<string, number> = { CA: 1.38, US: 1.9, AU: 1.65, NO: 2.25 };
export const housingMapOverview = 'North Atlantic';
const housingMapCenter: Point = [-43, 45];

export function focusMagnification(focus: string) {
  if (focus === housingMapOverview) return 0.8;
  return territoryAnchors[focus] ? (focusScale[focus] ?? 3) : 1;
}

export function mapView(width: number, height: number, focus: TerritoryCode, zoom: number): View {
  const target = focus === housingMapOverview ? housingMapCenter : territoryAnchors[focus];
  const [x, y] = target ? project(...target) : project(width > 650 ? -37 : -43, 43);
  const baseScale = Math.max(0.01, Math.min((width - 12) / 179, (height - 12) / 103));
  const zoomFactor = focusMagnification(focus);
  return { x, y, scale: baseScale * zoom * zoomFactor };
}

export function smoothView(current: View, target: View, delta: number): View {
  const weight = 1 - Math.exp(-8 * delta);
  return {
    x: current.x + (target.x - current.x) * weight,
    y: current.y + (target.y - current.y) * weight,
    scale: current.scale + (target.scale - current.scale) * weight,
  };
}

export function atView(current: View, target: View) {
  return Math.abs(target.x - current.x) < 0.025 && Math.abs(target.y - current.y) < 0.025
    && Math.abs(target.scale - current.scale) < 0.001;
}

export type MapCamera = { zoom: number; x: number; y: number; direct: boolean };
export const initialCamera: MapCamera = { zoom: 1, x: 0, y: 0, direct: false };
export const minimumZoom = .22;
export const maximumZoom = 36;

const tourStops = [
  { country: 'US', zoom: 1.9 },
  { country: 'CA', zoom: 1.4 },
  { country: 'GB', zoom: 2.4 },
  { country: 'CZ', zoom: 2.9 },
  { country: 'AU', zoom: 1.7 },
  { country: 'NZ', zoom: 2.5 },
] as const;

const tourTravelSeconds = 4;
const tourHoldSeconds = 8;

export function worldTourFrame(seconds: number, width: number, height: number): { camera: MapCamera; country: string | null } {
  const stopDuration = tourTravelSeconds + tourHoldSeconds;
  const step = Math.floor(seconds / stopDuration);
  const from = step > 0 ? tourStops[(step - 1) % tourStops.length] : undefined;
  const to = tourStops[step % tourStops.length];
  const progress = Math.min(1, (seconds % stopDuration) / tourTravelSeconds);
  const mix = progress * progress * (3 - 2 * progress);
  const base = mapView(width, height, 'WO', 1);
  const [fromX, fromY] = from ? project(...territoryAnchors[from.country]) : [base.x, base.y];
  const [toX, toY] = project(...territoryAnchors[to.country]);
  const fromZoom = from?.zoom ?? 1;
  return {
    camera: {
      x: fromX + (toX - fromX) * mix - base.x,
      y: fromY + (toY - fromY) * mix - base.y,
      zoom: fromZoom + (to.zoom - fromZoom) * mix,
      direct: true,
    },
    country: progress === 1 ? to.country : null,
  };
}
export function cameraView(width: number, height: number, focus: string, camera: MapCamera): View {
  const base = mapView(width, height, focus, camera.zoom);
  return { x: base.x + camera.x, y: base.y + camera.y, scale: base.scale };
}

export interface MapRendererProps {
  colors: Record<string, string>;
  focus: TerritoryCode;
  selected: TerritoryCode;
  comparison: TerritoryCode | null;
  reduceMotion: boolean;
  camera: MapCamera;
  onPick: (code: TerritoryCode) => void;
  onHover: (code: TerritoryCode | null) => void;
}
