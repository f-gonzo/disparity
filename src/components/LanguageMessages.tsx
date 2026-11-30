'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { translator, type Dictionary } from '@/lib/translate';
import type { Locale } from '@/lib/locales';

const Messages = createContext<Dictionary>({});

export default function LanguageMessages({ dictionary, children }: { dictionary: Dictionary; children: ReactNode }) {
  return <Messages.Provider value={dictionary}>{children}</Messages.Provider>;
}

export function useTranslations(locale: Locale) {
  return translator(useContext(Messages), locale === 'it');
}
