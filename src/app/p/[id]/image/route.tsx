import { featuredArtwork } from '@/lib/share-artwork';
import { readArtworkStyle } from '@/lib/share-story';
import { renderArtworkPng } from '@/lib/share-canvas';
import { resolveFortune } from '@/lib/fortunes';
import { getSiteOrigin } from '@/lib/site';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = resolveFortune(id);
  const artwork = view && featuredArtwork(view, new URL(getSiteOrigin()).hostname);
  if (!artwork) return new Response(null, { status: 404 });

  const story = new URL(request.url).searchParams.get('format') === 'story';
  const style = readArtworkStyle(new URL(request.url).searchParams.get('style')) ?? 'frontpage';
  const image = await renderArtworkPng(artwork, story ? 'story' : 'wide', style);
  const headers: Record<string, string> = {
    'Content-Type': 'image/png',
    'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
  };
  if (story) headers['Content-Disposition'] = `attachment; filename="disparity-${id}.png"`;
  return new Response(image, { headers });
}
