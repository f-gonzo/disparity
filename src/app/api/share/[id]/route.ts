import { resolveShare, shareCacheControl } from '@/lib/share-data';

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const result = resolveShare(id);
  if (!result) return Response.json({ error: 'Report unavailable.' }, { status: 404 });

  return Response.json(result.report, { headers: { 'Cache-Control': shareCacheControl } });
}
