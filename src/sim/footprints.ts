// Real building outlines near a point, from OpenStreetMap's free Overpass API.
import type { LatLng } from '../lib/types';

export type Footprint = { id: string; outline: LatLng[]; kind: string };

const SKIP = new Set(['garage', 'garages', 'carport', 'roof', 'shed', 'parking', 'service', 'kiosk']);
const ENDPOINT = 'https://overpass-api.de/api/interpreter';

// The free Overpass server answers 502 "at capacity" when busy and asks clients to retry; a later try usually works.
async function queryOverpass(q: string, attempts = 5) {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    if (i) await new Promise((r) => setTimeout(r, 1500 * i));
    try {
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(q),
      });
      if (!res.ok) throw new Error('Overpass ' + res.status);
      return await res.json();
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

export async function fetchFootprints(center: LatLng, radiusM = 220): Promise<Footprint[]> {
  const q = `[out:json][timeout:20];way(around:${radiusM},${center.latitude},${center.longitude})["building"];out geom;`;
  const json = await queryOverpass(q);
  const out: Footprint[] = [];
  for (const el of json.elements ?? []) {
    const kind = String(el.tags?.building ?? 'yes');
    if (SKIP.has(kind) || !el.geometry || el.geometry.length < 4) continue;
    const outline: LatLng[] = el.geometry.map((g: any) => ({ latitude: g.lat, longitude: g.lon }));
    const first = outline[0], last = outline[outline.length - 1];
    if (first.latitude === last.latitude && first.longitude === last.longitude) outline.pop();
    if (areaM2(outline) < 250) continue; // skip sheds, mail kiosks and the like
    out.push({ id: 'osm' + el.id, outline, kind });
  }
  return out;
}

// Local flat projection in metres around a reference point; fine at complex scale.
export function toXY(p: LatLng, ref: LatLng) {
  return { x: (p.longitude - ref.longitude) * Math.cos((ref.latitude * Math.PI) / 180) * 111320, y: (p.latitude - ref.latitude) * 110540 };
}
export function fromXY(x: number, y: number, ref: LatLng): LatLng {
  return { latitude: ref.latitude + y / 110540, longitude: ref.longitude + x / (Math.cos((ref.latitude * Math.PI) / 180) * 111320) };
}

export function areaM2(pts: LatLng[]) {
  const ref = pts[0];
  const xy = pts.map((p) => toXY(p, ref));
  let a = 0;
  for (let i = 0; i < xy.length; i++) {
    const j = (i + 1) % xy.length;
    a += xy[i].x * xy[j].y - xy[j].x * xy[i].y;
  }
  return Math.abs(a / 2);
}
