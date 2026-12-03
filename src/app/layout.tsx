import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource/instrument-serif/latin-400.css";
import AnalyticsConsent from "@/components/analytics/AnalyticsConsent";
import { getSiteOrigin } from "@/lib/site";
import "./globals.css";

const siteOrigin = getSiteOrigin();
const analyticsEnabled = /^G-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "");

export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  applicationName: "Disparity",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-site-origin={siteOrigin} suppressHydrationWarning>
      <body>
        {analyticsEnabled ? <AnalyticsConsent>{children}</AnalyticsConsent> : children}
      </body>
    </html>
  );
}
