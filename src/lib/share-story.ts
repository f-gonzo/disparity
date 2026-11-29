import { wordmark } from './brand';
import { drawShareMap } from './share-map';
import type { Artwork, ArtworkSeries } from './share-artwork';
import { drawShareGraphic, type GraphicColors, type GraphicFrame } from './share-graphics';
import { shareMotion, shareTypography } from './share-motion';

export const ARTWORK_FORMATS = {
  story: { width: 1080, height: 1920 },
  poster: { width: 1080, height: 1350 },
  wide: { width: 1200, height: 630 },
} as const;
export type ArtworkFormat = keyof typeof ARTWORK_FORMATS;
export const ARTWORK_STYLES = ['field', 'scale', 'frontpage'] as const;
export type ArtworkStyle = (typeof ARTWORK_STYLES)[number];

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
export const VIDEO_FPS = 24;
export const VIDEO_SECONDS = 6;
export const VIDEO_BITRATE = 2_500_000;
export const VIDEO_MAX_BYTES = 3_500_000;
export const DISPLAY_FONT = 'Barlow Condensed';
export const STORY_FONT = 'Manrope Variable';
export const SERIF_FONT = 'Instrument Serif';

export function readArtworkStyle(value: string | null): ArtworkStyle | undefined {
  return ARTWORK_STYLES.find(style => style === value);
}

type Context = Parameters<typeof drawShareGraphic>[0] & Pick<CanvasRenderingContext2D,
  'fillText' | 'font' | 'measureText' | 'restore' | 'save' | 'setTransform' | 'textAlign' | 'textBaseline' |
  'drawImage' | 'rect' | 'clip' | 'globalAlpha' | 'translate'>;
export type ArtworkPicture = { image: CanvasImageSource; width: number; height: number };
type Typography = 'display' | 'serif' | 'body';
type Composition = ArtworkFormat | 'motion';
type Palette = GraphicColors & { paper: string; rule: string; wash: string };

const palettes: Record<ArtworkStyle, Palette> = {
  frontpage: { paper: '#eee3d6', ink: '#211918', accent: '#aa402d', muted: '#64514a', track: '#d7c3b8', rule: '#ab9085', wash: '#e8d7c7' },
  scale: { paper: '#1c1c20', ink: '#f3e3d6', accent: '#ffa17e', muted: '#cfb8ac', track: '#4d3c3b', rule: '#775a55', wash: '#2b2227' },
  field: { paper: '#23191d', ink: '#f5e6da', accent: '#ff7251', muted: '#d5b8ad', track: '#58403f', rule: '#966d62', wash: '#322124' },
};

const layout = {
  story: { x: 92, mast: 250, titleTop: 300, leadTop: 502, result: 867, resultSize: 328, chartTop: 1082, chartHeight: 344, footer: 1547 },
  poster: { x: 72, mast: 103, titleTop: 151, leadTop: 322, result: 626, resultSize: 267, chartTop: 813, chartHeight: 261, footer: 1183 },
  wide: { x: 59, mast: 70, titleTop: 114, leadTop: 204, result: 394, resultSize: 176, chartTop: 171, chartHeight: 269, footer: 539 },
  // Critical content stays within the shared vertical overlay safe area of the exported frame.
  motion: { x: 95, mast: 316, titleTop: 347, leadTop: 465, result: 711, resultSize: 203, chartTop: 842, chartHeight: 207, footer: 1137 },
} as const;

