import { Platform } from 'react-native';
import { addressKeyOf } from './address';
import type { LatLng } from './types';

export type GeocodeHit = { matched: string; addressKey: string; location: LatLng; source: 'census' | 'nominatim' };

// The Census geocoder sends no CORS headers, so a browser can only read it as JSONP. Phones use plain fetch.
function jsonp(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const w = window as any;
    const name = 'lmCensus' + Date.now() + Math.floor(Math.random() * 1e6);
    const script = document.createElement('script');
    const finish = (settle: () => void) => {
      clearTimeout(timer);
      // Stays as a no-op so an answer that lands after the timeout doesn't throw.
      w[name] = () => {};
      script.remove();
      settle();
    };
    const timer = setTimeout(() => finish(() => reject(new Error('Census geocoder timed out'))), 10000);
    w[name] = (json: any) => finish(() => resolve(json));
    script.onerror = () => finish(() => reject(new Error('Census geocoder blocked')));
    script.src = url + '&format=jsonp&callback=' + name;
    document.head.appendChild(script);
  });
}

async function fetchJson(url: string): Promise<any> {
  const res = await fetch(url + '&format=json');
  if (!res.ok) throw new Error('Census geocoder ' + res.status);
  return res.json();
}

// US Census geocoder: free, no key, US addresses with a city/state or ZIP.
async function census(street: string): Promise<GeocodeHit | null> {
  const url =
    'https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&address=' +
    encodeURIComponent(street);
  const json = await (Platform.OS === 'web' ? jsonp(url) : fetchJson(url));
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
