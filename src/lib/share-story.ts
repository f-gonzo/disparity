import { formatAdultCount } from './contracts';
import { PALETTE } from './geography';
import { wordmark } from './brand';
import { drawShareMap } from './share-map';
import type { Artwork, ArtworkSeries } from './share-artwork';
import { drawCrowds, drawPopulationGrid, type GraphicColors, type GraphicFrame } from './share-graphics';
import { shareMotion, shareTypography, smoothProgress } from './share-motion';

export const ARTWORK_FORMATS = {
  story: { width: 1080, height: 1920 },
  poster: { width: 1080, height: 1350 },
  wide: { width: 1200, height: 630 },
} as const;
export type ArtworkFormat = keyof typeof ARTWORK_FORMATS;
export const ARTWORK_STYLES = ['field', 'map', 'crowd'] as const;
export type ArtworkStyle = (typeof ARTWORK_STYLES)[number];

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
export const VIDEO_FPS = 24;
export const VIDEO_SECONDS = 15;
export const VIDEO_BITRATE = 1_550_000;
export const VIDEO_MAX_BYTES = 3_500_000;
export const DISPLAY_FONT = 'Barlow Condensed';
export const STORY_FONT = 'Manrope Variable';

export function readArtworkStyle(value: string | null): ArtworkStyle | undefined {
  if (value === 'scale') return 'crowd';
  if (value === 'frontpage') return 'field';
  return ARTWORK_STYLES.find(style => style === value);
}

type Context = Parameters<typeof drawPopulationGrid>[0] & Pick<CanvasRenderingContext2D,
  'fillText' | 'font' | 'measureText' | 'restore' | 'save' | 'setTransform' | 'textAlign' | 'textBaseline' |
  'drawImage' | 'closePath' | 'rect' | 'clip' | 'globalAlpha' | 'translate'>;
export type ArtworkPicture = { image: CanvasImageSource; width: number; height: number };
type Typography = 'display' | 'body';
type Composition = ArtworkFormat | 'motion';
type Palette = GraphicColors & { paper: string; rule: string; wash: string };

const palette: Palette = {
  paper: '#17191c', ink: '#f1e3d6', accent: '#ff6946', muted: '#d0b7a9',
  track: '#514044', rule: '#8b6257', wash: '#252025',
};

const layout = {
  story: { x: 92, mast: 250, titleTop: 300, leadTop: 502, result: 867, resultSize: 328, chartTop: 1082, chartHeight: 344, footer: 1547 },
  poster: { x: 72, mast: 103, titleTop: 151, leadTop: 322, result: 626, resultSize: 267, chartTop: 813, chartHeight: 261, footer: 1183 },
  wide: { x: 59, mast: 70, titleTop: 114, leadTop: 204, result: 394, resultSize: 176, chartTop: 171, chartHeight: 269, footer: 539 },
  // Critical content stays within the shared vertical overlay safe area of the exported frame.
  motion: { x: 95, mast: 316, titleTop: 347, leadTop: 465, result: 687, resultSize: 183, chartTop: 820, chartHeight: 345, footer: 1246 },
} as const;

