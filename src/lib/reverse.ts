// Address for a GPS point: the phone's own reverse geocoder (free, no key), then the same
// Census match a typed search uses, so a door dropped here lands on the same address key.
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { geocode, type GeocodeHit } from './geocode';
import type { LatLng } from './types';

async function streetLine(p: LatLng): Promise<string | null> {
  if (Platform.OS !== 'web') {
    const [a] = await Location.reverseGeocodeAsync(p);
    if (!a) return null;
    const street = [a.streetNumber, a.street].filter(Boolean).join(' ') || a.name;
    return [street, a.city, [a.region, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  }
  // Web preview: OpenStreetMap's free reverse lookup.
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${p.latitude}&lon=${p.longitude}`);
  const j = await res.json();
  const a = j?.address ?? {};
  const street = [a.house_number, a.road].filter(Boolean).join(' ');
  return street ? [street, a.city ?? a.town ?? a.village, [a.state, a.postcode].filter(Boolean).join(' ')].filter(Boolean).join(', ') : null;
}

export async function addressAt(p: LatLng): Promise<GeocodeHit | null> {
  const line = await streetLine(p);
  if (!line) return null;
  const hit = await geocode(line).catch(() => null);
  // Keep the GPS point itself as the location: the driver is standing at the door.
  return hit ? { ...hit, location: p } : { matched: line, addressKey: line.toUpperCase(), location: p, source: 'census' };
}
