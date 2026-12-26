// Address for where you're standing. Tried in this order, because the phone's reverse geocoder
// often names the nearest street, not the complex you're inside (a door at 1000 E Yager Ln came
// back as 907 Markham Ln):
//   1. a door already saved within 120 m (you or another driver already set the address here),
//   2. the OpenStreetMap building or complex you're standing in, when it carries an address,
//   3. the phone's own reverse geocoder.
// The driver can always change it on the door form.
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { distanceM } from './address';
import { geocode, type GeocodeHit } from './geocode';
import type { DoorPin, LatLng } from './types';

export type AddressSource = 'saved' | 'openstreetmap' | 'phone' | 'typed';
export type FoundAddress = GeocodeHit & { from: AddressSource };

const line = (num?: string | null, street?: string | null, city?: string | null, region?: string | null, zip?: string | null) =>
  [[num, street].filter(Boolean).join(' '), city, [region, zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');

async function fromOSM(p: LatLng): Promise<string | null> {
  // Areas that contain the point (a building or the complex's grounds) and carry a street address.
  const q = `[out:json][timeout:10];is_in(${p.latitude},${p.longitude})->.a;(way(pivot.a)["addr:housenumber"]["addr:street"];relation(pivot.a)["addr:housenumber"]["addr:street"];);out tags;`;
  const res = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(q),
  });
  if (!res.ok) return null;
  const j = await res.json();
  const t = j?.elements?.[0]?.tags;
  if (!t) return null;
  return line(t['addr:housenumber'], t['addr:street'], t['addr:city'], t['addr:state'], t['addr:postcode']);
}

async function fromPhone(p: LatLng): Promise<string | null> {
  if (Platform.OS !== 'web') {
    const [a] = await Location.reverseGeocodeAsync(p);
    if (!a) return null;
    return line(a.streetNumber, a.street ?? a.name, a.city, a.region, a.postalCode);
  }
  // Web preview: OpenStreetMap's free reverse lookup.
  const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${p.latitude}&lon=${p.longitude}`);
  const a = (await res.json())?.address ?? {};
  return a.road ? line(a.house_number, a.road, a.city ?? a.town ?? a.village, a.state, a.postcode) : null;
}

/** Turn a typed or found address line into the same Census-matched key a search uses. */
export async function matchAddress(text: string, at: LatLng, from: AddressSource): Promise<FoundAddress> {
  const hit = await geocode(text).catch(() => null);
  // Keep the GPS point itself as the location: the driver is standing at the door.
  return hit ? { ...hit, location: at, from } : { matched: text, addressKey: text.toUpperCase().trim(), location: at, source: 'census', from };
}

export async function addressAt(p: LatLng, saved: DoorPin[]): Promise<FoundAddress | null> {
  const near = saved
    .filter((x) => !x.simulated)
    .map((x) => ({ x, d: distanceM(x.location, p) }))
    .filter((r) => r.d <= 120)
    .sort((a, b) => a.d - b.d)[0];
  if (near) return { matched: near.x.addressKey, addressKey: near.x.addressKey, location: p, source: 'census', from: 'saved' };
  const osm = await fromOSM(p).catch(() => null);
  if (osm) return matchAddress(osm, p, 'openstreetmap');
  const phone = await fromPhone(p).catch(() => null);
  return phone ? matchAddress(phone, p, 'phone') : null;
}
