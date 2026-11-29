import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { approximateAdults, equivalentAdults, formatShare } from '@/lib/contracts';
import { getLatestSnapshot } from '@/lib/wealth-data';

const world = getLatestSnapshot().territories.WO.at(-1);
const percentage = world?.equivalent?.top01;
const metric = percentage === undefined ? null : formatShare(percentage / 100, 'en');
const people = equivalentAdults(world, 'top01');
export const alt = metric ? 'The top 0.1% match the poorest ' + metric + ' worldwide' + (people ? ' · ' + approximateAdults(people, 'en') : '') : 'The Disparity wealth atlas';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  const font = await readFile(join(process.cwd(), 'public/fonts/barlow-condensed-800.ttf'));
  return new ImageResponse(
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%', padding: '44px 62px', color: '#e7e0d3', background: 'linear-gradient(105deg, #161310, #39251c)', borderBottom: '12px solid #fe4d2b' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #786453', paddingBottom: 15 }}>
        <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 42 }}>DISPARITY.</span>
        <span style={{ fontSize: 25, color: '#d4b5a2' }}>WORLD · WID {world?.year}</span>
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, fontSize: 116, lineHeight: .94 }}>THE WEALTH ATLAS.</span>
        {metric && <span style={{ fontFamily: 'Barlow Condensed', fontWeight: 800, color: '#fe4d2b', fontSize: 104, lineHeight: .96 }}>TOP 0.1% ≈ {metric}</span>}
      </div>
      <span style={{ marginTop: 16, fontSize: 25 }}>{alt}</span>
    </div>,
    { ...size, fonts: [{ name: 'Barlow Condensed', data: font, weight: 800 }] },
  );
}
