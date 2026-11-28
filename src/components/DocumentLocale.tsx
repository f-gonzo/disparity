"use client";

import { useEffect } from "react";
import type { Locale } from "@/lib/contracts";

export default function DocumentLocale({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return null;
}
