import { feature } from 'topojson-client';
import microstates from '../../data/geography/share-microstates-50m.json';
import countries from 'world-atlas/countries-110m.json';
import { NO_DATA, PALETTE, territoryAnchors, territoryCodesByNumericId } from './geography';
import type { Artwork } from './share-artwork';
import type { GraphicFrame } from './share-graphics';
import { smoothProgress } from './share-motion';

type Context = Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'beginPath' | 'closePath' | 'rect' | 'clip' | 'moveTo' | 'lineTo' |
  'strokeStyle' | 'stroke' | 'lineWidth' | 'fill' | 'fillStyle' | 'arc'>;
type Ring = number[][];

const data = countries as unknown as Parameters<typeof feature>[0];
const shape = feature(data, data.objects.countries);
const world = (shape.type === 'FeatureCollection' ? shape.features : [shape]).flatMap(item => {
  if (item.properties?.name === 'Antarctica') return [];
  const polygons = item.geometry.type === 'MultiPolygon' ? item.geometry.coordinates :
    item.geometry.type === 'Polygon' ? [item.geometry.coordinates] : [];
  const code = territoryCodesByNumericId[String(item.id).padStart(3, '0')];
  return [{ code, rings: polygons.flat() }];
});

// Natural Earth 1:50m keeps the small territories legible in close-up.
for (const [code, rings] of Object.entries(microstates)) {
  const existing = world.find(item => item.code === code);
  if (existing) existing.rings = rings;
  else world.push({ code, rings });
}

function color(value: number | undefined, stops: number[]) {
  if (value == null) return NO_DATA;
  const index = stops.findIndex(stop => value < stop);
  return PALETTE[index === -1 ? PALETTE.length - 1 : index];
}

type FocusFrame = [longitude: number, latitude: number, width: number, height: number];

const focusFrames: Record<string, FocusFrame> = {
  AU: [134, -27, 53, 41], CA: [-99, 61, 107, 49], US: [-97, 38, 67, 35], NZ: [172, -42, 17, 16],
  GB: [-3, 55, 17, 15], PT: [-8, 39.5, 8, 8], FR: [2.4, 46.7, 16, 12], NO: [14, 66, 29, 17],
  CY: [33, 35, 5, 3], LU: [6.13, 49.7, 2.2, 1.8], MT: [14.35, 35.93, .61, .45],
};

function bounds(code: string | undefined, rings: Ring[]): FocusFrame {
  const [longitude, latitude] = territoryAnchors[code ?? 'WO'] ?? [0, 20];
  if (code && focusFrames[code]) return focusFrames[code];
  const points = rings.flat().filter(([lon, lat]) => Math.abs(lon - longitude) < 24 && Math.abs(lat - latitude) < 16);
  if (!points.length) return [longitude, latitude, 9, 7];
  const x = points.map(point => point[0]);
  const y = points.map(point => point[1]);
  const left = Math.min(...x), right = Math.max(...x), bottom = Math.min(...y), top = Math.max(...y);
  return [(left + right) / 2, (top + bottom) / 2, Math.max(3, (right - left) * 1.25), Math.max(2, (top - bottom) * 1.25)];
}

function geography(context: Context, frame: GraphicFrame, longitude: number, latitude: number, scale: number,
  select: (code?: string) => string, border: string, emphasis?: string) {
  const centerX = frame.x + frame.width / 2;
  const centerY = frame.y + frame.height / 2;
  const offset = Math.round(longitude / 360) * 360;
  const min = longitude - frame.width / (2 * scale);
  const max = longitude + frame.width / (2 * scale);
  for (const { code, rings } of world) {
    context.beginPath();
    for (const ring of rings) {
      if (ring.length === 0) continue;
      // Each copy preserves closed rings at the edges of the Pacific.
      for (const shift of [offset - 360, offset, offset + 360]) {
        const start = ring[0][0] + shift;
        if (start < min - 70 || start > max + 70) continue;
        context.moveTo(centerX + (start - longitude) * scale, centerY - (ring[0][1] - latitude) * scale * 1.10);
        for (let index = 1; index < ring.length; index++) {
          const [lon, lat] = ring[index];
          const x = lon + shift + Math.round((start - lon - shift) / 360) * 360;
          context.lineTo(centerX + (x - longitude) * scale, centerY - (lat - latitude) * scale * 1.10);
        }
        context.closePath();
      }
    }
    context.fillStyle = select(code);
    context.fill('evenodd');
    context.strokeStyle = code && code === emphasis ? '#eeceba' : border;
    context.lineWidth = code && code === emphasis ? 1.85 : .75;
    context.stroke();
  }
}

export function drawShareMap(context: Context, frame: GraphicFrame, art: Artwork, time: number) {
  if (!art.map) return;
  const { stops, values } = art.map;
  const selected = art.territory === 'WO' ? undefined : art.territory;
  const zoom = smoothProgress(time, .7, 5.7);
  const settled = smoothProgress(time, 5.5, 10);
  const scan = smoothProgress(time, 1.6, 8.4);
  const worldOnly = !selected && Object.keys(values).length === 1;
  const country = selected ? world.find(item => item.code === selected) : undefined;
  const [lng, lat, spanX, spanY] = bounds(selected, country?.rings ?? []);
  const mapCenter = selected ? lng - 22 * (1 - zoom) : -66 + 214 * zoom - 148 * settled;
  const mapLatitude = selected ? lat + 8 * (1 - zoom) : 25 - 32 * zoom + 30 * settled;
  const initial = Math.min(frame.width / 250, frame.height / 128);
  const final = selected ? Math.min(frame.width / spanX, frame.height / (spanY * 1.1)) : Math.min(frame.width / 365, frame.height / 165);
  const scale = selected ? initial * Math.pow(final / initial, zoom) : initial * (1 + zoom * .23) * (1 - settled) + final * settled;
  const mapHeight = frame.height;
  const ink = '#967467';

  context.save();
  context.beginPath();
  context.rect(frame.x, frame.y, frame.width, mapHeight);
  context.clip();
  context.strokeStyle = '#3c383b';
  context.lineWidth = .8;
  context.beginPath();
  for (let step = 1; step < 8; step++) {
    const x = frame.x + frame.width * step / 8;
    const y = frame.y + mapHeight * step / 8;
    context.moveTo(x, frame.y); context.lineTo(x, frame.y + mapHeight);
    context.moveTo(frame.x, y); context.lineTo(frame.x + frame.width, y);
  }
  context.stroke();
  if (scan < 1) geography(context, frame, mapCenter, mapLatitude, scale, () => NO_DATA, '#685751', selected);
  if (scan > 0) {
    context.beginPath();
    context.rect(frame.x, frame.y, frame.width, mapHeight * scan);
    context.clip();
    geography(context, frame, mapCenter, mapLatitude, scale, code => color(
      worldOnly ? values.WO : code && (!selected || code === selected) ? values[code] : undefined, stops,
    ), ink, selected);
    if (selected && !country) {
      context.fillStyle = color(values[selected], stops);
      context.beginPath();
      context.arc(frame.x + frame.width / 2 + (lng - mapCenter) * scale,
        frame.y + frame.height / 2 - (lat - mapLatitude) * scale * 1.10, Math.min(frame.width, frame.height) * .065, 0, Math.PI * 2);
      context.fill();
    }
    if (scan < 1) {
      const y = frame.y + mapHeight * scan;
      context.strokeStyle = '#ff9b7f';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(frame.x, y);
      context.lineTo(frame.x + frame.width, y);
      context.stroke();
    }
  }
  context.restore();
}
