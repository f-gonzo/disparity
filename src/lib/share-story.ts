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
export const SERIF_FONT = 'Instrument Serif';
export const ARTWORK_STYLES = ['field', 'scale', 'frontpage'] as const;
export type ArtworkStyle = (typeof ARTWORK_STYLES)[number];

export function readArtworkStyle(value: string | null): ArtworkStyle | undefined {
  return ARTWORK_STYLES.find(style => style === value);
}

type StoryContext = Pick<CanvasRenderingContext2D,
  'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'fill' | 'stroke' | 'strokeStyle' | 'lineWidth' | 'rect' | 'clip' | 'fillRect' | 'fillStyle' | 'fillText' | 'font' | 'measureText' |
  'restore' | 'save' | 'setTransform' | 'textAlign' | 'textBaseline' | 'drawImage'>;
export type ArtworkPicture = { image: CanvasImageSource; width: number; height: number };

const layouts = {
  story: { pad: 72, mast: 227, title: 398, subject: 532, number: 883, size: 380, caption: 952, detail: 1024, fieldY: 1090, fieldH: 365, footer: 1604 },
  poster: { pad: 64, mast: 96, title: 221, subject: 342, number: 629, size: 319, caption: 695, detail: 760, fieldY: 817, fieldH: 300, footer: 1188 },
  wide: { pad: 61, mast: 62, title: 170, subject: 235, number: 417, size: 213, caption: 461, detail: 507, fieldY: 165, fieldH: 315, footer: 549 },
} as const;

export function drawArtwork(context: StoryContext, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture?: ArtworkPicture, time = VIDEO_SECONDS, style: ArtworkStyle = 'field') {
  if (style === 'scale') {
    drawScale(context, width, height, art, format, time);
    return;
  }
  if (style === 'frontpage') {
    drawFrontPage(context, width, height, art, format, picture, time);
    return;
  }
  drawField(context, width, height, art, format, picture, time);
}

