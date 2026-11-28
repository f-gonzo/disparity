import { getFilings } from '@/lib/sec';

export const runtime = 'nodejs';

export async function GET() {
  const feed = await getFilings();
  return Response.json(feed, {
    headers: { 'Cache-Control': 'public, max-age=30, s-maxage=60, stale-while-revalidate=60' },
  });
}
