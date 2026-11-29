import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { FORTUNES, fortuneCount, wealthEquivalent } from '@/lib/fortunes';

const lead = FORTUNES.people[0];
const equivalent = wealthEquivalent(lead.billions, 'WO')!;
const percent = Math.round(equivalent.percentile);

export const alt = 'Elon Musk’s fortune matches the combined net wealth of the poorest ' + fortuneCount(equivalent.count, 'en') + ' adults on Earth.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const font = await readFile(join(process.cwd(), 'public/fonts/barlow-condensed-800.ttf'));
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '44px 62px', color: '#e7e0d3', background: 'linear-gradient(105deg, #161310, #39251c)', borderBottom: '12px solid #fe4d2b' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #786453', paddingBottom: 15 }}>
        <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 42 }}>DISPARITY.</span>
        <span style={{ fontSize: 25, color: '#d4b5a2' }}>FORBES · WID</span>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <span style={{ color: '#d6baaa', fontSize: 27 }}>ELON MUSK VERSUS THE WORLD</span>
        <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 116, lineHeight: .94 }}>ONE MAN.</span>
        <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, color: '#fe4d2b', fontSize: 91, lineHeight: .96 }}>THE POOREST {percent}%.</span>
      </div>
      <div style={{ display: 'flex', height: 16, background: '#5e493d' }}>
        <span style={{ display: 'flex', width: `${equivalent.percentile}%`, background: '#fe4d2b' }} />
      </div>
      <span style={{ marginTop: 16, fontSize: 24 }}>{alt}</span>
    </div>,
    { ...size, fonts: [{ name: 'Barlow Condensed', data: font, weight: 800 }] },
  );
}
