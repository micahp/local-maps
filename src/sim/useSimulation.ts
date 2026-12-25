// Plays the planned timeline into the real store, one driver action at a time, so the map fills in live.
import { useCallback, useRef, useState } from 'react';
import { newId, type Db } from '../lib/store';
import type { DoorPin, LatLng, Target } from '../lib/types';
import { fetchFootprints } from './footprints';
import { fallbackFootprints, planSimulation, type SimEvent } from './plan';

type Opts = {
  setDb: (fn: (db: Db) => Db) => void;
  onEvent: (text: string, at?: LatLng) => void;
  onDone: (target: Target) => void;
  onFit: (points: LatLng[]) => void;
  stepMs?: number;
};

export function useSimulation({ setDb, onEvent, onDone, onFit, stepMs = 1100 }: Opts) {
  const [running, setRunning] = useState(false);
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current++;
    setRunning(false);
  }, []);

  const removeSimulated = useCallback(() => {
    setDb((db) => ({
      pins: db.pins.filter((p) => !p.simulated),
      buildings: db.buildings.filter((b) => !b.simulated),
      complexes: db.complexes.filter((c) => !c.simulated),
    }));
  }, [setDb]);

  const clear = useCallback(() => {
    stop();
    removeSimulated();
  }, [stop, removeSimulated]);

  const start = useCallback(async (target: Target) => {
    const me = ++run.current;
    setRunning(true);
    removeSimulated();
    onEvent('Loading the building outlines from OpenStreetMap…');
    let footprints;
    try {
      footprints = await fetchFootprints(target.location);
      if (!footprints.length) throw new Error('none');
    } catch {
      footprints = fallbackFootprints(target.location);
      onEvent("Couldn't load real building outlines, so the demo uses plain rectangles.");
    }
    if (run.current !== me) return;
    const { buildings, events } = planSimulation(target.location, footprints, target.unit);
    onFit([target.location, ...buildings.flatMap((b) => b.outline)]);
    const complexId = 'sim-' + newId();
    setDb((db) => ({ ...db, complexes: [...db.complexes, { id: complexId, name: 'Simulated complex', addressKey: target.addressKey, createdAt: new Date().toISOString(), simulated: true }] }));
    for (const e of events) {
      await new Promise((r) => setTimeout(r, stepMs));
      if (run.current !== me) return;
      apply(e, target, complexId);
    }
    setRunning(false);
    onEvent(`Demo done: ${events.length} actions by 4 simulated drivers.`);
    onDone(target);
  }, [removeSimulated, onEvent, onDone, onFit, setDb, stepMs]);

  function apply(e: SimEvent, target: Target, complexId: string) {
    const now = new Date().toISOString();
    if (e.kind === 'mapBuilding') {
      const b = e.building;
      setDb((db) => ({ ...db, buildings: [...db.buildings, { id: 'sim-' + b.key, complexId, label: b.label, outline: b.outline, unitFrom: b.unitFrom, unitTo: b.unitTo, pattern: 'all', floors: b.floors, createdAt: now, simulated: true }] }));
      onEvent(`${e.driver} mapped Building ${b.label}, units ${b.unitFrom}–${b.unitTo}`, b.outline[0]);
    } else if (e.kind === 'addDoor') {
      const pin: DoorPin = {
        id: 'sim-' + newId(), addressKey: target.addressKey, unit: e.unit, location: e.location, doorType: e.doorType, note: e.note,
        buildingId: 'sim-' + e.buildingKey, confirmations: 1, gps: null, createdAt: now, updatedAt: now, simulated: true, lastBy: e.driver,
      };
      setDb((db) => ({ ...db, pins: [...db.pins.filter((p) => !(p.addressKey === pin.addressKey && p.unit === pin.unit)), pin] }));
      onEvent(`${e.driver} added the ${e.doorType} door for unit ${e.unit}`, e.location);
    } else if (e.kind === 'confirm') {
      setDb((db) => ({ ...db, pins: db.pins.map((p) => (p.addressKey === target.addressKey && p.unit === e.unit ? { ...p, confirmations: p.confirmations + 1, lastBy: e.driver, updatedAt: now } : p)) }));
      onEvent(`${e.driver} confirmed unit ${e.unit}'s door`);
    } else {
      setDb((db) => ({ ...db, pins: db.pins.map((p) => (p.addressKey === target.addressKey && p.unit === e.unit ? { ...p, location: e.location, note: e.note, confirmations: 1, lastBy: e.driver, updatedAt: now } : p)) }));
      onEvent(`${e.driver} moved unit ${e.unit}'s door: "${e.note}"`, e.location);
    }
  }

  return { running, start, stop, clear };
}
