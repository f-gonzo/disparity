import { formatShare } from './contracts';
import { metricLabel, shareCopy, type ShareReport } from './share-model';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;
export const VIDEO_WIDTH = 720;
export const VIDEO_HEIGHT = 1280;
export const VIDEO_FPS = 24;
export const VIDEO_SECONDS = 6;
export const VIDEO_BITRATE = 2_500_000;
export const VIDEO_MAX_BYTES = 3_500_000;
export const STORY_FONT = 'Manrope Variable';

export type StoryContext = Pick<
  CanvasRenderingContext2D,
  | 'beginPath' | 'arc' | 'fill' | 'fillRect' | 'fillStyle' | 'fillText' | 'font'
  | 'measureText' | 'moveTo' | 'lineTo' | 'restore' | 'save' | 'setTransform'
  | 'stroke' | 'strokeStyle' | 'lineWidth' | 'textAlign' | 'textBaseline'
>;

const INK = '#e7e0d3';
const ACCENT = '#fe4d2b';
const PAPER = '#161310';
const ON_ACCENT = '#1a120e';
const SECONDARY = '#e2b29d';
const FAINT = '#59493d';

export function drawStory(
  context: StoryContext,
  width: number,
  height: number,
  report: ShareReport,
  time: number = VIDEO_SECONDS,
) {
  const { state, primary, comparison } = report;
  const copy = shareCopy(state.locale);
  const progress = 1 - Math.pow(1 - Math.min(Math.max(time / 1.35, 0), 1), 3);
  const smallLabel = (value: string, x: number, y: number, color = INK) =>
    write(context, value, x, y, 27, color, 700, 896);
  const mainX = 92;
  const graphWidth = 896;

  context.save();
  context.setTransform(width / STORY_WIDTH, 0, 0, height / STORY_HEIGHT, 0, 0);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.fillStyle = PAPER;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  context.fillStyle = ACCENT;
  context.beginPath();
  context.arc(mainX + 17, 175, 17, 0, 2 * Math.PI);
  context.fill();
  write(context, 'Disparity', mainX + 48, 191, 51, INK, 800, 625);
  context.textAlign = 'right';
  smallLabel(String(state.year), STORY_WIDTH - mainX, 191);
  context.textAlign = 'left';

  rule(context, mainX, 231, STORY_WIDTH - mainX, FAINT, 2);
  smallLabel(copy.kicker, mainX, 310, SECONDARY);

  context.fillStyle = ACCENT;
  context.fillRect(mainX, 357, graphWidth, 609);
  const group = metricLabel(state);
  const headline = primary.equivalent == null ? group
    : (state.locale === 'it' ? `IL PATRIMONIO DEL ${group} EQUIVALE A` : `THE WEALTH OF THE ${group} EQUALS`);
  smallLabel(headline.toUpperCase(), mainX + 50, 453, ON_ACCENT);
  write(context, primary.name, mainX + 50, 536, 58, ON_ACCENT, 700, graphWidth - 100);
  write(
    context,
    formatShare(primary.equivalent == null ? primary.share : primary.equivalent / 100, state.locale),
    mainX + 40,
    789,
    226,
    ON_ACCENT,
    800,
    graphWidth - 80,
  );
  write(context, primary.equivalent == null ? copy.metric : copy.equivalent, mainX + 50, 886, 40, ON_ACCENT, 400, graphWidth - 100);

  const maxShare = Math.max(1, primary.share, comparison?.share ?? 0);
  const minShare = Math.min(0, primary.share, comparison?.share ?? 0);
  const scaleX = (share: number) => mainX + ((share - minShare) / (maxShare - minShare)) * graphWidth;
  const bars = [
    { point: primary, y: 1101, color: ACCENT },
    ...(comparison ? [{ point: comparison, y: 1265, color: SECONDARY }] : []),
  ];

  for (const { point, y, color } of bars) {
    write(
      context,
      point.estimated ? point.name + copy.estimateMarker : point.name,
      mainX,
      y,
      37,
      INK,
      700,
      graphWidth - 242,
    );
    context.textAlign = 'right';
    write(context, formatShare(point.share, state.locale), STORY_WIDTH - mainX, y, 43, color, 800, 220);
    context.textAlign = 'left';
    context.fillStyle = FAINT;
    context.fillRect(mainX, y + 28, graphWidth, 22);
    const start = scaleX(0);
    const end = scaleX(point.share * progress);
    context.fillStyle = color;
    context.fillRect(Math.min(start, end), y + 28, Math.abs(end - start), 22);
  }

  const axisY = comparison ? 1388 : 1224;
  smallLabel(formatWholeShare(minShare, state.locale), mainX, axisY, SECONDARY);
  context.textAlign = 'center';
  smallLabel(formatWholeShare((minShare + maxShare) / 2, state.locale), mainX + graphWidth / 2, axisY, SECONDARY);
  context.textAlign = 'right';
  smallLabel(formatWholeShare(maxShare, state.locale), STORY_WIDTH - mainX, axisY, SECONDARY);
  context.textAlign = 'left';

  if (primary.estimated || comparison?.estimated) {
    write(context, copy.estimateMarker + ' ' + copy.estimated, mainX, 1492, 28, SECONDARY, 400, graphWidth);
  }
  rule(context, mainX, 1570, STORY_WIDTH - mainX, FAINT, 2);
  write(context, copy.source + ' · ' + report.source, mainX, 1644, 36, INK, 700, graphWidth);
  write(context, report.domain, mainX, 1709, 37, SECONDARY, 400, graphWidth);

  context.restore();
}

function formatWholeShare(value: number, locale: ShareReport['state']['locale']): string {
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(value);
}

function rule(context: StoryContext, x1: number, y: number, x2: number, color: string, width: number) {
  context.beginPath();
  context.moveTo(x1, y);
  context.lineTo(x2, y);
  context.strokeStyle = color;
  context.lineWidth = width;
  context.stroke();
}

function write(
  context: StoryContext,
  message: string,
  x: number,
  y: number,
  size: number,
  color: string,
  weight: number,
  maxWidth: number,
) {
  const font = (fontSize: number) => weight + ' ' + fontSize + 'px "' + STORY_FONT + '", Arial, sans-serif';
  context.font = font(size);
  const measured = context.measureText(message).width;
  if (measured > maxWidth) context.font = font(Math.floor((size * maxWidth) / measured));
  context.fillStyle = color;
  context.fillText(message, x, y);
}
