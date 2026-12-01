import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource/instrument-serif/latin-400.css";
import { getSiteOrigin } from "@/lib/site";
import "./globals.css";

const siteOrigin = getSiteOrigin();

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: "Disparity",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-site-origin={siteOrigin} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
