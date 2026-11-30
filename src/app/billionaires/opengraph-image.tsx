import { homeArtworkId } from '@/lib/home-artwork';
import { resolveArtwork } from '@/lib/share-artwork-data';
import { renderArtworkPng } from '@/lib/share-canvas';

const id = homeArtworkId('en', false);
const artwork = id ? resolveArtwork(id) : null;

export const alt = artwork?.quote ?? 'The Disparity billionaire directory';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  if (!artwork) return new Response(null, { status: 404 });
  return new Response(await renderArtworkPng(artwork, 'wide'), { headers: { 'Content-Type': contentType } });
}
