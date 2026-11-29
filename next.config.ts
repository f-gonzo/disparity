import type { NextConfig } from "next";

const shareArtworkFiles = [
  "./public/fonts/barlow-condensed-800.ttf",
  "./public/portraits/*.jpg",
  "./node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
  "./node_modules/.pnpm/@fontsource+instrument-serif@*/node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
  "./node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  "./node_modules/.pnpm/@fontsource-variable+manrope@*/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
];

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@napi-rs/canvas", "ffmpeg-static"],
  outputFileTracingIncludes: {
    "/api/share/*/video": [
      ...shareArtworkFiles,
      "./node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/.pnpm/ffmpeg-static@*/node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/.pnpm/@napi-rs+canvas-linux-*/node_modules/@napi-rs/canvas-linux-*/**/*",
    ],
    "/api/share/*/og": shareArtworkFiles,
    "/p/*/image": shareArtworkFiles,
  },
};

export default config;
