import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import ffmpegPath from 'ffmpeg-static';
import type { Artwork } from './share-artwork';
import { artworkCanvas } from './share-canvas';
import {
  VIDEO_WIDTH, VIDEO_HEIGHT, VIDEO_FPS, VIDEO_SECONDS,
  VIDEO_BITRATE, VIDEO_MAX_BYTES, type ArtworkStyle,
} from './share-story';

export async function renderMp4(report: Artwork, style?: ArtworkStyle): Promise<Uint8Array<ArrayBuffer>> {
  const binary = process.env.FFMPEG_PATH || ffmpegPath;
  if (!binary) throw new Error('FFmpeg binary is unavailable.');
  const directory = await mkdtemp(join(tmpdir(), 'disparity-video-'));
  const output = join(directory, 'story.mp4');

  try {
    await encode(binary, output, report, style);
    const { size } = await stat(output);
    if (size === 0 || size > VIDEO_MAX_BYTES) throw new Error('Video size is invalid.');
    return new Uint8Array(await readFile(output));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function encode(binary: string, output: string, report: Artwork, style?: ArtworkStyle) {
  const encoder = spawn(binary, [
    '-hide_banner', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s:v', VIDEO_WIDTH + 'x' + VIDEO_HEIGHT,
    '-r', String(VIDEO_FPS), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-threads', '2', '-preset', 'ultrafast',
    '-profile:v', 'baseline', '-pix_fmt', 'yuv420p',
    '-b:v', String(VIDEO_BITRATE), '-maxrate', String(VIDEO_BITRATE),
    '-bufsize', String(VIDEO_BITRATE), '-g', String(VIDEO_FPS * 2),
    '-movflags', '+faststart', output,
  ], {
    stdio: ['pipe', 'ignore', 'pipe'],
    signal: AbortSignal.timeout(26_000),
  });

  let stderr = '';
  encoder.stderr.setEncoding('utf8').on('data', (chunk: string) => {
    if (stderr.length < 1024) stderr += chunk.slice(0, 1024 - stderr.length);
  });

  const exited = new Promise<void>((resolve, reject) => {
    encoder.on('error', reject);
    encoder.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error('FFmpeg failed: ' + (stderr.trim() || String(code))));
    });
  });

  try {
    await Promise.all([
      pipeline(Readable.from(storyFrames(report, style)), encoder.stdin),
      exited,
    ]);
  } catch (error) {
    encoder.kill();
    await exited.catch(() => undefined);
    throw error;
  }
}

async function* storyFrames(report: Artwork, style?: ArtworkStyle): AsyncGenerator<Buffer> {
  const { context, draw } = await artworkCanvas(report, VIDEO_WIDTH, VIDEO_HEIGHT);
  for (let frame = 0; frame < VIDEO_SECONDS * VIDEO_FPS; frame += 1) {
    draw('story', frame / VIDEO_FPS, style, true);
    const { data } = context.getImageData(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    yield Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
}
