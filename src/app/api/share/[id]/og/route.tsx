import { resolveArtwork } from '@/lib/share-artwork-data';
import { readArtworkStyle } from '@/lib/share-story';
import { renderArtworkPng } from '@/lib/share-canvas';
import { shareCacheControl } from '@/lib/share-data';

export const runtime = 'nodejs';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artwork = resolveArtwork(id);
  if (!artwork) return new Response(null, { status: 404 });
  const style = readArtworkStyle(new URL(request.url).searchParams.get('style')) ?? 'frontpage';
  const image = await renderArtworkPng(artwork, 'wide', style);

  return new Response(image, { headers: { 'Content-Type': 'image/png', 'Cache-Control': shareCacheControl } });
}
