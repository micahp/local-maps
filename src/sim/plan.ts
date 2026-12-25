// Builds a timeline of what several simulated drivers do at one complex.
import { unitNumber } from '../lib/address';
import type { DoorType } from '../lib/doorTypes';
import type { LatLng } from '../lib/types';
import { fromXY, toXY, type Footprint } from './footprints';

export const DRIVERS = ['Sim driver 1', 'Sim driver 2', 'Sim driver 3', 'Sim driver 4'];

export type SimBuilding = { key: string; label: string; outline: LatLng[]; unitFrom: number; unitTo: number; floors: number };
export type SimEvent =
  | { kind: 'mapBuilding'; driver: string; building: SimBuilding }
  | { kind: 'addDoor'; driver: string; unit: string; location: LatLng; doorType: DoorType; note: string; buildingKey: string }
  | { kind: 'confirm'; driver: string; unit: string }
  | { kind: 'move'; driver: string; unit: string; location: LatLng; note: string };

const LETTERS = 'ABCDEFGHJK';
const TYPES: DoorType[] = ['front', 'breezeway', 'stairwell', 'front', 'side', 'breezeway', 'stairwell', 'back'];

// Seeded random so the same complex always plays the same way (and the video can be re-shot).
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

function centroidXY(pts: { x: number; y: number }[]) {
  return { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length };
}

/** Points on the building's outer edges, nudged 1.5 m outside, where outdoor doors usually are. */
function doorSpots(outline: LatLng[], ref: LatLng, count: number) {
  const xy = outline.map((p) => toXY(p, ref));
  const c = centroidXY(xy);
  const edges = xy.map((a, i) => ({ a, b: xy[(i + 1) % xy.length] }))
    .map((e) => ({ ...e, len: Math.hypot(e.b.x - e.a.x, e.b.y - e.a.y) }))
    .sort((p, q) => q.len - p.len)
    .slice(0, 2);
  const spots: LatLng[] = [];
  for (let k = 0; spots.length < count; k++) {
    const e = edges[k % edges.length];
    const t = (Math.floor(k / edges.length) + 1) / (Math.ceil(count / edges.length) + 1);
    const px = e.a.x + (e.b.x - e.a.x) * t, py = e.a.y + (e.b.y - e.a.y) * t;
    const dx = px - c.x, dy = py - c.y, d = Math.hypot(dx, dy) || 1;
    spots.push(fromXY(px + (dx / d) * 1.5, py + (dy / d) * 1.5, ref));
  }
  return spots;
}

export function planSimulation(center: LatLng, footprints: Footprint[], targetUnit: string): { buildings: SimBuilding[]; events: SimEvent[] } {
  const r = rng(Math.round(center.latitude * 1e5) ^ Math.round(center.longitude * 1e5));
  const near = [...footprints]
    .map((f) => ({ f, d: Math.hypot(...Object.values(centroidXY(f.outline.map((p) => toXY(p, center))))) }))
    .sort((a, b) => a.d - b.d)
    .slice(0, 6)
    .map((x) => x.f);
  const tn = unitNumber(targetUnit);
  const targetBlock = tn ? Math.floor(tn / 100) : 1;
  // The building nearest the address holds the looked-up unit's hundred-block; the rest get their own.
  const blocks = [targetBlock, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].filter((b) => b !== targetBlock)];
  const buildings: SimBuilding[] = near.map((f, i) => ({
    key: f.id, label: LETTERS[i], outline: f.outline, unitFrom: blocks[i] * 100 + 1,
    unitTo: blocks[i] * 100 + (i === 0 && tn ? Math.max(24, (tn % 100) + 4) : 24), floors: 3,
  }));
  const events: SimEvent[] = [];
  const d = (i: number) => DRIVERS[i % DRIVERS.length];
  const doors: { unit: string; location: LatLng; buildingKey: string; by: number }[] = [];
  buildings.forEach((b, i) => {
    events.push({ kind: 'mapBuilding', driver: d(i), building: b });
    const spots = doorSpots(b.outline, center, 3);
    spots.forEach((loc, k) => {
      const unit = String(b.unitFrom + Math.floor(r() * 23));
      if (doors.some((x) => x.unit === unit)) return;
      const by = (i + k + 1) % DRIVERS.length;
      doors.push({ unit, location: loc, buildingKey: b.key, by });
      events.push({ kind: 'addDoor', driver: d(by), unit, location: loc, doorType: TYPES[(i * 3 + k) % TYPES.length], note: k === 0 ? `Building ${b.label}, by the mailboxes` : '', buildingKey: b.key });
    });
  });
  // Other drivers confirm about half of the doors.
  doors.forEach((x, i) => { if (i % 2 === 0) events.push({ kind: 'confirm', driver: d(x.by + 1), unit: x.unit }); });
  // One door was put on the wrong side; another driver moves it.
  if (doors[1] && buildings[0]) {
    const spot = doorSpots(buildings[0].outline, center, 6)[4];
    events.push({ kind: 'move', driver: d(doors[1].by + 2), unit: doors[1].unit, location: spot, note: 'Door is around the side, not by the lot' });
  }
  // The looked-up unit gets a door and two confirmations, so the final lookup finds a confirmed door.
  if (targetUnit && buildings[0]) {
    const spot = doorSpots(buildings[0].outline, center, 5)[2];
    events.push({ kind: 'addDoor', driver: d(0), unit: targetUnit, location: spot, doorType: 'stairwell', note: 'Stairs at the end of the building, second floor', buildingKey: buildings[0].key });
    events.push({ kind: 'confirm', driver: d(2), unit: targetUnit });
    events.push({ kind: 'confirm', driver: d(3), unit: targetUnit });
  }
  return { buildings, events };
}

/** Used only when the outline service can't be reached: plain rectangles, clearly simulated. */
export function fallbackFootprints(center: LatLng): Footprint[] {
  const rect = (cx: number, cy: number, w: number, h: number, id: string): Footprint => ({
    id, kind: 'simulated', outline: [fromXY(cx - w / 2, cy - h / 2, center), fromXY(cx + w / 2, cy - h / 2, center), fromXY(cx + w / 2, cy + h / 2, center), fromXY(cx - w / 2, cy + h / 2, center)],
  });
  return [rect(0, 30, 70, 18, 'f1'), rect(0, -25, 70, 18, 'f2'), rect(70, 30, 18, 60, 'f3'), rect(-70, 0, 18, 60, 'f4')];
}
