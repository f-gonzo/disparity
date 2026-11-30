import { artworkRevision } from './share-version';
import type { Artwork } from './share-artwork';
import {
  ARTWORK_FORMATS, DISPLAY_FONT, drawArtwork, STORY_FONT, VIDEO_WIDTH, VIDEO_HEIGHT,
  VIDEO_FPS, VIDEO_SECONDS, VIDEO_BITRATE, VIDEO_MAX_BYTES, type ArtworkFormat, type ArtworkPicture, type ArtworkStyle,
} from './share-story';

export async function loadArtwork(art: Artwork): Promise<ArtworkPicture | undefined> {
  const picture = art.portrait ? new Image() : null;
  if (picture) picture.src = '/portraits/' + art.portrait!.id + '.jpg';
  const [, , decoded] = await Promise.allSettled([
    document.fonts.load('800 64px "' + DISPLAY_FONT + '"'),
    document.fonts.load('700 24px "' + STORY_FONT + '"'),
    picture?.decode(),
  ]);
  if (picture && decoded.status === 'fulfilled') return { image: picture, width: picture.naturalWidth, height: picture.naturalHeight };
}

export async function makePng(art: Artwork, format: ArtworkFormat, style: ArtworkStyle, picture?: ArtworkPicture): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const { width, height } = ARTWORK_FORMATS[format];
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable.');
  drawArtwork(context, width, height, art, format, picture, VIDEO_SECONDS, style);

  return new Promise((resolve, reject) => {
    canvas.toBlob(image => {
      if (image) resolve(image);
      else reject(new Error('Could not encode PNG.'));
    }, 'image/png');
  });
}

export async function makeVideo(
  art: Artwork, picture: ArtworkPicture | undefined, style: ArtworkStyle, id: string, signal: AbortSignal, onProgress: (fraction: number | null) => void,
): Promise<Blob> {
  if (typeof VideoEncoder !== 'undefined') {
    try {
      const local = await encodeVideo(art, picture, style, signal, onProgress);
      if (local && local.size <= VIDEO_MAX_BYTES) return local;
    } catch (error) {
      if (signal.aborted) throw error;
    }
  }

  signal.throwIfAborted();
  onProgress(null);
  const response = await fetch('/api/share/' + encodeURIComponent(id) + '/video?design=' + artworkRevision + '&style=' + style, { signal });
  if (!response.ok || !response.headers.get('content-type')?.startsWith('video/mp4')) {
    throw new Error('Video export is unavailable.');
  }
  return response.blob();
}

async function encodeVideo(art: Artwork, picture: ArtworkPicture | undefined, style: ArtworkStyle, signal: AbortSignal,
  onProgress: (fraction: number) => void): Promise<Blob | null> {
  const { Output, Mp4OutputFormat, BufferTarget, CanvasSource, canEncodeVideo } = await import('mediabunny');
  const supported = await canEncodeVideo('avc', {
    width: VIDEO_WIDTH, height: VIDEO_HEIGHT, frameRate: VIDEO_FPS, bitrate: VIDEO_BITRATE,
  });
  if (!supported) return null;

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
      drawArtwork(context, VIDEO_WIDTH, VIDEO_HEIGHT, art, 'story', picture, frame / VIDEO_FPS, style, true);
      await source.add(frame / VIDEO_FPS, 1 / VIDEO_FPS);
      if (frame % 12 === 0) {
        onProgress(frame / frameCount);
        await new Promise(resolve => setTimeout(resolve, 0));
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
