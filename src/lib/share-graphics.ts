import type { Artwork } from './share-artwork';

export type GraphicFrame = { x: number; y: number; width: number; height: number };
export type GraphicColors = { ink: string; muted: string; accent: string; track: string };
type GraphicStyle = 'field' | 'scale' | 'frontpage';
type GraphicContext = Pick<CanvasRenderingContext2D,
  'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'fill' | 'stroke' | 'strokeStyle' | 'lineWidth' | 'fillRect' | 'fillStyle'>;
type Progress = { anchor: number; sweep: number };

export function drawShareGraphic(context: GraphicContext, frame: GraphicFrame, art: Artwork, style: GraphicStyle,
  colors: GraphicColors, progress: Progress) {
  const fraction = Math.max(0, Math.min(1, Math.abs(art.fill)));
  const amount = fraction * progress.sweep;
  if (style === 'field') {
    drawField(context, frame, art.fill < 0, amount, colors);
  } else if (style === 'scale' || !art.population) {
    drawTracks(context, frame, art, amount, colors, progress.anchor);
  } else {
    drawRing(context, frame, amount, colors, progress.anchor);
  }
}

function drawField(context: GraphicContext, frame: GraphicFrame, negative: boolean, amount: number, colors: GraphicColors) {
  const { x, y, width, height } = frame;
  const columns = 24;
  const rows = Math.max(4, Math.round(height / (width / columns)));
  const stepX = width / columns;
  const stepY = height / rows;
  const radius = Math.min(stepX, stepY) * .34;
  const total = amount * rows * columns;
  for (let index = 0; index < rows * columns; index++) {
    const order = Math.floor(index / rows);
    const column = negative ? columns - 1 - order : order;
    const centerX = x + (column + .5) * stepX;
    const centerY = y + (index % rows + .5) * stepY;
    circle(context, centerX, centerY, radius, colors.track);
    const fill = Math.min(1, total - index);
    if (fill > 0) circle(context, centerX, centerY, radius * Math.sqrt(fill), colors.accent);
  }
}

function drawTracks(context: GraphicContext, frame: GraphicFrame, art: Artwork, amount: number, colors: GraphicColors, anchor: number) {
  const { x, y, width, height } = frame;
  const thickness = height / 7;
  const row = art.benchmark ? y + height * .60 : y + height * .43;
  const barWidth = width * amount;
  rect(context, x, row, width, thickness, colors.track);
  rect(context, art.fill < 0 ? x + width - barWidth : x, row, barWidth, thickness, colors.accent);
  if (art.benchmark) {
    const firstRow = y + height * .23;
    const topWidth = width * art.benchmark.fraction;
    rect(context, x, firstRow, width, thickness, colors.track);
    if (topWidth >= 1) rect(context, x, firstRow, topWidth * anchor, thickness, colors.accent);
    if (anchor > 0) rect(context, x + topWidth * anchor, firstRow - thickness * .25, 2, thickness * (1 + anchor * .5), colors.ink);
  }
  for (let index = 0; index <= 10; index++) {
    const step = x + (width - 1) * index / 10;
    const tickHeight = index % 5 === 0 ? height * .064 : height * .034;
    rect(context, step, y + height - tickHeight, 1, tickHeight, colors.muted);
  }
}

function drawRing(context: GraphicContext, frame: GraphicFrame, amount: number, colors: GraphicColors, anchor: number) {
  const { x, y, width, height } = frame;
  const radius = Math.min(width * .42, height * .41);
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const start = -Math.PI / 2;
  const circleLength = Math.PI * 2;
  const stroke = radius * .31;
  const gap = circleLength / 100;
  context.lineWidth = stroke;
  context.strokeStyle = colors.track;
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, circleLength);
  context.stroke();
  if (amount > 0) {
    context.strokeStyle = colors.accent;
    context.beginPath();
    context.arc(centerX, centerY, radius, start, start + circleLength * amount);
    context.stroke();
  }
  context.strokeStyle = colors.muted;
  context.lineWidth = 1;
  for (let index = 0; index < 100; index += 5) {
    const angle = start + gap * index;
    const inner = radius + stroke * .66;
    const outer = inner + (index % 25 === 0 ? 8 : 4);
    context.beginPath();
    context.moveTo(centerX + Math.cos(angle) * inner, centerY + Math.sin(angle) * inner);
    context.lineTo(centerX + Math.cos(angle) * outer, centerY + Math.sin(angle) * outer);
    context.stroke();
  }
  if (anchor > 0) circle(context, centerX, centerY - radius, Math.min(5, radius * .043) * anchor, colors.ink);
}

function circle(context: GraphicContext, x: number, y: number, radius: number, color: string) {
  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
}

function rect(context: GraphicContext, x: number, y: number, width: number, height: number, color: string) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}
