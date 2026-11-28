import { type ShareReport } from './share-model';
import {
  drawStory, STORY_FONT, STORY_WIDTH, STORY_HEIGHT, VIDEO_WIDTH, VIDEO_HEIGHT,
  VIDEO_FPS, VIDEO_SECONDS, VIDEO_BITRATE, VIDEO_MAX_BYTES,
} from './share-story';

export async function makePng(report: ShareReport): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable.');

  await loadStoryFont();
  drawStory(context, STORY_WIDTH, STORY_HEIGHT, report);

  return new Promise((resolve, reject) => {
    canvas.toBlob((image) => {
      if (image) resolve(image);
      else reject(new Error('Could not encode PNG.'));
    }, 'image/png');
  });
}

export async function makeVideo(
  report: ShareReport,
  id: string,
  signal: AbortSignal,
  onProgress: (fraction: number | null) => void,
): Promise<Blob> {
  if (typeof VideoEncoder !== 'undefined') {
    try {
      const local = await encodeVideo(report, signal, onProgress);
      if (local && local.size <= VIDEO_MAX_BYTES) return local;
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }

  signal.throwIfAborted();
  onProgress(null);
  const response = await fetch('/api/share/' + encodeURIComponent(id) + '/video', { signal });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('video/mp4')) {
    throw new Error('Video export is unavailable.');
  }
  return response.blob();
}

async function encodeVideo(
  report: ShareReport,
  signal: AbortSignal,
  onProgress: (fraction: number) => void,
): Promise<Blob | null> {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, canEncodeVideo } = await import('mediabunny');
  const supported = await canEncodeVideo('avc', {
    width: VIDEO_WIDTH,
    height: VIDEO_HEIGHT,
    frameRate: VIDEO_FPS,
    bitrate: VIDEO_BITRATE,
  });
  if (!supported) return null;

  await loadStoryFont();
  signal.throwIfAborted();
  const canvas = document.createElement('canvas');
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return null;

  const target = new BufferTarget();
  const output = new Output({ format: new Mp4OutputFormat(), target });
  const source = new CanvasSource(canvas, { codec: 'avc', bitrate: VIDEO_BITRATE });
  output.addVideoTrack(source, { frameRate: VIDEO_FPS });
  const frameCount = VIDEO_SECONDS * VIDEO_FPS;

  try {
    await output.start();
    for (let frame = 0; frame < frameCount; frame += 1) {
      signal.throwIfAborted();
      const time = frame / VIDEO_FPS;
      drawStory(context, VIDEO_WIDTH, VIDEO_HEIGHT, report, time);
      await source.add(time, 1 / VIDEO_FPS);
      if (frame % 12 === 0) {
        onProgress(frame / frameCount);
        await new Promise((resolve) => setTimeout(resolve, 0));
      }
    }
    await output.finalize();
    signal.throwIfAborted();
    return target.buffer ? new Blob([target.buffer], { type: 'video/mp4' }) : null;
  } catch (error) {
    if (output.state !== 'finalized' && output.state !== 'canceled') await output.cancel();
    throw error;
  }
}

function loadStoryFont() {
  return document.fonts.load('800 24px "' + STORY_FONT + '"').catch(() => []);
}
