import { resolveArtwork } from '@/lib/share-artwork-data';
import { resolveShare, shareCacheControl } from '@/lib/share-data';
import { artworkDataRevision } from '@/lib/share-version';

const artworkVersions = new Set([artworkDataRevision, '2', '3', '4', '5', '6', '7']);

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const version = new URL(request.url).searchParams.get('art');
  if (version && artworkVersions.has(version)) {
    const artwork = resolveArtwork(id);
    return artwork ? Response.json(artwork, { headers: { 'Cache-Control': shareCacheControl } })
      : Response.json({ error: 'Report unavailable.' }, { status: 404 });
  }
  const result = resolveShare(id);
  if (!result) return Response.json({ error: 'Report unavailable.' }, { status: 404 });

  return Response.json(result.report, { headers: { 'Cache-Control': shareCacheControl } });
}
