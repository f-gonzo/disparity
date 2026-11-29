import { resolveArtwork } from '@/lib/share-artwork-data';
import { resolveShare, shareCacheControl } from '@/lib/share-data';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (new URL(request.url).searchParams.get('art') === '2') {
    const artwork = resolveArtwork(id);
    return artwork ? Response.json(artwork, { headers: { 'Cache-Control': shareCacheControl } })
      : Response.json({ error: 'Report unavailable.' }, { status: 404 });
  }
  const result = resolveShare(id);
  if (!result) return Response.json({ error: 'Report unavailable.' }, { status: 404 });

  return Response.json(result.report, { headers: { 'Cache-Control': shareCacheControl } });
}
