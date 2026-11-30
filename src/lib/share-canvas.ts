import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import type { Artwork } from './share-artwork';
import { ARTWORK_FORMATS, DISPLAY_FONT, drawArtwork, STORY_FONT, type ArtworkFormat, type ArtworkPicture, type ArtworkStyle } from './share-story';

let fontsRegistered = false;

export async function artworkCanvas(art: Artwork, width: number, height: number) {
  if (!fontsRegistered) {
    const resolve = createRequire(join(process.cwd(), 'package.json')).resolve;
    GlobalFonts.registerFromPath(resolve('@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2'), STORY_FONT);
    for (const [subset, alias] of [['latin-ext', 'Manrope Extended'], ['greek', 'Manrope Greek'], ['cyrillic', 'Manrope Cyrillic']]) {
      GlobalFonts.registerFromPath(resolve(`@fontsource-variable/manrope/files/manrope-${subset}-wght-normal.woff2`), alias);
    }
    GlobalFonts.registerFromPath(join(process.cwd(), 'public/fonts/barlow-condensed-800.ttf'), DISPLAY_FONT);
    fontsRegistered = true;
  }
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  let picture: ArtworkPicture | undefined;
  if (art.portrait) {
    const image = await loadImage(join(process.cwd(), 'public/portraits', art.portrait.id + '.jpg')).catch(() => undefined);
    if (image) picture = { image: image as unknown as CanvasImageSource, width: image.width, height: image.height };
  }

  return {
    canvas,
    context,
    draw(format: ArtworkFormat, time?: number, style?: ArtworkStyle, motion = false) {
      drawArtwork(context as unknown as Parameters<typeof drawArtwork>[0], width, height, art, format, picture, time, style, motion);
    },
  };
}

export async function renderArtworkPng(art: Artwork, format: ArtworkFormat, style?: ArtworkStyle) {
  const { width, height } = ARTWORK_FORMATS[format];
  const { canvas, draw } = await artworkCanvas(art, width, height);
  draw(format, undefined, style);
  return new Uint8Array(await canvas.encode('png'));
}
