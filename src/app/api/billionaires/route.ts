import { findBillionaires } from '@/lib/billionaire-directory';

export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const offset = Number(params.get('offset') ?? 0);
  if (!Number.isSafeInteger(offset) || offset < 0) return new Response(null, { status: 400 });
  return Response.json(findBillionaires(params.get('q') ?? '', offset, params.get('country') ?? ''), {
    headers: { 'Cache-Control': params.has('q') ? 'no-store' : 'public, max-age=3600, s-maxage=86400' },
  });
}