function drawField(context: StoryContext, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture: ArtworkPicture | undefined, time: number) {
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
  if (art.detail) write(context, art.detail, pad, detail, wide ? 22 : 35, palette.ink, textWidth);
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
    write(context, [art.comparison.title, art.comparison.people].filter(Boolean).join(' · '), chartX, fieldY + fieldH - 3, wide ? 20 : 33, palette.ink, chartW * .68);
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

function write(context: StoryContext, value: string, x: number, y: number, size: number, color: string, maxWidth: number, face: boolean | 'serif' = false) {
  const font = face === 'serif' ? '"' + SERIF_FONT + '", Georgia, serif'
    : face ? '"' + DISPLAY_FONT + '", "Arial Narrow", sans-serif' : '"' + STORY_FONT + '", Arial, sans-serif';
  const weight = face === 'serif' ? 400 : face ? 800 : 700;
  context.font = weight + ' ' + size + 'px ' + font;
  const width = context.measureText(value).width;
  if (width > maxWidth) context.font = weight + ' ' + Math.floor(size * maxWidth / width) + 'px ' + font;
  context.fillStyle = color;
  context.fillText(value, x, y);
}

function drawScale(context: StoryContext, width: number, height: number, art: Artwork, format: ArtworkFormat, time: number) {
  const { width: w, height: h } = ARTWORK_FORMATS[format];
  const wide = format === 'wide';
  const { pad, mast } = layouts[format];
  const footer = layouts[format].footer + (wide ? 0 : 15);
  const ink = '#172823';
  const pale = '#e0e7d4';
  const washed = '#b3c2ac';
  const forest = '#263e32';
  const warm = '#d76038';
  const chartX = wide ? 589 : pad;
  const chartW = w - pad - chartX;
  const chartY = wide ? 177 : format === 'story' ? 1030 : 770;
  const chartH = wide ? 320 : format === 'story' ? 444 : 327;
  const textW = wide ? chartX - pad - 40 : chartW;
  const isIT = art.locale === 'it';
  const fraction = Math.min(1, Math.abs(art.fill));
  const reveal = ease((time - .24) / 1.8);
  const head = wide ? 169 : format === 'story' ? 420 : 264;
  const statement = head + (wide ? 64 : 112);
  const main = wide ? 406 : format === 'story' ? 855 : 635;

  context.save();
  context.setTransform(width / w, 0, 0, height / h, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  box(context, 0, 0, w, h, pale);
  context.fillStyle = '#cbd6c1';
  context.beginPath();
  context.moveTo(w, 0);
  context.lineTo(w * .47, 0);
  context.lineTo(w, h * .94);
  context.fill();
  write(context, 'DISPARITY /', pad, mast, wide ? 37 : 55, ink, chartW, true);
  context.textAlign = 'right';
  write(context, art.basis.toUpperCase(), w - pad, mast, wide ? 18 : 27, ink, chartW * .62);
  context.textAlign = 'left';
  box(context, pad, mast + 20, w - pad * 2, 1.5, forest);

  write(context, art.title.toUpperCase() + (art.estimated ? ' †' : ''), pad, head, wide ? 65 : 128, ink, textW, true);
  write(context, art.subject, pad, statement, wide ? 24 : 41, forest, textW);
  write(context, art.number, pad, main, wide ? 221 : 449, ink, textW, true);
  write(context, art.caption, pad, main + (wide ? 44 : 62), wide ? 23 : 42, forest, textW);
  if (art.detail) write(context, art.detail, pad, main + (wide ? 81 : 119), wide ? 24 : 40, ink, textW);

  const tight = format !== 'story';
  const laneH = tight ? 52 : 75;
  const rowGap = tight ? 89 : 130;
  const chartPad = wide ? 22 : 33;
  const inside = chartW - chartPad * 2;
  const x = chartX + chartPad;
  const upper = chartY + (tight ? 74 : 106);
  const lower = upper + rowGap + laneH;
  const axis = lower + laneH + 27;
  const benchmark = art.benchmark;
  box(context, chartX, chartY, chartW, chartH, forest);
  write(context, art.population ? (isIT ? 'QUOTA DELLA POPOLAZIONE ADULTA' : 'SHARE OF ADULT POPULATION') : art.caption.toUpperCase(),
    x, chartY + (tight ? 33 : 52), wide ? 16 : 25, pale, inside);
  if (benchmark) {
    write(context, benchmark.label, x, upper - 12, wide ? 19 : 30, pale, inside);
    box(context, x, upper, inside, laneH, '#345144');
    const benchmarkWidth = inside * benchmark.fraction;
    if (benchmarkWidth >= 1) box(context, x, upper, benchmarkWidth * reveal, laneH, warm);
    // A marker identifies a group smaller than a pixel at this scale.
    box(context, x + benchmarkWidth * reveal, upper - 4, wide ? 1.5 : 2, laneH + 8, '#f68f6a');
    context.textAlign = 'right';
    write(context, benchmark.relation ?? '=', x + inside, upper + rowGap + 2, wide ? 33 : 50, pale, inside, true);
    context.textAlign = 'left';
  }
  const mainLane = benchmark ? lower : upper + rowGap * .72;
  write(context, art.population ? (isIT ? 'Gli adulti più poveri, insieme' : 'The poorest adults, combined') : art.title,
    x, mainLane - 12, wide ? 19 : 31, pale, inside * .87);
  box(context, x, mainLane, inside, laneH, '#345144');
  if (fraction > 0) box(context, x, mainLane, inside * fraction * reveal, laneH, '#cddd93');
  for (let tick = 0; tick <= 10; tick++) {
    const at = x + (inside - 1) * tick / 10;
    box(context, at, axis - 12, 1, 10, washed);
  }
  write(context, '0%', x, axis + 14, wide ? 14 : 20, pale, inside / 2);
  context.textAlign = 'right';
  write(context, art.fill < 0 ? '−100%' : '100%', x + inside, axis + 14, wide ? 14 : 20, pale, inside / 2);
  context.textAlign = 'left';
  if (art.comparison) {
    const row = chartY + chartH + (wide ? 24 : 39);
    write(context, [art.comparison.title, art.comparison.people].filter(Boolean).join(' · '), chartX, row, wide ? 17 : 24, ink, chartW * .74);
    context.textAlign = 'right';
    write(context, art.comparison.number, chartX + chartW, row, wide ? 25 : 33, ink, chartW * .24, true);
    context.textAlign = 'left';
  }
  artworkFooter(context, art, w, pad, footer, wide, ink, forest);
  context.restore();
}

function drawFrontPage(context: StoryContext, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture: ArtworkPicture | undefined, time: number) {
  const { width: w, height: h } = ARTWORK_FORMATS[format];
  const wide = format === 'wide';
  const compact = format === 'poster';
  const pad = wide ? 52 : 69;
  const mast = wide ? 72 : compact ? 124 : 251;
  const ruleY = mast + (wide ? 20 : 32);
  const leadH = wide ? 72 : 115;
  const ink = '#261817';
  const paper = '#f5eadc';
  const red = '#a03631';
  const detailY = wide ? 498 : compact ? 760 : 950;
  const cutY = wide ? 146 : compact ? 829 : 1010;
  const cutH = wide ? 330 : compact ? 282 : 411;
  const cutX = wide ? 686 : pad;
  const cutW = w - pad - cutX;
  const textW = wide ? cutX - pad - 33 : cutW;
  const fraction = Math.min(1, Math.abs(art.fill));
  const fill = fraction * ease((time - .38) / 1.75);
  const numberY = detailY - (wide ? 90 : 154);
  const numberSize = wide ? 246 : compact ? 365 : 447;
  const glue = art.locale === 'it' ? 'Rapporto sulla ricchezza' : 'The wealth report';

  context.save();
  context.setTransform(width / w, 0, 0, height / h, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  box(context, 0, 0, w, h, paper);
  const stripe = wide ? 12 : 21;
  box(context, 0, 0, stripe, h, red);
  write(context, 'Disparity.', pad, mast, wide ? 65 : 105, ink, cutW, 'serif');
  context.textAlign = 'right';
  write(context, glue.toUpperCase(), w - pad, mast - (wide ? 18 : 25), wide ? 16 : 27, red, (w - pad * 2) / 2);
  write(context, art.basis, w - pad, mast + (wide ? 1 : 8), wide ? 17 : 26, ink, (w - pad * 2) / 2);
  context.textAlign = 'left';
  box(context, pad, ruleY, w - pad * 2, wide ? 3 : 5, ink);
  box(context, pad, ruleY + (wide ? 7 : 12), w - pad * 2, 1, ink);

  write(context, art.title + (art.estimated ? ' †' : ''), pad, ruleY + leadH, wide ? 64 : 105, ink, textW, 'serif');
  write(context, art.subject, pad, ruleY + leadH + (wide ? 46 : 70), wide ? 24 : 40, ink, textW);
  write(context, art.number, pad, numberY, numberSize, red, textW, 'serif');
  write(context, art.caption, pad, numberY + (wide ? 43 : 72), wide ? 25 : 45, ink, textW, 'serif');
  if (art.detail) write(context, art.detail, pad, detailY, wide ? 24 : 42, ink, textW, 'serif');

  const articleWidth = picture ? cutW * .56 : 0;
  const chartGap = picture ? (wide ? 17 : 28) : 0;
  const chartX = cutX + articleWidth + chartGap;
  const chartW = cutW - articleWidth - chartGap;
  if (picture) {
    box(context, cutX, cutY, articleWidth, cutH, ink);
    const ratio = Math.min(articleWidth / picture.width, cutH / picture.height);
    const imageW = ratio * picture.width;
    const imageH = ratio * picture.height;
    context.drawImage(picture.image, cutX + (articleWidth - imageW) / 2, cutY + (cutH - imageH) / 2, imageW, imageH);
  }
  const geometryH = cutH - (art.comparison ? 73 : 44);
  const radius = Math.min(chartW * .45, (geometryH - 12) * .45);
  const centerX = chartX + chartW / 2;
  const centerY = cutY + geometryH / 2;
  const from = -Math.PI / 2;
  box(context, chartX, cutY, chartW, 2, ink);
  context.beginPath();
  context.arc(centerX, centerY, radius, 0, 2 * Math.PI);
  context.fillStyle = '#e0cfc0';
  context.fill();
  if (fill > 0) {
    const to = from + (art.fill < 0 ? -1 : 1) * fill * 2 * Math.PI;
    context.beginPath();
    context.moveTo(centerX, centerY);
    context.arc(centerX, centerY, radius, from, to, art.fill < 0);
    context.lineTo(centerX, centerY);
    context.fillStyle = red;
    context.fill();
  }
  for (let index = 0; index < 20; index++) {
    const angle = from + index / 20 * 2 * Math.PI;
    const length = index % 5 === 0 ? 8 : 4;
    const x = Math.cos(angle);
    const y = Math.sin(angle);
    context.beginPath();
    context.moveTo(centerX + x * (radius + 3), centerY + y * (radius + 3));
    context.lineTo(centerX + x * (radius + 3 + length), centerY + y * (radius + 3 + length));
    context.strokeStyle = ink;
    context.lineWidth = 1;
    context.stroke();
  }

  const isIT = art.locale === 'it';
  context.textAlign = 'center';
  write(context, art.population ? (isIT ? 'Quota degli adulti' : 'Share of adults') : art.caption,
    centerX, cutY + geometryH + 13, wide ? 23 : 35, ink, chartW, 'serif');
  context.textAlign = 'left';
  if (art.comparison) {
    box(context, chartX, cutY + cutH - 43, chartW, 1, ink);
    write(context, [art.comparison.title, art.comparison.people].filter(Boolean).join(' · '), chartX, cutY + cutH - 11,
      wide ? 19 : 28, ink, chartW * .70, 'serif');
    context.textAlign = 'right';
    write(context, art.comparison.number, cutX + cutW, cutY + cutH - 11, wide ? 24 : 34, red, chartW * .28, 'serif');
    context.textAlign = 'left';
  }

  artworkFooter(context, art, w, pad, layouts[format].footer, wide, ink, red, picture);
  context.restore();
}

function artworkFooter(context: StoryContext, art: Artwork, width: number, pad: number, y: number, wide: boolean,
  ink: string, accent: string, picture?: ArtworkPicture) {
  const inner = width - pad * 2;
  box(context, pad, y, inner, 2, ink);
  const line = y + (wide ? 25 : 40);
  write(context, art.source, pad, line, wide ? 15 : 24, ink, inner * .68);
  context.textAlign = 'right';
  write(context, art.domain, width - pad, line, wide ? 15 : 23, accent, inner * .30);
  context.textAlign = 'left';
  if (picture && art.portrait) {
    write(context, (art.locale === 'it' ? 'Foto ' : 'Photo ') + art.portrait.credit, pad, line + (wide ? 24 : 32),
      wide ? 14 : 21, ink, inner);
  }
}
