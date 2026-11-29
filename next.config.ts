import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["@napi-rs/canvas", "ffmpeg-static"],
  outputFileTracingIncludes: {
    "/api/share/*/video": [
      "./node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/.pnpm/ffmpeg-static@*/node_modules/ffmpeg-static/ffmpeg",
      "./node_modules/.pnpm/@napi-rs+canvas-linux-*/node_modules/@napi-rs/canvas-linux-*/**/*",
      "./public/fonts/barlow-condensed-800.ttf",
      "./public/portraits/*.jpg",
      "./node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
      "./node_modules/.pnpm/@fontsource-variable+manrope@*/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    ],
    "/api/share/*/og": [
      "./public/fonts/barlow-condensed-800.ttf",
      "./public/portraits/*.jpg",
      "./node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
      "./node_modules/.pnpm/@fontsource-variable+manrope@*/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    ],
    "/p/*/image": [
      "./public/fonts/barlow-condensed-800.ttf",
      "./public/portraits/*.jpg",
      "./node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
      "./node_modules/.pnpm/@fontsource-variable+manrope@*/node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    ],
  },
};

export default config;
