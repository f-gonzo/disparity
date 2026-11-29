import type { Artwork } from './share-artwork';

export const ARTWORK_FORMATS = {
  story: { width: 1080, height: 1920 },
  poster: { width: 1080, height: 1350 },
  wide: { width: 1200, height: 630 },
} as const;
export type ArtworkFormat = keyof typeof ARTWORK_FORMATS;

export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
export const VIDEO_FPS = 24;
export const VIDEO_SECONDS = 6;
export const VIDEO_BITRATE = 2_500_000;
export const VIDEO_MAX_BYTES = 3_500_000;
export const DISPLAY_FONT = 'Barlow Condensed';
export const STORY_FONT = 'Manrope Variable';

type StoryContext = Pick<CanvasRenderingContext2D,
  'beginPath' | 'rect' | 'clip' | 'fillRect' | 'fillStyle' | 'fillText' | 'font' | 'measureText' |
  'restore' | 'save' | 'setTransform' | 'textAlign' | 'textBaseline' | 'drawImage'>;
export type ArtworkPicture = { image: CanvasImageSource; width: number; height: number };

const layouts = {
  story: { pad: 72, mast: 227, title: 398, subject: 532, number: 883, size: 380, caption: 952, detail: 1024, fieldY: 1090, fieldH: 365, footer: 1604 },
  poster: { pad: 64, mast: 96, title: 221, subject: 342, number: 629, size: 319, caption: 695, detail: 760, fieldY: 817, fieldH: 300, footer: 1188 },
  wide: { pad: 61, mast: 62, title: 170, subject: 235, number: 417, size: 213, caption: 461, detail: 507, fieldY: 165, fieldH: 315, footer: 549 },
} as const;

