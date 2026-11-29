import { shareCacheControl } from '@/lib/share-data';
import { resolveArtwork } from '@/lib/share-artwork-data';
import { readArtworkStyle } from '@/lib/share-story';
import { renderMp4 } from '@/lib/share-video';

export const runtime = 'nodejs';
export const maxDuration = 60;

const maxParallel = 1;
const perMinute = 4;
const attempts = new Map<string, { count: number; expires: number }>();
let active = 0;

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = resolveArtwork(id);
  const style = readArtworkStyle(new URL(request.url).searchParams.get('style'));
  if (!result) return Response.json({ error: 'Report unavailable.' }, { status: 404 });

  const address = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (active >= maxParallel || !takeAttempt(address)) {
    return Response.json({ error: 'Video export is busy.' }, {
      status: 429,
      headers: { 'Retry-After': '15', 'Cache-Control': 'no-store' },
    });
  }

  active += 1;
  try {
    const video = await renderMp4(result, style);
    return new Response(video, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(video.byteLength),
        'Cache-Control': shareCacheControl,
        'Content-Disposition': 'attachment; filename="disparity-' + id + (style ? '-' + style : '') + '.mp4"',
      },
    });
  } catch (error) {
    console.error('Share video export failed', error);
    return Response.json({ error: 'Video export unavailable.' }, {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  } finally {
    active -= 1;
  }
}

function takeAttempt(address: string) {
  const now = Date.now();
  const existing = attempts.get(address);
  if (existing && existing.expires > now) {
    if (existing.count >= perMinute) return false;
    existing.count += 1;
    return true;
  }
  for (const [key, record] of attempts) {
    if (record.expires <= now) attempts.delete(key);
  }
  if (attempts.size >= 256) return false;
  attempts.set(address, { count: 1, expires: now + 60_000 });
  return true;
}
