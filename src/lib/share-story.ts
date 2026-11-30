import { formattingLocale } from './locales';
import { translator, type Translate } from './translate';
import { formatAdultCount, formatShare } from './contracts';
import { PALETTE } from './geography';
import { wordmark } from './brand';
import { drawShareMap } from './share-map';
import type { Artwork, ArtworkSeries } from './share-artwork';
import { drawCrowds, drawPopulationGrid, type GraphicFrame } from './share-graphics';
import { shareMotion, smoothProgress } from './share-motion';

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
  'drawImage' | 'createLinearGradient' | 'closePath' | 'rect' | 'clip' | 'globalAlpha' | 'translate'>;
export type ArtworkPicture = { image: CanvasImageSource; width: number; height: number };
type Typography = 'display' | 'body';
type Composition = ArtworkFormat | 'motion';
type Template = ArtworkStyle | 'series';
type Copy = { lines: string[]; size: number; family: Typography; line: number; ascent: number; height: number };

const palette = {
  paper: '#17191c', ink: '#f1e3d6', accent: '#ff6946', muted: '#d0b7a9',
  track: '#514044', rule: '#71534d', wash: '#252025',
};

const layouts = {
  story:  { x: 78, right: 78, top: 142, bottom: 144, title: 112, number: 272, portrait: 152, body: 38, gap: 24 },
  poster: { x: 64, right: 64, top: 69, bottom: 57, title: 94, number: 214, portrait: 126, body: 34, gap: 19 },
  wide:   { x: 56, right: 56, top: 43, bottom: 38, title: 72, number: 139, portrait: 85, body: 26, gap: 13 },
  motion: { x: 82, right: 107, top: 157, bottom: 269, title: 105, number: 240, portrait: 142, body: 37, gap: 22 },
} as const;

