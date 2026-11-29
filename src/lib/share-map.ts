import { feature } from 'topojson-client';
import land from 'world-atlas/land-110m.json';
import { territoryAnchors } from './geography';

type Context = Pick<CanvasRenderingContext2D, 'save' | 'restore' | 'beginPath' | 'rect' | 'clip' | 'moveTo' | 'lineTo' |
  'strokeStyle' | 'stroke' | 'lineWidth' | 'globalAlpha' | 'arc' | 'fill' | 'fillStyle'>;
type MapFrame = { x: number; y: number; width: number; height: number };

const data = land as unknown as Parameters<typeof feature>[0];
const geometry = data.objects.land;
const decoded = feature(data, geometry);
const coastlines = (decoded.type === 'FeatureCollection' ? decoded.features : [decoded])
  .flatMap(item => item.geometry.type === 'MultiPolygon' ? item.geometry.coordinates.flat() :
    item.geometry.type === 'Polygon' ? item.geometry.coordinates : []);

function longitudeOffset(longitude: number, center: number) {
  return longitude - center - 360 * Math.round((longitude - center) / 360);
}

export function drawShareMap(context: Context, frame: MapFrame, country: string | undefined,
  orbit: number, pulse: number, line: string, accent: string) {
  const [longitude, latitude] = territoryAnchors[country ?? 'WO'] ?? [-31, 40];
  const centerLongitude = longitude * orbit;
  const centerLatitude = latitude * orbit;
  const zoom = frame.width / 385 * (1 + orbit * .72);
  const centerX = frame.x + frame.width / 2;
  const centerY = frame.y + frame.height / 2;
  const px = (lon: number) => centerX + longitudeOffset(lon, centerLongitude) * zoom;
  const py = (lat: number) => centerY - (lat - centerLatitude) * zoom * 1.1;
  context.save();
  context.beginPath();
  context.rect(frame.x, frame.y, frame.width, frame.height);
  context.clip();
  context.globalAlpha *= .48;
  context.strokeStyle = line;
  context.lineWidth = 1.35;
  context.beginPath();
  for (const ring of coastlines) {
    let previous: number | undefined;
    for (const [lon, lat] of ring) {
      const x = px(lon);
      const y = py(lat);
      if (previous === undefined || Math.abs(x - previous) > zoom * 180) context.moveTo(x, y);
      else context.lineTo(x, y);
      previous = x;
    }
  }
  context.stroke();
  if (pulse > 0) {
    const x = px(longitude);
    const y = py(latitude);
    context.strokeStyle = accent;
    context.fillStyle = accent;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(x, y, 8, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x, y, 20 + pulse * 30, 0, Math.PI * 2);
    context.stroke();
  }
  context.restore();
}
