import { addressKeyOf } from './address';
import type { LatLng } from './types';

export type GeocodeHit = { matched: string; addressKey: string; location: LatLng; source: 'census' | 'nominatim' };

// US Census geocoder: free, no key, US addresses with a city/state or ZIP.
async function census(street: string): Promise<GeocodeHit | null> {
  const url =
    'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=json&address=' +
    encodeURIComponent(street);
  const res = await fetch(url);
  if (!res.ok) throw new Error('Census geocoder ' + res.status);
  const json = await res.json();
  const hit = json?.result?.addressMatches?.[0];
  if (!hit) return null;
  return {
    matched: hit.matchedAddress,
    addressKey: addressKeyOf(hit.matchedAddress),
    location: { latitude: hit.coordinates.y, longitude: hit.coordinates.x },
    source: 'census',
  };
}

// OpenStreetMap Nominatim: free fallback, max 1 request a second.
async function nominatim(street: string): Promise<GeocodeHit | null> {
  const url =
    'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=us&q=' + encodeURIComponent(street);
  const res = await fetch(url, { headers: { 'User-Agent': 'LocalMaps/0.1 (dev build)', Accept: 'application/json' } });
  if (!res.ok) throw new Error('Nominatim ' + res.status);
  const json = await res.json();
  const hit = json?.[0];
  if (!hit) return null;
  const matched = String(hit.display_name);
  return {
    matched,
    addressKey: addressKeyOf(matched),
    location: { latitude: parseFloat(hit.lat), longitude: parseFloat(hit.lon) },
    source: 'nominatim',
  };
}

export async function geocode(street: string): Promise<GeocodeHit | null> {
  try {
    const c = await census(street);
    if (c) return c;
  } catch (e) {
    console.warn('census failed', e);
  }
  try {
    return await nominatim(street);
  } catch (e) {
    console.warn('nominatim failed', e);
    throw new Error("Couldn't reach a geocoder. Check your connection.");
  }
}