export function drawArtwork(context: Context, width: number, height: number, art: Artwork,
  format: ArtworkFormat, picture?: ArtworkPicture, time = VIDEO_SECONDS, style: ArtworkStyle = 'field', motion = false) {
  const frame = ARTWORK_FORMATS[format];
  const composition: Composition = motion ? 'motion' : format;
  const settings = layouts[composition];
  const { x, right, top, bottom, body, gap } = settings;
  const wide = composition === 'wide';
  const inner = frame.width - x - right;
  const claimWidth = wide ? 540 : inner;
  const compact = wide || composition === 'poster';
  const template: Template = style === 'map' && art.map ? 'map' : style === 'crowd' && art.counts ? 'crowd' : art.series ? 'series' : 'field';
  const sequence = shareMotion(time);

  context.save();
  context.setTransform(width / frame.width, 0, 0, height / frame.height, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';

  drawPaper(context, frame.width, frame.height, x, right);
  const logoSize = wide ? 42 : compact ? 48 : 57;
  const mast = top + logoSize * .74;
  drawWordmark(context, x, mast, logoSize, motion ? sequence : undefined);
  context.textAlign = 'right';
  write(context, art.basis, frame.width - right, mast - 3, wide ? 17 : 22, palette.muted, inner * .62);
  context.textAlign = 'left';
  const mastRule = mast + (wide ? 13 : 18);
  line(context, x, mastRule, inner, palette.rule);

  const footer = prepareFooter(context, art, inner, wide ? 17 : 23, Boolean(picture));
  const footerY = frame.height - bottom - footer.height;
  const bodyY = mastRule + (wide ? 20 : 36);
  const claimAvailable = picture ? claimWidth - settings.portrait - (wide ? 15 : 22) : claimWidth;
  const title = fitCopy(context, art.title.toLocaleUpperCase(art.locale), settings.title, 'display', claimAvailable - (art.estimated ? 20 : 0), 2);
  const lead = fitCopy(context, art.subject, body, 'body', claimWidth, 2);
  const caption = fitCopy(context, art.caption, wide ? 25 : body, 'body', claimWidth, 2);
  const detail = fitCopy(context, art.detail, wide ? 19 : body - 7, 'body', claimWidth, 2);
  const detailHeight = (caption.height ? caption.height + (wide ? 7 : 11) : 0) + detail.height;
  const titleHeight = Math.max(title.height, picture ? settings.portrait : 0);
  const textHeight = titleHeight + gap + lead.height + 14 + detailHeight;
  const titleY = wide && !art.number ? bodyY + Math.max(0, (footerY - 20 - bodyY - textHeight) * .38) : bodyY;
  const leadY = titleY + titleHeight + gap;
  const leadEnd = leadY + lead.height;
  entering(context, motion ? sequence.title : 1, () => {
    printCopy(context, title, x, titleY, palette.ink);
    if (art.estimated) {
      setFont(context, title.size, 'display');
      const markerX = context.measureText(title.lines.at(-1) ?? '').width + 5;
      const markerY = titleY + (title.lines.length - 1) * title.line + title.ascent * .55;
      write(context, '†', x + markerX, markerY, Math.min(29, title.size * .35), palette.muted, 16);
    }
  });
  if (picture) entering(context, motion ? sequence.subject : 1, () => {
    portrait(context, picture, x + claimWidth - settings.portrait, titleY, settings.portrait);
  });
  entering(context, motion ? sequence.subject : 1, () => printCopy(context, lead, x, leadY, palette.ink));

  let metricSize: number = settings.number;
  let metricY = leadEnd + (wide ? 14 : gap + 6);
  let number = fitCopy(context, art.number, metricSize, 'display', claimWidth, 1);
  if (wide && art.number) {
    const available = footerY - metricY - detailHeight - 37;
    if (number.height > available) {
      metricSize = Math.max(74, Math.floor(metricSize * available / number.height));
      number = fitCopy(context, art.number, metricSize, 'display', claimWidth, 1);
    }
  }

  const isAnimatedClaim = motion && Boolean(art.number);
  const collapse = isAnimatedClaim ? sequence.collapse : 1;
  const figureReveal = isAnimatedClaim ? sequence.amount : 1;
  const captionReveal = isAnimatedClaim ? sequence.caption : motion ? sequence.subject : 1;
  if (number.height) {
    if (isAnimatedClaim) {
      context.save();
      context.beginPath();
      context.rect(x, metricY, claimWidth * figureReveal, number.height + 2);
      context.clip();
    }
    printCopy(context, number, x, metricY, palette.accent);
    if (isAnimatedClaim) context.restore();
    metricY += number.height + (wide ? 8 : gap * .57);
  }
  const captionY = metricY;
  const detailY = captionY + (caption.height ? caption.height + (wide ? 7 : 11) : 0);
  entering(context, captionReveal, () => {
    printCopy(context, caption, x, captionY, art.number ? palette.ink : palette.accent);
    printCopy(context, detail, x, detailY, palette.muted);
  });

  const chartStart = wide ? bodyY : Math.max(leadEnd, detailY + detail.height) + (compact ? 31 : 47);
  const introStart = leadEnd + (compact ? 24 : 36);
  const chartY = introStart + (chartStart - introStart) * collapse;
  const visualX = wide ? x + claimWidth + 46 : x;
  const chartBottom = footerY - (wide ? 20 : 30);
  const panel = {
    x: visualX, y: wide ? bodyY : chartY, width: frame.width - right - visualX,
    height: Math.max(1, chartBottom - (wide ? bodyY : chartY)),
  };
  const sweep = template === 'series' ? sequence.topic : sequence.sweep;
  drawVisual(context, panel, art, template, time, wide, sweep);
  drawFooter(context, frame.width, x, right, footerY, footer, motion ? sequence.action : 1);
  context.restore();
}

function drawPaper(context: Context, width: number, height: number, x: number, right: number) {
  const wash = context.createLinearGradient(0, height, width, 0);
  wash.addColorStop(0, '#211b20');
  wash.addColorStop(.55, palette.paper);
  wash.addColorStop(1, '#2b2326');
  context.fillStyle = wash;
  context.fillRect(0, 0, width, height);
  // The rails extend the composition into the bleed.
  rect(context, 0, 0, 7, height, palette.accent);
  rect(context, x - 19, 0, 1, height, '#d9ada526');
  rect(context, width - right + 19, 0, 1, height, '#d9ada526');
}

function drawVisual(context: Context, panel: GraphicFrame, art: Artwork, template: Template, time: number, wide: boolean, sweep: number) {
  const t = translator(art.labels ?? {}, art.locale === "it");
  const padding = wide ? 15 : 25;
  const size = wide ? 16 : 24;
  const { x, y, width, height } = panel;
  const comparisonHeight = art.comparison ? (wide ? 39 : 56) : 0;
  const graphic = {
    x: x + padding, y: y + padding, width: width - padding * 2,
    height: Math.max(1, height - padding * 2 - comparisonHeight - (template === 'series' ? 0 : size + 17)),
  };
  const axis = graphic.y + graphic.height + size + 10;
  rect(context, x, y, width, height, palette.wash);
  line(context, x, y, width, palette.rule);
  line(context, x, y + height, width, '#53414a');

  if (template === 'map' && art.map) {
    drawShareMap(context, graphic, art, time);
    const { label, stops } = art.map;
    const step = graphic.width * .49 / PALETTE.length;
    const scaleSize = wide ? 12 : 18;
    PALETTE.forEach((color, index) => {
      const left = graphic.x + step * index;
      const bounds = index === 0 ? '<' + stops[0] + '%' : index === PALETTE.length - 1 ? '≥' + stops.at(-1) + '%'
        : stops[index - 1] + '–' + stops[index] + '%';
      rect(context, left, axis - scaleSize - 8, step - 3, 3, color);
      write(context, bounds, left, axis, scaleSize, palette.muted, step - 3);
    });
    context.textAlign = 'right';
    write(context, label, graphic.x + graphic.width, axis, wide ? 15 : 21, palette.ink, graphic.width * .47);
    context.textAlign = 'left';
  } else if (template === 'crowd' && art.counts) {
    const { rich, poor } = art.counts;
    const labelsHeight = wide ? 67 : 101;
    const figureSize = wide ? 34 : 54;
    const labelSize = wide ? 16 : 23;
    const labelY = graphic.y + labelSize;
    const showRich = smoothProgress(time, .7, 1.65);
    const showPoor = smoothProgress(time, 3.95, 5.35);
    const value = (count: number) => (count === 1 ? '' : '≈ ') + formatAdultCount(count, art.locale);
    entering(context, showRich, () => {
      write(context, rich === 1 ? (t("One billionaire", "Un miliardario")) : (art.benchmark?.label ?? (t("Richest adults", "Adulti più ricchi"))),
        graphic.x, labelY, labelSize, palette.accent, graphic.width * .48);
      write(context, value(rich), graphic.x, labelY + figureSize * .85, figureSize, palette.accent, graphic.width * .48, 'display');
    });
    entering(context, showPoor, () => {
      context.textAlign = 'right';
      write(context, t("Poorest adults", "Adulti più poveri"), graphic.x + graphic.width, labelY, labelSize, palette.ink, graphic.width * .48);
      write(context, value(poor), graphic.x + graphic.width, labelY + figureSize * .85, figureSize, palette.ink, graphic.width * .48, 'display');
      context.textAlign = 'left';
    });
    const crowd = { ...graphic, y: graphic.y + labelsHeight, height: Math.max(1, graphic.height - labelsHeight) };
    drawCrowds(context, crowd, art.counts, palette, time);
    if (rich > 0 && poor > 0) entering(context, showPoor, () => {
      const multiple = new Intl.NumberFormat(formattingLocale(art.locale), { maximumSignificantDigits: 3 }).format(poor / rich);
      write(context, t("≈ {ratio}× as many people", "≈ {ratio} volte il numero di persone", { ratio: multiple }),
        graphic.x, axis, size, palette.muted, graphic.width);
    });
  } else if (art.series) {
    drawTopic(context, graphic, art.series, art.locale, t, sweep, wide);
  } else {
    drawPopulationGrid(context, graphic, art.fill, palette, sweep);
    const start = art.population ? (t("Poorest adults", "Adulti più poveri").toLocaleUpperCase(art.locale)) : art.fill < 0 ? '−100%' : '0%';
    const end = art.population ? (t("Richest adults", "Adulti più ricchi").toLocaleUpperCase(art.locale)) : art.fill < 0 ? '0%' : '100%';
    write(context, start, graphic.x, axis, size, palette.muted, graphic.width / 2);
    context.textAlign = 'right';
    write(context, end, graphic.x + graphic.width, axis, size, palette.muted, graphic.width / 2);
    context.textAlign = 'left';
  }

  if (art.comparison) {
    const compareY = y + height - padding - (wide ? 17 : 21);
    line(context, graphic.x, compareY - (wide ? 26 : 35), graphic.width, palette.rule);
    const other = [art.comparison.title, art.comparison.people].filter(Boolean).join(' · ');
    write(context, other, graphic.x, compareY + size * .6, size, palette.ink, graphic.width * .72);
    context.textAlign = 'right';
    write(context, art.comparison.number, graphic.x + graphic.width, compareY + size * .6, size + 7, palette.accent, graphic.width * .24, 'display');
    context.textAlign = 'left';
  }
}

function prepareFooter(context: Context, art: Artwork, width: number, size: number, hasPortrait: boolean) {
  const t = translator(art.labels ?? {}, art.locale === "it");
  const [source, estimate] = art.source.split(' · † ');
  const leftWidth = width * .59;
  const credits = [
    fitCopy(context, source, size, 'body', leftWidth, 2),
    fitCopy(context, estimate ? '† ' + estimate : '', size - 2, 'body', leftWidth, 2),
    fitCopy(context, art.portrait && hasPortrait ? t("Photo {credit}", "Foto {credit}", { credit: art.portrait.credit }) : '', size - 2, 'body', leftWidth, 3),
  ].filter(copy => copy.height);
  const action = t("Share Disparity ↗", "Condividi Disparity ↗");
  const padding = size < 20 ? 12 : 16;
  const actionWidth = width * .38 - padding * 2;
  const height = padding * 2 + Math.max(size * 2.54, credits.reduce((total, copy) => total + copy.height + 5, 0) - 5);
  return { credits, action, actionWidth, domain: art.domain, size, padding, height };
}

function drawFooter(context: Context, width: number, x: number, right: number, y: number,
  footer: ReturnType<typeof prepareFooter>, reveal: number) {
  const { padding, size, height } = footer;
  const end = width - right;
  const actionX = end - padding - footer.actionWidth - padding;
  line(context, x, y, end - x, palette.rule);
  let creditY = y + padding;
  for (const [index, copy] of footer.credits.entries()) {
    printCopy(context, copy, x, creditY, index === 0 ? palette.ink : palette.muted);
    creditY += copy.height + 5;
  }
  rect(context, actionX, y + 1, end - actionX, height - 1, '#4c302e');
  rect(context, actionX, y + 1, 3, height - 1, palette.accent);
  write(context, footer.domain, actionX + padding, y + padding + size * 2.2, size - 1, palette.muted, footer.actionWidth);
  entering(context, .65 + .35 * reveal, () => {
    write(context, footer.action, actionX + padding, y + padding + size, size + 3, palette.ink, footer.actionWidth);
  });
}

function drawWordmark(context: Context, x: number, y: number, size: number, sequence?: ReturnType<typeof shareMotion>) {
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

function drawTopic(context: Context, frame: GraphicFrame, series: ArtworkSeries, locale: Artwork['locale'], t: Translate, progress: number, wide: boolean) {
  const { x, y, width, height } = frame;
  if (series.kind === 'notes' || (series.kind === 'bars' && !series.rows.length)) {
    const notes = series.kind === 'notes' ? series.lines : [t("No data available.", "Nessun dato disponibile.")];
    const step = height / Math.max(1, notes.length);
    notes.forEach((text, index) => {
      const top = y + step * index;
      const copy = fitCopy(context, text, wide ? 23 : 42, 'body', width - (wide ? 24 : 45), 4);
      if (index > 0) line(context, x, top, width, '#675051');
      const reveal = Math.min(1, Math.max(0, progress * 1.8 - index * .32));
      entering(context, reveal, () => {
        const noteY = top + (step - copy.height) * .5;
        rect(context, x, noteY - 1, 3, copy.height + 2, palette.accent);
        printCopy(context, copy, x + (wide ? 16 : 30), noteY, palette.ink);
      });
    });
    return;
  }

  if (series.kind === 'timeline') {
    const points = series.points;
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return;
    const font = wide ? 14 : 20;
    const graphX = x + (wide ? 50 : 83);
    const graphWidth = width - (graphX - x) - 8;
    const top = y + font;
    const bottom = y + height - font * 2;
    const min = Math.min(0, ...points.map(point => point.value));
    const max = Math.max(1, ...points.map(point => point.value));
    const yFor = (value: number) => bottom - (value - min) / (max - min) * (bottom - top);
    const xFor = (year: number) => first.year === last.year ? graphX + graphWidth / 2 :
      graphX + (year - first.year) / (last.year - first.year) * graphWidth;
    for (const tick of [max, max / 2, 0, ...(min < 0 ? [min] : [])]) {
      const at = yFor(tick);
      line(context, graphX, at, graphWidth, tick === 0 ? palette.rule : '#523e43');
      write(context, formatShare(tick, locale), x, at + font * .3, font - 1, palette.muted, graphX - x - 8);
    }
    context.save();
    context.beginPath();
    context.rect(graphX - 6, y - 4, graphWidth * progress + 12, height);
    context.clip();
    if (progress > 0) {
      context.beginPath();
      for (const [index, point] of points.entries()) {
        if (index === 0) context.moveTo(xFor(point.year), yFor(point.value));
        else context.lineTo(xFor(point.year), yFor(point.value));
      }
      context.lineWidth = wide ? 4 : 6;
      context.strokeStyle = palette.accent;
      context.stroke();
      context.beginPath();
      context.arc(xFor(last.year), yFor(last.value), wide ? 5 : 7, 0, Math.PI * 2);
      context.fillStyle = palette.accent;
      context.fill();
    }
    context.restore();
    if (first.year === last.year) context.textAlign = 'center';
    write(context, String(first.year), xFor(first.year), y + height - 3, font, palette.muted, graphWidth / 2);
    context.textAlign = 'left';
    if (first.year !== last.year) {
      context.textAlign = 'right';
      write(context, String(last.year), x + width - 8, y + height - 3, font, palette.muted, graphWidth / 2);
      context.textAlign = 'left';
    }
    return;
  }

  const rows = series.rows;
  const step = height / rows.length;
  const minimum = Math.min(0, ...rows.map(row => row.value));
  const maximum = Math.max(1, ...rows.map(row => row.value));
  const zero = -minimum / (maximum - minimum) * width;
  const labelSize = Math.min(wide ? 26 : 40, step * .28);
  const numberSize = Math.min(wide ? 44 : 80, step * .49);
  rows.forEach((row, index) => {
    const top = y + index * step;
    const trackY = top + step * .83;
    if (index > 0) line(context, x, top, width, '#5b454a');
    const reveal = Math.min(1, Math.max(0, progress * 1.7 - index * .19));
    entering(context, reveal, () => {
      const label = fitCopy(context, row.label, labelSize, 'body', width * .72, 1);
      printCopy(context, label, x, top + step * .15, palette.ink);
      if (row.note) write(context, row.note, x, top + step * .65, labelSize * .74, palette.muted, width * .72);
      context.textAlign = 'right';
      write(context, row.amount, x + width, top + step * .65, numberSize, palette.accent, width * .26, 'display');
      context.textAlign = 'left';
    });
    const bar = row.value / (maximum - minimum) * width * reveal;
    rect(context, x, trackY, width, 4, palette.track);
    rect(context, x + zero + Math.min(0, bar), trackY, Math.abs(bar), 4, palette.accent);
    if (zero > 0) rect(context, x + zero, trackY - 3, 1, 10, palette.muted);
  });
}

function portrait(context: Context, picture: ArtworkPicture, x: number, y: number, size: number) {
  const factor = size / Math.max(picture.width, picture.height);
  const width = factor * picture.width;
  const height = factor * picture.height;
  rect(context, x, y, size, size, palette.track);
  context.drawImage(picture.image, x + (size - width) / 2, y + (size - height) / 2, width, height);
  rect(context, x, y + size, size, 2, palette.accent);
}

function setFont(context: Context, size: number, family: Typography) {
  const body = '"' + STORY_FONT + '", "Manrope Extended", "Manrope Greek", "Manrope Cyrillic", Arial, sans-serif';
  const stack = family === 'display' ? '"' + DISPLAY_FONT + '", "Arial Narrow", ' + body : body;
  context.font = (family === 'display' ? '800 ' : '700 ') + size + 'px ' + stack;
}

function fitCopy(context: Context, value: string, size: number, family: Typography, maxWidth: number, maxLines: number): Copy {
  if (!value) return { lines: [], size, family, line: 0, ascent: 0, height: 0 };

  let fontSize = Math.floor(size);
  let lines: string[];
  for (;;) {
    setFont(context, fontSize, family);
    lines = maxLines === 1 ? [value] : wrap(context, value, maxWidth);
    const widest = Math.max(...lines.map(line => context.measureText(line).width));
    if (lines.length <= maxLines && widest <= maxWidth) break;
    const next = widest > maxWidth ? Math.floor(fontSize * maxWidth / widest) : fontSize - 2;
    fontSize = Math.max(1, next);
    if (fontSize === 1) {
      setFont(context, 1, family);
      lines = [value];
      break;
    }
  }

  const metrics = lines.map(line => context.measureText(line));
  const ascent = Math.max(...metrics.map(value => value.actualBoundingBoxAscent));
  const descent = Math.max(...metrics.map(value => Math.max(0, value.actualBoundingBoxDescent)));
  const line = Math.max(ascent + descent + 3, fontSize * (family === 'display' ? .92 : 1.22));
  return { lines, size: fontSize, family, line, ascent, height: ascent + descent + (lines.length - 1) * line };
}

function printCopy(context: Context, copy: Copy, x: number, y: number, color: string) {
  setFont(context, copy.size, copy.family);
  context.fillStyle = color;
  for (const [index, line] of copy.lines.entries()) context.fillText(line, x, y + copy.ascent + index * copy.line);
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