export function drawArtwork(context: Context, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture?: ArtworkPicture, time = VIDEO_SECONDS, style: ArtworkStyle = 'field', motion = false) {
  const frame = ARTWORK_FORMATS[format];
  const composition: Composition = motion ? 'motion' : format;
  const settings = layout[composition];
  const palette = palettes[style];
  const progress = shareMotion(time);
  const sequence = shareTypography(time);
  const wide = composition === 'wide';
  const tight = wide || motion;
  const inner = frame.width - settings.x * 2;
  const claimWidth = wide ? 594 : inner;
  const face: Typography = style === 'frontpage' ? 'serif' : 'display';
  const hasPortrait = Boolean(picture);
  const portraitSize = wide ? 67 : motion ? 87 : 120;
  const titleWidth = claimWidth - (hasPortrait ? portraitSize + 20 : 0);
  const mainSize = style === 'frontpage' ? settings.resultSize + (wide ? 15 : 28) : settings.resultSize;

  context.save();
  context.setTransform(width / frame.width, 0, 0, height / frame.height, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';

  background(context, frame, palette, style);
  if (motion) {
    context.save();
    context.globalAlpha = .78;
    drawShareMap(context, { x: -30, y: 1254, width: frame.width + 60, height: 660 }, art.territory, sequence.map, progress.sweep, palette.rule, palette.accent);
    context.restore();
    context.save();
    context.globalAlpha = .15 * (1 - progress.result);
    drawShareMap(context, { x: 450, y: 300, width: 690, height: 468 }, art.territory, sequence.map, progress.anchor, palette.rule, palette.accent);
    context.restore();
  }
  drawWordmark(context, settings.x, settings.mast, tight ? 44 : 62, palette, motion ? sequence : undefined);
  context.textAlign = 'right';
  write(context, art.basis, frame.width - settings.x, settings.mast - (tight ? 5 : 4), tight ? 20 : 27, palette.ink, inner * .63);
  context.textAlign = 'left';
  line(context, settings.x, settings.mast + (tight ? 12 : 17), inner, palette.rule);
  if (style === 'frontpage') line(context, settings.x, settings.mast + (tight ? 17 : 23), inner, palette.rule);

  const titleSize = wide ? 69 : motion ? 69 : composition === 'story' ? 106 : 87;
  const title = style === 'frontpage' ? art.title : art.title.toLocaleUpperCase(art.locale);
  const titleLastLine = entering(context, motion ? sequence.title : 1, () =>
    paragraph(context, title, settings.x, settings.titleTop, titleSize, palette.ink, titleWidth, wide ? 1 : 2, face, art.estimated));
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
  if (motion) context.globalAlpha = .50;
  const numberMetrics = write(context, art.number, settings.x, settings.result, mainSize, palette.accent, claimWidth, face);
  const descent = Math.max(0, numberMetrics.actualBoundingBoxDescent);
  context.restore();
  if (motion) {
    context.save();
    context.beginPath();
    context.rect(settings.x, settings.result - mainSize, claimWidth * progress.result, mainSize + descent + 3);
    context.clip();
    write(context, art.number, settings.x, settings.result, mainSize, palette.accent, claimWidth, face);
    context.restore();
  }

  const captionSize = tight ? 25 : 39;
  const captionGap = wide ? 46 : motion ? 44 : 64;
  const captionBaseline = art.number ? settings.result + Math.max(captionGap, descent + captionSize * .82 + (tight ? 8 : 12))
    : leadEnd + (tight ? 52 : 73);
  const detailBaseline = art.number ? Math.max(settings.result + (wide ? 88 : motion ? 92 : 124), captionBaseline + (tight ? 33 : 49))
    : captionBaseline + (art.caption ? (tight ? 36 : 49) : 0);
  entering(context, motion ? sequence.counts : 1, () => {
    write(context, art.caption, settings.x, captionBaseline, captionSize, palette.ink, claimWidth, style === 'frontpage' ? 'serif' : 'body');
    if (art.detail) write(context, art.detail, settings.x, detailBaseline, tight ? 24 : 36, palette.ink, claimWidth);
  });

  const chartTop = !art.number && !wide ? Math.max(detailBaseline + 65, settings.chartTop - 130) : settings.chartTop;
  const graphic = wide
    ? { x: 724, y: settings.chartTop, width: frame.width - settings.x - 724, height: settings.chartHeight }
    : { x: settings.x, y: chartTop, width: inner, height: settings.chartHeight + settings.chartTop - chartTop };
  if (art.series) drawTopic(context, graphic, art.series, style, palette, progress.sweep, tight);
  else writeGraphic(context, graphic, palette, art, style, progress, tight);
  writeFooter(context, frame.width, settings.x, settings.footer, palette, art, hasPortrait, motion ? sequence.action : 1, motion, tight);
  context.restore();
}

function background(context: Context, frame: { width: number; height: number }, palette: Palette,
  style: ArtworkStyle) {
  rect(context, 0, 0, frame.width, frame.height, palette.paper);
  if (style === 'frontpage') {
    rect(context, 0, 0, 13, frame.height, palette.accent);
    rect(context, 18, 0, 2, frame.height, palette.rule);
  } else if (style === 'scale') {
    context.fillStyle = palette.wash;
    context.beginPath();
    context.moveTo(frame.width * .84, 0);
    context.lineTo(frame.width, 0);
    context.lineTo(frame.width, frame.height);
    context.lineTo(frame.width * .67, frame.height);
    context.fill();
  } else {
    rect(context, 0, frame.height * .70, frame.width, frame.height * .30, palette.wash);
  }

}

function writeGraphic(context: Context, graphic: GraphicFrame, palette: Palette, art: Artwork, style: ArtworkStyle,
  progress: ReturnType<typeof shareMotion>, tight: boolean) {
  const { x, y, width, height } = graphic;
  const it = art.locale === 'it';
  const labelSize = tight ? 18 : 24;
  line(context, x, y - (tight ? 8 : 10), width, palette.rule);
  drawShareGraphic(context, graphic, art, style, palette, progress);

  if (style === 'scale' && art.benchmark) {
    write(context, art.benchmark.label, x, y + height * .23 - 8, labelSize, palette.ink, width * .7);
    context.textAlign = 'right';
    write(context, art.benchmark.relation ?? '=', x + width, y + height * .47, labelSize + 6, palette.accent, width * .20);
    context.textAlign = 'left';
    write(context, it ? 'Adulti più poveri' : 'Poorest adults', x, y + height * .60 - 8, labelSize, palette.ink, width * .9);
  }

  const axis = y + height + (tight ? 22 : 31);
  if (style === 'frontpage' && art.population) {
    context.textAlign = 'center';
    write(context, it ? 'Quota degli adulti' : 'Share of adults', x + width / 2, axis, labelSize, palette.muted, width);
  } else {
    const ordered = art.population && style === 'field';
    const zero = ordered ? (it ? 'PIÙ POVERI' : 'POOREST') : art.fill < 0 ? '−100%' : '0%';
    const end = ordered ? (it ? 'PIÙ RICCHI' : 'RICHEST') : art.fill < 0 ? '0%' : '100%';
    write(context, zero, x, axis, labelSize - 2, palette.muted, width / 2);
    context.textAlign = 'right';
    write(context, end, x + width, axis, labelSize - 2, palette.muted, width / 2);
  }
  context.textAlign = 'left';
  if (art.comparison) {
    line(context, x, axis + 8, width, palette.rule);
    const other = [art.comparison.title, art.comparison.people].filter(Boolean).join(' · ');
    write(context, other, x, axis + (tight ? 32 : 45), labelSize - 1, palette.ink, width * .70);
    context.textAlign = 'right';
    write(context, art.comparison.number, x + width, axis + (tight ? 32 : 45), labelSize + 3, palette.accent, width * .24, 'display');
    context.textAlign = 'left';
  }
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
  context.globalAlpha *= .18 + .82 * progress;
  context.translate(0, (1 - progress) * 12);
  const value = draw();
  context.restore();
  return value;
}

function drawTopic(context: Context, frame: GraphicFrame, series: ArtworkSeries, style: ArtworkStyle, palette: Palette, progress: number, tight: boolean) {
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
    context.lineWidth = style === 'frontpage' ? 3.5 : 5;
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
    write(context, row.label, x, top + labelSize, labelSize, palette.ink, width * .74, style === 'frontpage' ? 'serif' : 'body');
    context.textAlign = 'right';
    write(context, row.amount, x + width, top + labelSize, labelSize + 3, palette.accent, width * .24, 'display');
    context.textAlign = 'left';
    if (row.note) write(context, row.note, x, top + labelSize * 1.75, labelSize - 5, palette.muted, width);
    rect(context, x, trackY, width, 5, palette.track);
    if (style === 'field') {
      const cells = 26;
      const count = Math.abs(bar) / width * cells;
      for (let cell = 0; cell < Math.ceil(count); cell++) {
        const segment = width / cells;
        const filled = segment * Math.min(1, count - cell);
        const start = row.value < 0 ? axis - segment * cell - filled : axis + segment * cell;
        rect(context, x + start, trackY, Math.max(0, filled - 2), 5, palette.accent);
      }
    } else {
      rect(context, x + axis + Math.min(0, bar), trackY, Math.abs(bar), style === 'frontpage' ? 4 : 7, palette.accent);
    }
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
    serif: ['400', '"' + SERIF_FONT + '", Georgia, serif'],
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
