import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import ffmpegPath from 'ffmpeg-static';
import { type ShareReport } from './share-model';
import {
  drawStory, type StoryContext, STORY_FONT, VIDEO_WIDTH, VIDEO_HEIGHT, VIDEO_FPS, VIDEO_SECONDS,
  VIDEO_BITRATE, VIDEO_MAX_BYTES,
} from './share-story';

let fontsRegistered = false;

export async function renderMp4(report: ShareReport): Promise<Uint8Array<ArrayBuffer>> {
  const binary = process.env.FFMPEG_PATH || ffmpegPath;
  if (!binary) throw new Error('FFmpeg binary is unavailable.');
  const directory = await mkdtemp(join(tmpdir(), 'disparity-video-'));
  const output = join(directory, 'story.mp4');

  try {
    await encode(binary, output, report);
    const { size } = await stat(output);
    if (size === 0 || size > VIDEO_MAX_BYTES) throw new Error('Video size is invalid.');
    return new Uint8Array(await readFile(output));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

async function encode(binary: string, output: string, report: ShareReport) {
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
      pipeline(Readable.from(storyFrames(report)), encoder.stdin),
      exited,
    ]);
  } catch (error) {
    encoder.kill();
    await exited.catch(() => undefined);
    throw error;
  }
}

function* storyFrames(report: ShareReport): Generator<Buffer> {
  if (!fontsRegistered) {
    const requireFromApp = createRequire(join(process.cwd(), 'package.json'));
    const font = requireFromApp.resolve('@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2');
    GlobalFonts.registerFromPath(font, STORY_FONT);
    fontsRegistered = true;
  }
  const canvas = createCanvas(VIDEO_WIDTH, VIDEO_HEIGHT);
  const context = canvas.getContext('2d');
  for (let frame = 0; frame < VIDEO_SECONDS * VIDEO_FPS; frame += 1) {
    drawStory(context as unknown as StoryContext, VIDEO_WIDTH, VIDEO_HEIGHT, report, frame / VIDEO_FPS);
    const { data } = context.getImageData(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    yield Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  }
}
