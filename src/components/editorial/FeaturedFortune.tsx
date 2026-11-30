'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { FortuneDetails } from '@/components/atlas/FortuneProfiles';
import { fortunePath, type FortuneView } from '@/lib/fortunes';

export default function FeaturedFortune({ initial }: { initial: FortuneView }) {
  const router = useRouter();
  const [territory, setTerritory] = useState(initial.territory);
  return <FortuneDetails view={{ ...initial, territory }} onTerritory={next => {
    setTerritory(next);
    router.replace(fortunePath({ ...initial, territory: next }), { scroll: false });
  }} />;
}
