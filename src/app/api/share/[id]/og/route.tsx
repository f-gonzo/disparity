import { resolveArtwork } from '@/lib/share-artwork-data';
import { renderArtworkPng } from '@/lib/share-canvas';
import { shareCacheControl } from '@/lib/share-data';

export const runtime = 'nodejs';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const artwork = resolveArtwork(id);
  if (!artwork) return new Response(null, { status: 404 });
  const image = await renderArtworkPng(artwork, 'wide');

  return new Response(image, { headers: { 'Content-Type': 'image/png', 'Cache-Control': shareCacheControl } });
}
