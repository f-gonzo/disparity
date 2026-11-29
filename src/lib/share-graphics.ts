import type { Artwork } from './share-artwork';
import { smoothProgress } from './share-motion';

export type GraphicFrame = { x: number; y: number; width: number; height: number };
export type GraphicColors = { ink: string; muted: string; accent: string; track: string };
type GraphicContext = Pick<CanvasRenderingContext2D, 'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'fill' | 'stroke' |
  'strokeStyle' | 'lineWidth' | 'fillRect' | 'fillStyle' | 'save' | 'restore' | 'rect' | 'clip'>;

function discs(context: GraphicContext, points: number[][], radius: number, color: string) {
  context.beginPath();
  for (const [x, y] of points) {
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, Math.PI * 2);
  }
  context.fillStyle = color;
  context.fill();
}

export function drawPopulationGrid(context: GraphicContext, frame: GraphicFrame, fill: number, colors: GraphicColors, sweep: number) {
  const { x, y, width, height } = frame;
  const columns = 25;
  const rows = Math.max(4, Math.round(height / (width / columns)));
  const stepX = width / columns;
  const stepY = height / rows;
  const radius = Math.min(stepX, stepY) * .32;
  const amount = Math.min(1, Math.abs(fill)) * sweep * rows * columns;
  const blank = [];
  const lit = [];
  for (let index = 0; index < rows * columns; index++) {
    const col = Math.floor(index / rows);
    const dot = [x + ((fill < 0 ? columns - 1 - col : col) + .5) * stepX, y + (index % rows + .5) * stepY];
    if (index + 1 <= amount) lit.push(dot);
    else blank.push(dot);
  }
  discs(context, blank, radius, colors.track);
  discs(context, lit, radius, colors.accent);
  if (blank[0] && amount % 1 > 0) discs(context, [blank[0]], radius * Math.sqrt(amount % 1), colors.accent);
}

export function drawCrowds(context: GraphicContext, frame: GraphicFrame, counts: NonNullable<Artwork['counts']>,
  colors: GraphicColors, time: number) {
  const { x, y, width, height } = frame;
  const reveal = smoothProgress(time, 3.2, 5.0);
  const scan = smoothProgress(time, 3.35, 5.8);
  const fraction = counts.rich / Math.max(1, counts.rich + counts.poor);
  const side = Math.sqrt(fraction);
  const richWidth = width * side;
  const richHeight = height * side;
  const scale = Math.pow(Math.min(240, Math.max(1, .6 / Math.max(.00001, side))), 1 - reveal);
  const left = x + (width - richWidth * scale) * .5 * (1 - reveal);
  const top = y + (height - richHeight * scale) * .44 * (1 - reveal);
  const dx = (value: number) => left + value * scale;
  const dy = (value: number) => top + value * scale;

  context.save();
  context.beginPath();
  context.rect(x, y, width, height);
  context.clip();

  // Both groups use the same area per adult. The outline stays visible below a pixel.
  if (scan > 0) {
    const sampledWidth = width * scan;
    context.fillStyle = '#e4cbba18';
    if (sampledWidth > richWidth) context.fillRect(dx(richWidth), dy(0), (sampledWidth - richWidth) * scale, richHeight * scale);
    context.fillRect(dx(0), dy(richHeight), sampledWidth * scale, (height - richHeight) * scale);

    const step = Math.max(5, width / 78);
    const columns = Math.ceil(width / step);
    const rows = Math.ceil(height / step);
    const people = [];
    for (let row = 0; row < rows; row++) {
      const a = (row + .5) * height / rows;
      const cy = dy(a);
      if (cy > y + height || cy < y) continue;
      for (let col = 0; col < columns; col++) {
        const b = (col + .5) * width / columns;
        if ((b < richWidth && a < richHeight) || b > sampledWidth) continue;
        const cx = dx(b);
        if (cx >= x && cx <= x + width) people.push([cx, cy]);
      }
    }
    discs(context, people, Math.min(step * .26 * scale, height * .1), colors.ink);
  }

  const patchWidth = richWidth * scale;
  const patchHeight = richHeight * scale;
  context.fillStyle = reveal < .88 ? '#57382e' : colors.accent;
  context.fillRect(left, top, patchWidth, patchHeight);
  if (reveal < .8 || counts.rich === 1) {
    const points = [];
    const across = counts.rich === 1 ? 1 : Math.max(1, Math.ceil(patchWidth / 18));
    const down = counts.rich === 1 ? 1 : Math.max(1, Math.ceil(patchHeight / 18));
    for (let row = 0; row < down; row++) {
      for (let column = 0; column < across; column++) {
        points.push([left + (column + .5) * patchWidth / across, top + (row + .5) * patchHeight / down]);
      }
    }
    const radius = counts.rich === 1 ? Math.max(1.8, 16 * (1 - reveal)) : Math.min(5, patchWidth * .2, patchHeight * .2);
    discs(context, points, radius, colors.accent);
  }
  if (reveal > .9) {
    context.strokeStyle = colors.accent;
    context.lineWidth = 1.8;
    const markerX = Math.max(left + 3, dx(richWidth));
    context.beginPath();
    context.moveTo(markerX, top);
    context.lineTo(markerX, dy(richHeight));
    context.lineTo(markerX + Math.min(width * .14, Math.max(0, x + width - markerX)), dy(richHeight));
    context.stroke();
  }
  context.restore();
}