export function drawArtwork(context: StoryContext, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture?: ArtworkPicture, time = VIDEO_SECONDS) {
  const size = ARTWORK_FORMATS[format];
  const layout = layouts[format];
  const wide = format === 'wide';
  const light = format === 'poster';
  const palette = light
    ? { paper: '#e7dfca', ink: '#201611', orange: '#b3301c', muted: '#5e4840', hairline: '#b9a994', cell: '#c4b6a3', picture: '#bca894' }
    : { paper: '#1c1612', ink: '#f2e9d6', orange: '#ff633f', muted: '#cbb6a4', hairline: '#665041', cell: '#4c382c', picture: '#302119' };
  const { pad, mast, title, subject, number, caption, detail, fieldY, fieldH, footer } = layout;
  const fieldX = wide ? 679 : pad;
  const fieldWidth = size.width - pad - fieldX;
  const textWidth = wide ? 574 : fieldWidth;
  const compact = wide ? 0.65 : 1;
  const reveal = ease((time - 0.16) / 1.45);
  const sweep = Math.min(1, Math.max(0, time / 2.2));
  const it = art.locale === 'it';

  context.save();
  context.setTransform(width / size.width, 0, 0, height / size.height, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  box(context, 0, 0, size.width, size.height, palette.paper);

  for (let index = 0; index < 13; index++) {
    box(context, pad + index * (wide ? 5 : 8), mast - (wide ? 13 : 20), index % 3 ? 2 : 4, wide ? 14 : 21, palette.orange);
  }
  const mastX = pad + (wide ? 78 : 132);
  write(context, 'DISPARITY.', mastX, mast, 53 * compact, palette.ink, size.width - mastX, true);
  context.textAlign = 'right';
  write(context, (art.basis || '').toUpperCase(), size.width - pad, mast, 25 * compact, palette.ink, wide ? 520 : 440);
  context.textAlign = 'left';
  box(context, pad, mast + 21, size.width - pad * 2, 2, palette.hairline);

  write(context, art.title.toUpperCase(), pad, title, wide ? 70 : 121, palette.ink, textWidth - (art.estimated ? 26 : 0), true);
  if (art.estimated) {
    const markX = pad + context.measureText(art.title.toUpperCase()).width + 7;
    write(context, '†', markX, title - (wide ? 31 : 60), wide ? 22 : 31, palette.orange, 34);
  }
  write(context, art.subject.toUpperCase(), pad, subject, wide ? 24 : 39, palette.muted, textWidth, true);

  context.save();
  context.beginPath();
  const numberTop = number - layout.size * .84;
  context.rect(pad, number - (number - numberTop) * reveal + 10, textWidth + 4, (number - numberTop) * reveal + 20);
  context.clip();
  write(context, art.number, pad, number + (1 - reveal) * 24, layout.size, palette.orange, textWidth, true);
  context.restore();

  write(context, art.caption, pad, caption, wide ? 24 : 44, palette.ink, textWidth);
  if (art.detail) write(context, art.detail, pad, detail, wide ? 19 : 30, palette.muted, textWidth);
  const portraitWidth = picture ? fieldWidth * (wide ? .43 : .36) : 0;
  const splitGap = picture ? (wide ? 16 : 25) : 0;
  const chartX = fieldX + portraitWidth + splitGap;
  const chartW = fieldWidth - portraitWidth - splitGap;

  if (picture) {
    box(context, fieldX, fieldY, portraitWidth, fieldH, palette.picture);
    const ratio = Math.min(portraitWidth / picture.width, fieldH / picture.height);
    const imageW = picture.width * ratio;
    const imageH = picture.height * ratio;
    context.drawImage(picture.image, fieldX + (portraitWidth - imageW) / 2, fieldY + (fieldH - imageH) / 2, imageW, imageH);
  }

  const frameH = art.comparison ? fieldH - (wide ? 47 : 57) : fieldH;
  const cellGap = wide ? 3 : 5;
  const columns = wide || portraitWidth ? 20 : 25;
  const rows = columns === 20 ? 10 : 8;
  const count = rows * columns;
  const cellW = (chartW - cellGap * (columns - 1)) / columns;
  const chartHeight = frameH - (wide ? 42 : 53);
  const cellH = (chartHeight - cellGap * (rows - 1)) / rows;
  const total = Math.min(1, Math.abs(art.fill)) * count * reveal;

  for (let index = 0; index < count; index++) {
    const column = Math.floor(index / rows);
    const row = rows - 1 - index % rows;
    const x = chartX + (art.fill < 0 ? columns - 1 - column : column) * (cellGap + cellW);
    const y = fieldY + row * (cellGap + cellH);
    const fraction = Math.max(0, Math.min(1, total - index));
    box(context, x, y, cellW, cellH, palette.cell);
    if (fraction > 0) box(context, x, y + cellH * (1 - fraction), cellW, cellH * fraction, palette.orange);
  }

  if (sweep > 0 && sweep < 1) {
    const scanX = chartX + (chartW - 2) * sweep;
    box(context, scanX, fieldY, 2, chartHeight, palette.ink);
    box(context, scanX - 2, fieldY, 6, 3, palette.ink);
    box(context, scanX - 2, fieldY + chartHeight, 6, 3, palette.ink);
  }
  const chartLabel = art.population ? (it ? 'PIÙ POVERI' : 'POOREST') : '0%';
  const chartEnd = art.population ? (it ? 'PIÙ RICCHI' : 'RICHEST') : (art.fill < 0 ? '−100%' : '100%');
  if (art.fill < 0) context.textAlign = 'right';
  write(context, chartLabel, art.fill < 0 ? chartX + chartW : chartX, fieldY + frameH - 6, 24 * compact, palette.ink, chartW / 2 - 4);
  context.textAlign = art.fill < 0 ? 'left' : 'right';
  write(context, chartEnd, art.fill < 0 ? chartX : chartX + chartW, fieldY + frameH - 6, 24 * compact, palette.muted, chartW / 2 - 4);
  context.textAlign = 'left';

  if (art.comparison) {
    box(context, chartX, fieldY + frameH + 4, chartW, 1, palette.hairline);
    write(context, art.comparison.title, chartX, fieldY + fieldH - 3, wide ? 20 : 33, palette.ink, chartW * .67);
    context.textAlign = 'right';
    write(context, art.comparison.number, chartX + chartW, fieldY + fieldH - 3, wide ? 25 : 41, palette.orange, chartW * .29, true);
    context.textAlign = 'left';
  }

  box(context, pad, footer, size.width - pad * 2, 2, palette.hairline);
  const footerY = footer + (wide ? 28 : 43);
  write(context, art.source, pad, footerY, 25 * compact, palette.ink, (size.width - pad * 2) * (wide ? .72 : .68));
  context.textAlign = 'right';
  write(context, art.domain, size.width - pad, footerY, 24 * compact, palette.orange, wide ? 265 : 300);
  context.textAlign = 'left';
  if (picture && art.portrait) {
    write(context, (it ? 'Foto ' : 'Photo ') + art.portrait.credit, pad, footerY + (wide ? 23 : 35),
      22 * compact, palette.muted, size.width - pad * 2);
  }
  context.restore();
}

function ease(progress: number) {
  return 1 - (1 - Math.min(1, Math.max(0, progress))) ** 3;
}

function box(context: StoryContext, x: number, y: number, width: number, height: number, color: string) {
  context.fillStyle = color;
  context.fillRect(x, y, width, height);
}

function write(context: StoryContext, value: string, x: number, y: number, size: number, color: string, maxWidth: number, display = false) {
  const font = display ? '"' + DISPLAY_FONT + '", "Arial Narrow", sans-serif' : '"' + STORY_FONT + '", Arial, sans-serif';
  context.font = (display ? 800 : 700) + ' ' + size + 'px ' + font;
  const width = context.measureText(value).width;
  if (width > maxWidth) context.font = (display ? 800 : 700) + ' ' + Math.floor(size * maxWidth / width) + 'px ' + font;
  context.fillStyle = color;
  context.fillText(value, x, y);
}
