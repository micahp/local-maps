// Split "1200 Main St Apt 2314, Plano TX 75074" into street address and unit.
const UNIT_RE = /(?:,?\s*\b(?:apt|apartment|unit|ste|suite|rm|room|#)\.?\s*#?\s*)([a-z]?\d+[a-z]?(?:-\d+)?|[a-z]\d*)\b/i;
const HASH_RE = /\s*#\s*([a-z]?\d+[a-z]?(?:-\d+)?)\b/i;

export function splitUnit(input: string): { street: string; unit: string } {
  const text = input.trim().replace(/\s+/g, ' ');
  const m = text.match(UNIT_RE) || text.match(HASH_RE);
  if (!m || m.index === undefined) return { street: text, unit: '' };
  const street = (text.slice(0, m.index) + ' ' + text.slice(m.index + m[0].length))
    .replace(/\s+,/g, ',')
    .replace(/,\s*,/g, ',')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^,|,$/g, '')
    .trim();
  return { street, unit: m[1].toUpperCase() };
}

export const addressKeyOf = (matched: string) => matched.toUpperCase().replace(/\s+/g, ' ').trim();

export function unitNumber(unit: string): number | null {
  const m = unit.match(/\d+/);
  return m ? parseInt(m[0], 10) : null;
}

/** Distance in metres between two points (haversine). */
export function distanceM(a: { latitude: number; longitude: number }, b: { latitude: number; longitude: number }) {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
