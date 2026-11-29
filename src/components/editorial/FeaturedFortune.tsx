'use client';

import { useState } from 'react';
import { FortuneDetails } from '@/components/atlas/FortuneProfiles';
import type { FortuneView } from '@/lib/fortunes';

export default function FeaturedFortune({ initial }: { initial: FortuneView }) {
  const [territory, setTerritory] = useState(initial.territory);
  return <FortuneDetails view={{ ...initial, territory }} onTerritory={setTerritory} />;
}
