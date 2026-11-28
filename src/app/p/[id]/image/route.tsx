import { ImageResponse } from 'next/og';
import { territoryName } from '@/lib/contracts';
import { getSiteOrigin } from '@/lib/site';
import { fortuneEdition, fortuneAmount, fortuneCount, fortuneDate, fortunePercent, resolveFortune, wealthEquivalent } from '@/lib/fortunes';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = resolveFortune(id);
  if (!view) return new Response(null, { status: 404 });

  const story = new URL(request.url).searchParams.get('format') === 'story';
  const { person, territory, locale } = view;
  const it = locale === 'it';
  const edition = fortuneEdition(view.edition);
  const equivalent = wealthEquivalent(person.billions, territory, edition)!;
  const number = equivalent.exceedsTotal ? '100%' : fortuneCount(equivalent.count, locale);
  const scope = territoryName(territory, locale);
  const width = story ? 1080 : 1200;
  const height = story ? 1920 : 630;
  const domain = new URL(getSiteOrigin()).hostname;
  const ink = '#f4f6ff';
  const accent = '#dafa57';
  const muted = '#b4c4e5';
  const copy = equivalent.exceedsTotal
    ? (it ? 'La fortuna supera il patrimonio netto di tutti gli adulti del territorio.' : 'This fortune exceeds the combined net wealth of all adults in this territory.')
    : (it ? `Il patrimonio netto dei ${fortunePercent(equivalent.percentile, locale)} più poveri, sommato dal basso.` : `The combined net wealth of the poorest ${fortunePercent(equivalent.percentile, locale)} of adults.`);
  const headers: Record<string, string> = { 'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800' };
  if (story) headers['Content-Disposition'] = `attachment; filename="disparity-${id}.png"`;

  return new ImageResponse(
    <div style={{
      width, height, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      padding: story ? '125px 80px' : '44px 67px', color: ink,
      background: 'linear-gradient(145deg, #14223e, #090d15 75%)',
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #435478', paddingBottom: story ? 38 : 17 }}>
        <span style={{ color: accent, fontSize: story ? 53 : 30, fontWeight: 700 }}>DISPARITY.</span>
        <span style={{ color: muted, fontSize: story ? 33 : 22 }}>{scope}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', gap: story ? 14 : 24, flexDirection: story ? 'column' : 'row', alignItems: story ? 'flex-start' : 'center' }}>
          <span style={{ fontSize: story ? 94 : 54, fontWeight: 700, letterSpacing: -3 }}>{person.name}</span>
          <span style={{ fontSize: story ? 65 : 36, color: muted }}>{fortuneAmount(person.billions, locale)} USD</span>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', padding: story ? '60px 45px' : '23px 33px', marginTop: story ? 80 : 20, border: '1px solid #637943', borderRadius: 12, background: '#1c2824' }}>
          <span style={{ color: '#d0dfb5', fontSize: story ? 34 : 24 }}>{it ? 'DAI PIÙ POVERI IN SU' : 'FROM THE POOREST UP'}</span>
          <span style={{ color: accent, fontSize: story ? 110 : 82, fontWeight: 700, letterSpacing: -4 }}>{number}</span>
          <span style={{ color: ink, fontSize: story ? 44 : 25 }}>{equivalent.exceedsTotal ? (it ? 'degli adulti' : 'of adults') : (it ? 'di adulti, circa' : 'adults, approximately')}</span>
          <div style={{ display: 'flex', height: story ? 24 : 12, marginTop: story ? 42 : 18, width: '100%', background: '#404d41' }}>
            <div style={{ display: 'flex', width: `${equivalent.percentile}%`, background: accent }} />
          </div>
          <span style={{ marginTop: story ? 30 : 13, color: muted, fontSize: story ? 30 : 19 }}>{copy}</span>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: story ? 15 : 4, paddingTop: story ? 36 : 15, borderTop: '1px solid #435478', color: muted, fontSize: story ? 29 : 17 }}>
        <span>Forbes {fortuneDate(locale, edition)} · World Inequality Database {edition.distribution.year}</span>
        <span>{it ? 'Patrimonio netto · USD ai cambi di mercato' : 'Net wealth · US dollars at market exchange rates'}</span>
        {story && <span style={{ color: accent }}>{domain}</span>}
      </div>
    </div>,
    { width, height, headers },
  );
}
