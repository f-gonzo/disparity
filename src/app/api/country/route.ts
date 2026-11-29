import { TERRITORIES } from '@/lib/contracts';

export function GET(request: Request) {
  const country = request.headers.get('x-vercel-ip-country')?.toUpperCase();
  return Response.json(
    { country: country && country !== 'WO' && TERRITORIES.some(code => code === country) ? country : null },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