export function drawArtwork(context: Context, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture?: ArtworkPicture, time = VIDEO_SECONDS, style: ArtworkStyle = 'field', motion = false) {
  const frame = ARTWORK_FORMATS[format];
  const composition: Composition = motion ? 'motion' : format;
  const settings = layout[composition];
  const progress = shareMotion(time);
  const sequence = shareTypography(time);
  const wide = composition === 'wide';
  const tight = wide || motion;
  const inner = frame.width - settings.x * 2;
  const claimWidth = wide ? 594 : inner;
  const template = style === 'map' && art.map ? 'map' : style === 'crowd' && art.counts ? 'crowd' : 'field';
  const hasPortrait = Boolean(picture);
  const portraitSize = wide ? 67 : motion ? 87 : 120;
  const titleWidth = claimWidth - (hasPortrait ? portraitSize + 20 : 0);
  const mainSize = settings.resultSize;
  const resultReveal = motion && template !== 'field' ? smoothProgress(time, 6.7, 7.8) : progress.result;
  const detailReveal = motion && template !== 'field' ? smoothProgress(time, 7.45, 8.65) : sequence.counts;

  context.save();
  context.setTransform(width / frame.width, 0, 0, height / frame.height, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';

  rect(context, 0, 0, frame.width, frame.height, palette.paper);
  rect(context, 0, frame.height * .68, frame.width, frame.height * .32, palette.wash);
  rect(context, 0, settings.mast - 24, tight ? 5 : 8, frame.height * .45, palette.accent);
  drawWordmark(context, settings.x, settings.mast, tight ? 44 : 62, palette, motion ? sequence : undefined);
  context.textAlign = 'right';
  write(context, art.basis, frame.width - settings.x, settings.mast - (tight ? 5 : 4), tight ? 20 : 27, palette.ink, inner * .63);
  context.textAlign = 'left';
  line(context, settings.x, settings.mast + (tight ? 12 : 17), inner, palette.rule);

  const titleSize = wide ? 69 : motion ? 69 : composition === 'story' ? 106 : 87;
  const title = art.title.toLocaleUpperCase(art.locale);
  const titleLastLine = entering(context, motion ? sequence.title : 1, () =>
    paragraph(context, title, settings.x, settings.titleTop, titleSize, palette.ink, titleWidth, wide ? 1 : 2, 'display', art.estimated));
  if (picture) {
    const portraitX = settings.x + claimWidth - portraitSize;
    const portraitY = settings.titleTop + (wide ? 8 : 2);
    entering(context, motion ? sequence.subject : 1, () => portrait(context, picture, portraitX, portraitY, portraitSize, palette));
  }
  const lead = Math.max(settings.leadTop, titleLastLine + (tight ? 13 : 19));
  const leadEnd = entering(context, motion ? sequence.subject : 1, () =>
    paragraph(context, art.subject, settings.x, lead, wide ? 25 : motion ? 32 : 40, palette.ink, claimWidth, 2, 'body'));

  // The value is constant through the reveal. A wipe brings the final type to full contrast.
  context.save();
  if (motion) context.globalAlpha = .2 * resultReveal;
  const numberMetrics = write(context, art.number, settings.x, settings.result, mainSize, palette.accent, claimWidth, 'display');
  const descent = Math.max(0, numberMetrics.actualBoundingBoxDescent);
  context.restore();
  if (motion) {
    context.save();
    context.beginPath();
    context.rect(settings.x, settings.result - mainSize, claimWidth * resultReveal, mainSize + descent + 3);
    context.clip();
    write(context, art.number, settings.x, settings.result, mainSize, palette.accent, claimWidth, 'display');
    context.restore();
  }

  const captionSize = tight ? 25 : 39;
  const captionGap = wide ? 46 : motion ? 44 : 64;
  const captionBaseline = art.number ? settings.result + Math.max(captionGap, descent + captionSize * .82 + (tight ? 8 : 12))
    : leadEnd + (tight ? 52 : 73);
  const detailBaseline = art.number ? Math.max(settings.result + (wide ? 88 : motion ? 92 : 124), captionBaseline + (tight ? 33 : 49))
    : captionBaseline + (art.caption ? (tight ? 36 : 49) : 0);
  entering(context, motion ? detailReveal : 1, () => {
    write(context, art.caption, settings.x, captionBaseline, captionSize, palette.ink, claimWidth);
    if (art.detail) write(context, art.detail, settings.x, detailBaseline, tight ? 24 : 36, palette.ink, claimWidth);
  });

  const chartTop = !art.number && !wide ? Math.max(detailBaseline + 65, settings.chartTop - 130) : settings.chartTop;
  const graphic = wide
    ? { x: 724, y: settings.chartTop, width: frame.width - settings.x - 724, height: settings.chartHeight }
    : { x: settings.x, y: chartTop, width: inner, height: settings.chartHeight + settings.chartTop - chartTop };
  const slide = motion && template !== 'field' ? 1 - smoothProgress(time, 5.4, 7.4) : 0;
  const feature = { ...graphic, y: graphic.y - 270 * slide, height: graphic.height + 270 * slide };
  if (template === 'map') writeMap(context, feature, art, time, tight);
  else if (template === 'crowd') writeCrowds(context, feature, art, time, tight);
  else if (art.series) drawTopic(context, graphic, art.series, palette, progress.sweep, tight);
  else writeGrid(context, graphic, art, progress.sweep, tight);
  writeFooter(context, frame.width, settings.x, settings.footer, palette, art, hasPortrait, motion ? sequence.action : 1, motion, tight);
  context.restore();
}

function writeGrid(context: Context, graphic: GraphicFrame, art: Artwork, sweep: number, tight: boolean) {
  const { x, y, width, height } = graphic;
  const size = tight ? 18 : 24;
  const axis = y + height + (tight ? 20 : 31);
  const it = art.locale === 'it';
  line(context, x, y - 8, width, palette.rule);
  drawPopulationGrid(context, graphic, art.fill, palette, sweep);
  const start = art.population ? (it ? 'PIÙ POVERI' : 'POOREST') : art.fill < 0 ? '−100%' : '0%';
  const end = art.population ? (it ? 'PIÙ RICCHI' : 'RICHEST') : art.fill < 0 ? '0%' : '100%';
  write(context, start, x, axis, size, palette.muted, width / 2);
  context.textAlign = 'right';
  write(context, end, x + width, axis, size, palette.muted, width / 2);
  context.textAlign = 'left';
  writeComparison(context, graphic, art, axis, tight);
}

function writeMap(context: Context, graphic: GraphicFrame, art: Artwork, time: number, tight: boolean) {
  const { x, y, width, height } = graphic;
  if (!art.map) return;
  const { label, stops } = art.map;
  const size = tight ? 16 : 21;
  const axis = y + height + (tight ? 20 : 28);
  line(context, x, y - 8, width, palette.rule);
  drawShareMap(context, graphic, art, time);
  const step = width * .54 / PALETTE.length;
  PALETTE.forEach((color, index) => {
    const left = x + step * index;
    const amount = index === 0 ? '<' + stops[0] : (index === PALETTE.length - 1 ? '≥' : '') + stops[index - 1];
    rect(context, left, axis - size - 8, step - 4, 3, color);
    write(context, amount + '%', left, axis, size, palette.muted, step - 4);
  });
  context.textAlign = 'right';
  write(context, label, x + width, axis, size, palette.ink, width * .42);
  context.textAlign = 'left';
  writeComparison(context, graphic, art, axis, tight);
}

function writeCrowds(context: Context, graphic: GraphicFrame, art: Artwork, time: number, tight: boolean) {
  if (!art.counts) return;
  const { x, y, width, height } = graphic;
  const { rich, poor } = art.counts;
  const it = art.locale === 'it';
  const showRich = smoothProgress(time, 1.25, 2.05);
  const showPoor = smoothProgress(time, 4.15, 5.5);
  const size = tight ? 16 : 23;
  const countSize = tight ? 34 : 50;
  const top = y + size;
  const axis = y + height + (tight ? 20 : 28);
  const labelsHeight = size + countSize * .88 + 6;
  const value = (n: number) => (n === 1 ? '' : '≈ ') + formatAdultCount(n, art.locale);
  line(context, x, y - 8, width, palette.rule);
  entering(context, showRich, () => {
    write(context, art.benchmark?.label ?? (it ? 'Adulti più ricchi' : 'Richest adults'), x, top, size, palette.accent, width * .48);
    write(context, value(rich), x, top + countSize * .9, countSize, palette.accent, width * .48, 'display');
  });
  entering(context, showPoor, () => {
    context.textAlign = 'right';
    write(context, it ? 'Adulti più poveri' : 'Poorest adults', x + width, top, size, palette.ink, width * .48);
    write(context, value(poor), x + width, top + countSize * .9, countSize, palette.ink, width * .48, 'display');
    context.textAlign = 'left';
  });
  drawCrowds(context, { x, y: y + labelsHeight, width, height: height - labelsHeight }, art.counts, palette, time);
  if (rich > 0 && poor > 0) {
    const multiple = new Intl.NumberFormat(art.locale, { maximumSignificantDigits: 3 }).format(poor / rich);
    entering(context, showPoor, () => write(context, it ? '≈ ' + multiple + ' volte il numero di persone' : '≈ ' + multiple + '× as many people', x, axis, size, palette.muted, width));
  }
  writeComparison(context, graphic, art, axis, tight);
}

function writeComparison(context: Context, graphic: GraphicFrame, art: Artwork, axis: number, tight: boolean) {
  if (!art.comparison) return;
  const { x, width } = graphic;
  const size = tight ? 17 : 23;
  line(context, x, axis + 8, width, palette.rule);
  const other = [art.comparison.title, art.comparison.people].filter(Boolean).join(' · ');
  write(context, other, x, axis + (tight ? 31 : 42), size, palette.ink, width * .70);
  context.textAlign = 'right';
  write(context, art.comparison.number, x + width, axis + (tight ? 31 : 42), size + 4, palette.accent, width * .24, 'display');
  context.textAlign = 'left';
}

function writeFooter(context: Context, width: number, x: number, y: number, palette: Palette, art: Artwork,
  hasPortrait: boolean, proof: number, motion: boolean, tight: boolean) {
  const inner = width - x * 2;
  const font = tight ? 17 : 25;
  line(context, x, y, inner, palette.rule);
  const [source, estimate] = art.source.split(' · † ');
  context.save();
  context.globalAlpha = motion ? .58 + .42 * proof : 1;
  write(context, source, x, y + (tight ? 24 : 38), font, palette.ink, inner * .61);
  context.textAlign = 'right';
  const action = art.locale === 'it' ? 'Condividi Disparity ↗' : 'Share Disparity ↗';
  entering(context, motion ? proof : 1, () => {
    write(context, action, width - x, y + (tight ? 24 : 38), font + 1, palette.accent, inner * .37);
    write(context, art.domain, width - x, y + (tight ? 46 : 73), font - 1, palette.ink, inner * .37);
  });
  context.textAlign = 'left';
  if (estimate) write(context, '† ' + estimate, x, y + (tight ? 45 : 72), font - 1, palette.muted, inner);
  if (art.portrait && hasPortrait) {
    write(context, (art.locale === 'it' ? 'Foto ' : 'Photo ') + art.portrait.credit, x,
      y + (estimate ? (tight ? 65 : 105) : (tight ? 45 : 72)), font - 1, palette.muted, inner);
  }
  context.restore();
}

function drawWordmark(context: Context, x: number, y: number, size: number, palette: Palette, sequence?: ReturnType<typeof shareTypography>) {
  setFont(context, size, 'display');
  const width = context.measureText(wordmark).width;
  context.save();
  if (sequence) {
    context.beginPath();
    context.rect(x, y - size, (width + 2) * sequence.logo, size * 1.19);
    context.clip();
  }
  write(context, wordmark, x, y, size, palette.ink, width + 2, 'display');
  context.restore();
  if (!sequence || sequence.dot > 0) {
    context.save();
    context.globalAlpha = sequence?.dot ?? 1;
    write(context, '.', x + width, y, size * (.78 + .22 * (sequence?.dot ?? 1)), palette.accent, size * .30, 'display');
    context.restore();
  }
}

function entering<T>(context: Context, progress: number, draw: () => T): T {
  context.save();
  context.globalAlpha *= progress;
  context.translate(0, (1 - progress) * 12);
  const value = draw();
  context.restore();
  return value;
}

function drawTopic(context: Context, frame: GraphicFrame, series: ArtworkSeries, palette: Palette, progress: number, tight: boolean) {
  const { x, y, width, height } = frame;
  const labelSize = tight ? 20 : 29;
  line(context, x, y - 12, width, palette.rule);
  if (series.kind === 'notes') {
    series.lines.forEach((text, index) => {
      const step = Math.max(0, Math.min(1, progress * 1.7 - index * .22));
      entering(context, step, () => paragraph(context, text, x, y + 20 + index * height / series.lines.length, labelSize + 4, palette.ink, width, 3, 'body'));
    });
    return;
  }
  if (series.kind === 'timeline') {
    const points = series.points;
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return;
    const min = Math.min(0, ...points.map(point => point.value));
    const max = Math.max(1, ...points.map(point => point.value));
    const yFor = (value: number) => y + (max - value) / (max - min) * (height - 27);
    line(context, x, yFor(0), width, palette.rule);
    context.save();
    context.beginPath();
    context.rect(x - 4, y - 4, width * progress + 8, height);
    context.clip();
    context.beginPath();
    points.forEach((point, index) => {
      const px = x + (point.year - first.year) / Math.max(1, last.year - first.year) * width;
      if (index === 0) context.moveTo(px, yFor(point.value));
      else context.lineTo(px, yFor(point.value));
    });
    context.lineWidth = 5;
    context.strokeStyle = palette.accent;
    context.stroke();
    context.restore();
    write(context, String(first.year), x, y + height, labelSize - 3, palette.muted, width / 2);
    if (first.year !== last.year) {
      context.textAlign = 'right';
      write(context, String(last.year), x + width, y + height, labelSize - 3, palette.muted, width / 2);
      context.textAlign = 'left';
    }
    return;
  }
  const rows = series.rows;
  const step = height / Math.max(rows.length, 1);
  const minimum = Math.min(0, ...rows.map(row => row.value));
  const maximum = Math.max(1, ...rows.map(row => row.value));
  const axis = -minimum / (maximum - minimum) * width;
  rows.forEach((row, index) => {
    const top = y + index * step;
    const bar = row.value / (maximum - minimum) * width * Math.max(0, Math.min(1, progress * 1.5 - index * .13));
    const trackY = top + (row.note ? labelSize * 2.04 : labelSize * 1.27);
    write(context, row.label, x, top + labelSize, labelSize, palette.ink, width * .74);
    context.textAlign = 'right';
    write(context, row.amount, x + width, top + labelSize, labelSize + 3, palette.accent, width * .24, 'display');
    context.textAlign = 'left';
    if (row.note) write(context, row.note, x, top + labelSize * 1.75, labelSize - 5, palette.muted, width);
    rect(context, x, trackY, width, 4, palette.track);
    rect(context, x + axis + Math.min(0, bar), trackY, Math.abs(bar), 5, palette.accent);
  });
}

function portrait(context: Context, picture: ArtworkPicture, x: number, y: number, size: number, palette: Palette) {
  rect(context, x, y, size, size, palette.track);
  const factor = size / Math.max(picture.width, picture.height);
  const scaledWidth = factor * picture.width;
  const scaledHeight = factor * picture.height;
  context.drawImage(picture.image, x + (size - scaledWidth) / 2, y + (size - scaledHeight) / 2, scaledWidth, scaledHeight);
}

function setFont(context: Context, size: number, family: Typography) {
  const parts = {
    display: ['800', '"' + DISPLAY_FONT + '", "Arial Narrow", sans-serif'],
    body: ['700', '"' + STORY_FONT + '", Arial, sans-serif'],
  } as const;
  const [weight, stack] = parts[family];
  context.font = weight + ' ' + size + 'px ' + stack;
}

function paragraph(context: Context, value: string, x: number, top: number, size: number, color: string, maxWidth: number,
  maxLines: number, family: Typography, estimated = false) {
  const lineWidth = maxWidth - (estimated ? 26 : 0);
  let lines: string[] = [];
  let fontSize = size;
  while (fontSize > Math.floor(size * .56)) {
    setFont(context, fontSize, family);
    lines = wrap(context, value, lineWidth);
    if (lines.length <= maxLines && lines.every(line => context.measureText(line).width <= lineWidth)) break;
    fontSize -= 2;
  }
  if (lines.length > maxLines) lines = [value];
  let baseline = top + fontSize * .83;
  for (const [index, line] of lines.entries()) {
    const metrics = write(context, line, x, baseline, fontSize, color, lineWidth, family);
    if (estimated && index === lines.length - 1) {
      write(context, '†', x + metrics.width + 6, baseline - fontSize * .43, Math.min(27, fontSize * .37), color, 20);
    }
    baseline += fontSize * .95;
  }
  return baseline - fontSize * .95;
}

function wrap(context: Context, value: string, maxWidth: number) {
  const words = value.split(/\s+/);
  const lines = [words[0] ?? ''];
  for (const word of words.slice(1)) {
    const last = lines.length - 1;
    const candidate = lines[last] + ' ' + word;
    if (context.measureText(candidate).width <= maxWidth) lines[last] = candidate;
    else lines.push(word);
  }
  return lines;
}

function write(context: Context, value: string, x: number, y: number, size: number, color: string, maxWidth: number, family: Typography = 'body') {
  setFont(context, size, family);
  const width = context.measureText(value).width;
  if (width > maxWidth) setFont(context, Math.floor(size * maxWidth / width), family);
  context.fillStyle = color;
  context.fillText(value, x, y);
  return context.measureText(value);
}

function line(context: Context, x: number, y: number, width: number, color: string) {
  rect(context, x, y, width, 1.5, color);
}

function rect(context: Context, x: number, y: number, width: number, height: number, color: string) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}
