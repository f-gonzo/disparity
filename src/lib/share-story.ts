import type { Artwork } from './share-artwork';
import { drawShareGraphic, type GraphicColors, type GraphicFrame } from './share-graphics';
import { shareMotion } from './share-motion';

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
  'drawImage' | 'rect' | 'clip' | 'globalAlpha'>;
export type ArtworkPicture = { image: CanvasImageSource; width: number; height: number };
type Typography = 'display' | 'serif' | 'body';
type Composition = ArtworkFormat | 'motion';
type Palette = GraphicColors & { paper: string; rule: string; wash: string };

const palettes: Record<ArtworkStyle, Palette> = {
  frontpage: { paper: '#f1e6d7', ink: '#251916', accent: '#982f2b', muted: '#64544f', track: '#d8c5b7', rule: '#ac9589', wash: '#eadbca' },
  scale: { paper: '#e2e8d6', ink: '#132a23', accent: '#275940', muted: '#486050', track: '#bccab4', rule: '#8da18c', wash: '#d5dfc8' },
  field: { paper: '#211820', ink: '#f3e3d3', accent: '#ff8367', muted: '#cfb9ae', track: '#563b4a', rule: '#795d69', wash: '#2b1d28' },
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

  background(context, frame, palette, style, motion ? progress.sweep : undefined);
  const mast = style === 'frontpage' ? 'Disparity.' : 'DISPARITY.';
  write(context, mast, settings.x, settings.mast, tight ? 44 : 62, palette.ink, inner * .34, face);
  context.textAlign = 'right';
  write(context, art.basis, frame.width - settings.x, settings.mast - (tight ? 5 : 4), tight ? 20 : 27, palette.ink, inner * .63);
  context.textAlign = 'left';
  line(context, settings.x, settings.mast + (tight ? 12 : 17), inner, palette.rule);
  if (style === 'frontpage') line(context, settings.x, settings.mast + (tight ? 17 : 23), inner, palette.rule);

  const titleSize = wide ? 69 : motion ? 69 : composition === 'story' ? 106 : 87;
  const title = style === 'frontpage' ? art.title : art.title.toLocaleUpperCase(art.locale);
  const titleLastLine = paragraph(context, title, settings.x, settings.titleTop, titleSize, palette.ink, titleWidth, wide ? 1 : 2, face, art.estimated);
  if (picture) {
    const portraitX = settings.x + claimWidth - portraitSize;
    const portraitY = settings.titleTop + (wide ? 8 : 2);
    portrait(context, picture, portraitX, portraitY, portraitSize, palette);
  }
  const lead = Math.max(settings.leadTop, titleLastLine + (tight ? 13 : 19));
  paragraph(context, art.subject, settings.x, lead, wide ? 25 : motion ? 32 : 40, palette.ink, claimWidth, 2, 'body');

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
  const captionBaseline = settings.result + Math.max(captionGap, descent + captionSize * .82 + (tight ? 8 : 12));
  const detailBaseline = Math.max(settings.result + (wide ? 88 : motion ? 92 : 124), captionBaseline + (tight ? 33 : 49));
  write(context, art.caption, settings.x, captionBaseline, captionSize, palette.ink, claimWidth, style === 'frontpage' ? 'serif' : 'body');
  if (art.detail) write(context, art.detail, settings.x, detailBaseline, tight ? 25 : 39, palette.ink, claimWidth);

  const graphic = wide
    ? { x: 724, y: settings.chartTop, width: frame.width - settings.x - 724, height: settings.chartHeight }
    : { x: settings.x, y: settings.chartTop, width: inner, height: settings.chartHeight };
  writeGraphic(context, graphic, palette, art, style, progress, tight);
  writeFooter(context, frame.width, settings.x, settings.footer, palette, art, hasPortrait, progress.proof, motion, tight);
  context.restore();
}

function background(context: Context, frame: { width: number; height: number }, palette: Palette,
  style: ArtworkStyle, sweep?: number) {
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
  if (sweep !== undefined) {
    context.save();
    context.globalAlpha = .32;
    context.strokeStyle = palette.rule;
    context.lineWidth = 1.6;
    for (let index = 0; index < 7; index++) {
      const radius = frame.width * (.18 + index * .066 + sweep * .025);
      context.beginPath();
      context.arc(frame.width * .94, frame.height * 1.14, radius, Math.PI, Math.PI * 1.75);
      context.stroke();
    }
    context.restore();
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
  write(context, art.domain, width - x, y + (tight ? 24 : 38), font, palette.accent, inner * .37);
  context.textAlign = 'left';
  if (estimate) write(context, '† ' + estimate, x, y + (tight ? 45 : 72), font - 1, palette.muted, inner);
  if (art.portrait && hasPortrait) {
    write(context, (art.locale === 'it' ? 'Foto ' : 'Photo ') + art.portrait.credit, x,
      y + (estimate ? (tight ? 65 : 105) : (tight ? 45 : 72)), font - 1, palette.muted, inner);
  }
  context.restore();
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
