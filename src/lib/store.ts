import AsyncStorage from '@react-native-async-storage/async-storage';
import { unitNumber } from './address';
import type { Building, Complex, DoorPin } from './types';

const KEY = 'localmaps.v1';

export type Db = { pins: DoorPin[]; complexes: Complex[]; buildings: Building[] };
const EMPTY: Db = { pins: [], complexes: [], buildings: [] };

export async function loadDb(): Promise<Db> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw);
    return { ...EMPTY, ...parsed };
  } catch {
    return EMPTY;
  }
}

export async function saveDb(db: Db) {
  await AsyncStorage.setItem(KEY, JSON.stringify(db));
}

export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/** One live pin per address + unit: a save replaces the old pin and counts as a confirmation. */
export function upsertPin(db: Db, pin: Omit<DoorPin, 'id' | 'confirmations' | 'createdAt' | 'updatedAt'>): Db {
  const now = new Date().toISOString();
  const i = db.pins.findIndex((p) => p.addressKey === pin.addressKey && p.unit === pin.unit);
  const pins = [...db.pins];
  if (i >= 0) pins[i] = { ...pins[i], ...pin, confirmations: pins[i].confirmations + 1, updatedAt: now };
  else pins.push({ ...pin, id: newId(), confirmations: 1, createdAt: now, updatedAt: now });
  return { ...db, pins };
}

export function findPin(db: Db, addressKey: string, unit: string) {
  return db.pins.find((p) => p.addressKey === addressKey && p.unit === unit.toUpperCase());
}

export function unitInBuilding(b: Building, unit: string) {
  const n = unitNumber(unit);
  if (n === null || n < b.unitFrom || n > b.unitTo) return false;
  if (b.pattern === 'odd') return n % 2 === 1;
  if (b.pattern === 'even') return n % 2 === 0;
  return true;
}

/** Building whose unit range holds this unit, at the complex for this address. */
export function findBuilding(db: Db, addressKey: string, unit: string) {
  const ids = new Set(db.complexes.filter((c) => c.addressKey === addressKey).map((c) => c.id));
  return db.buildings.find((b) => ids.has(b.complexId) && unitInBuilding(b, unit));
}

export function centroid(pts: { latitude: number; longitude: number }[]) {
  const n = pts.length || 1;
  return {
    latitude: pts.reduce((s, p) => s + p.latitude, 0) / n,
    longitude: pts.reduce((s, p) => s + p.longitude, 0) / n,
  };
}
