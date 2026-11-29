import { ImageResponse } from 'next/og';
import { formatShare } from '@/lib/contracts';
import { resolveShare, shareCacheControl } from '@/lib/share-data';
import { metricLabel, shareCopy } from '@/lib/share-model';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = resolveShare(id);
  if (!result) return new Response(null, { status: 404 });

  const { primary, comparison, state, source } = result.report;
  const copy = shareCopy(state.locale);
  const points = comparison ? [primary, comparison] : [primary];

  return new ImageResponse(
    <div style={{
      background: '#161310', color: '#e7e0d3', display: 'flex', flexDirection: 'column',
      width: '100%', height: '100%', padding: '46px 64px 42px',
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        fontSize: 34, fontWeight: 700, paddingBottom: 24, borderBottom: '2px solid #59493d',
      }}>
        <span style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ display: 'flex', width: 22, height: 22, borderRadius: '50%', background: '#fe4d2b', marginRight: 16 }} />
          Disparity
        </span>
        <span style={{ color: '#e2b29d', fontSize: 25 }}>{state.year}</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, paddingTop: 27 }}>
        <div style={{ display: 'flex', color: '#e2b29d', fontSize: 20, fontWeight: 700, letterSpacing: 2 }}>
          {(primary.equivalent == null ? copy.metric : copy.equivalent).toUpperCase()}
        </div>
        <div style={{ display: 'flex', marginTop: 8, fontSize: 42, fontWeight: 700 }}>{metricLabel(state)}</div>
        <div style={{ display: 'flex', gap: 18, width: '100%', marginTop: 18 }}>
          {points.map((point, index) => (
            <div key={point.name} style={{
              display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1,
              minWidth: 0, height: 205, padding: '15px 30px', color: '#1a120e',
              background: index === 0 ? '#fe4d2b' : '#e2b29d',
            }}>
              <span style={{ display: 'flex', fontSize: 30 }}>
                {point.estimated ? point.name + copy.estimateMarker : point.name}
              </span>
              <span style={{ display: 'flex', fontSize: points.length === 1 ? 96 : 80, fontWeight: 700, lineHeight: 1.16 }}>
                {formatShare(point.equivalent == null ? point.share : point.equivalent / 100, state.locale)}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        borderTop: '2px solid #59493d', paddingTop: 17, fontSize: 19, color: '#e2b29d',
      }}>
        <span>{copy.source + ' · ' + source}</span>
        {points.some((point) => point.estimated) && <span>{copy.estimateMarker + ' ' + copy.estimated}</span>}
      </div>
    </div>,
    { width: 1200, height: 630, headers: { 'Cache-Control': shareCacheControl } },
  );
}
