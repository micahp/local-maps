import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import Map from '../map/Map';
import type { Camera } from '../map/types';
import { SearchBar } from '../components/SearchBar';
import { LayerSheet } from '../components/LayerSheet';
import { ResultCard } from '../components/ResultCard';
import { DoorPinSheet } from '../components/DoorPinSheet';
import { ComplexSheet, type BuildingDraft } from '../components/ComplexSheet';
import { distanceM, splitUnit } from '../lib/address';
import { geocode } from '../lib/geocode';
import { BRAND, INK, type DoorType } from '../lib/doorTypes';
import { findBuilding, findPin, loadDb, newId, saveDb, upsertPin, type Db } from '../lib/store';
import type { DoorPin, LatLng, MapType, Target } from '../lib/types';
import { useSimulation } from '../sim/useSimulation';
import { F } from '../lib/fonts';

type Mode = 'browse' | 'layers' | 'result' | 'addDoor' | 'complex';
const START: LatLng = { latitude: 33.0198, longitude: -96.6989 }; // Plano, TX
const CLOSE = 0.0016; // about one complex across the screen
const EMPTY_DRAFT: BuildingDraft = { label: '', floors: '', unitFrom: '', unitTo: '', pattern: 'all' };

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const [db, setDb] = useState<Db>({ pins: [], complexes: [], buildings: [] });
  const dbRef = useRef(db);
  useEffect(() => {
    dbRef.current = db;
  }, [db]);
  const loaded = useRef(false);
  const [mode, setMode] = useState<Mode>('browse');
  const beforeLayers = useRef<Mode>('browse'); // where the layer sheet returns to
  const [mapType, setMapType] = useState<MapType>('standard');
  const [showDoors, setShowDoors] = useState(true);
  const [showComplexes, setShowComplexes] = useState(true);
  const [camera, setCamera] = useState<Camera>({ center: START, delta: 0.03, key: 0 });
  const center = useRef<LatLng>(START);
  const [target, setTarget] = useState<Target | null>(null);
  const [selected, setSelected] = useState<DoorPin | null>(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  // door pin draft
  const [draftLoc, setDraftLoc] = useState<LatLng | null>(null);
  const [doorType, setDoorType] = useState<DoorType>('front');
  const [note, setNote] = useState('');
  const [unit, setUnit] = useState('');
  const [saving, setSaving] = useState(false);
  // complex draft
  const [complexId, setComplexId] = useState<string | null>(null);
  const [complexName, setComplexName] = useState('');
  const [corners, setCorners] = useState<LatLng[]>([]);
  const [bDraft, setBDraft] = useState<BuildingDraft>(EMPTY_DRAFT);
  const [builtCount, setBuiltCount] = useState(0);

  useEffect(() => {
    loadDb().then((d) => {
      setDb(d);
      loaded.current = true;
    });
  }, []);
  useEffect(() => {
    if (loaded.current) saveDb(db);
  }, [db]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const sim = useSimulation({
    setDb,
    onEvent: useCallback((text: string) => setToast(text), []),
    onFit: useCallback((pts: LatLng[]) => {
      const lats = pts.map((p) => p.latitude), lngs = pts.map((p) => p.longitude);
      const c = { latitude: (Math.min(...lats) + Math.max(...lats)) / 2, longitude: (Math.min(...lngs) + Math.max(...lngs)) / 2 };
      const span = Math.max(Math.max(...lngs) - Math.min(...lngs), (Math.max(...lats) - Math.min(...lats)) * 0.6);
      setCamera((cam) => ({ center: c, delta: Math.max(span * 1.25, 0.0012), key: cam.key + 1 }));
    }, []),
    onDone: useCallback((t: Target) => {
      setSelected(null);
      setTarget(t);
      // Show the looked-up unit's door above the result card, as a search does, instead of under it.
      const pin = t.unit ? findPin(dbRef.current, t.addressKey, t.unit) : undefined;
      if (pin) setCamera((cam) => ({ center: { latitude: pin.location.latitude - CLOSE * 0.28, longitude: pin.location.longitude }, delta: CLOSE, key: cam.key + 1 }));
      setMode('result');
    }, []),
  });

  function toggleDemo(on: boolean) {
    if (!on) return sim.stop();
    if (!target) return;
    setMode('browse');
    setSelected(null);
    setMapType((m) => (m === 'standard' || m === 'terrain' ? 'satellite' : m));
    setShowDoors(true);
    setShowComplexes(true);
    fly(target.location, CLOSE * 2.2);
    sim.start(target);
  }

  const fly = useCallback((c: LatLng, delta = CLOSE, liftForSheet = false, lift = 0.28) => {
    // Put the point in the upper part of the screen when a tall sheet covers the bottom.
    const shifted = liftForSheet ? { latitude: c.latitude - delta * lift, longitude: c.longitude } : c;
    setCamera((cam) => ({ center: shifted, delta, key: cam.key + 1 }));
  }, []);

  async function onSearch(q: string) {
    const { street, unit: u } = splitUnit(q);
    setBusy(true);
    try {
      const hit = await geocode(street);
      if (!hit) {
        setToast("Couldn't find that address. Add the city and state or ZIP.");
        return;
      }
      const t: Target = { addressKey: hit.addressKey, label: hit.matched, unit: u, location: hit.location, source: hit.source };
      setTarget(t);
      const pin = u ? findPin(db, t.addressKey, u) : undefined;
      setSelected(pin ?? null);
      fly(pin?.location ?? hit.location, CLOSE, true);
      if (pin) setMapType('satellite');
      setMode('result');
    } catch (e: any) {
      setToast(e?.message ?? 'Search failed');
    } finally {
      setBusy(false);
    }
  }

  function startAddDoor() {
    if (!target) {
      setToast('Look up the address first, then add its door.');
      return;
    }
    const existing = target.unit ? findPin(db, target.addressKey, target.unit) : undefined;
    const start = existing?.location ?? { latitude: target.location.latitude + 0.00012, longitude: target.location.longitude };
    setDraftLoc(start);
    setDoorType(existing?.doorType ?? 'front');
    setNote(existing?.note ?? '');
    setUnit(target.unit);
    setMapType((m) => (m === 'standard' || m === 'terrain' ? 'satellite' : m));
    fly(start, CLOSE * 0.6, true);
    setMode('addDoor');
  }

  async function saveDoor() {
    if (!target || !draftLoc || !unit) return;
    setSaving(true);
    let gps: DoorPin['gps'] = null;
    try {
      // GPS only proves the driver was nearby. It never places the pin.
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.granted) {
        const pos = await Promise.race([
          Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
          new Promise<null>((r) => setTimeout(() => r(null), 6000)),
        ]);
        if (pos) {
          const point = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          gps = { point, accuracyM: pos.coords.accuracy ?? null, distanceM: distanceM(point, draftLoc) };
        }
      }
    } catch {
      gps = null;
    }
    const b = findBuilding(db, target.addressKey, unit);
    const next = upsertPin(db, { addressKey: target.addressKey, unit, location: draftLoc, doorType, note: note.trim(), buildingId: b?.id, gps });
    setDb(next);
    const pin = findPin(next, target.addressKey, unit)!;
    setTarget({ ...target, unit });
    setSelected(pin);
    setDraftLoc(null);
    setSaving(false);
    setMode('result');
    setToast(gps && gps.distanceM > 150 ? `Door saved. You were ${Math.round(gps.distanceM)} m away, so it shows as unconfirmed.` : 'Door saved.');
  }

  function startComplex() {
    if (!target) {
      setToast('Look up the complex address first.');
      return;
    }
    const existing = db.complexes.find((c) => c.addressKey === target.addressKey);
    setComplexId(existing?.id ?? null);
    setComplexName(existing?.name ?? '');
    setCorners([]);
    setBDraft(EMPTY_DRAFT);
    setBuiltCount(existing ? db.buildings.filter((b) => b.complexId === existing.id).length : 0);
    setMapType((m) => (m === 'standard' || m === 'terrain' ? 'satellite' : m));
    fly(target.location, CLOSE, true, 0.34);
    setMode('complex');
  }

  function saveBuilding() {
    if (!target) return;
    const now = new Date().toISOString();
    let id = complexId;
    let complexes = db.complexes;
    if (!id) {
      id = newId();
      complexes = [...complexes, { id, name: complexName.trim(), addressKey: target.addressKey, createdAt: now }];
      setComplexId(id);
    }
    const building = {
      id: newId(), complexId: id, label: bDraft.label.trim(), outline: corners, unitFrom: +bDraft.unitFrom, unitTo: +bDraft.unitTo,
      pattern: bDraft.pattern, floors: bDraft.floors ? +bDraft.floors : null, createdAt: now,
    };
    setDb({ ...db, complexes, buildings: [...db.buildings, building] });
    setCorners([]);
    setBDraft(EMPTY_DRAFT);
    setBuiltCount((n) => n + 1);
    setToast(`Building ${building.label} saved. Tap the corners of the next building, or tap Done.`);
  }

  function onMapPress(p: LatLng) {
    if (mode === 'addDoor') setDraftLoc(p);
    else if (mode === 'complex') setCorners((c) => [...c, p]);
  }

  function onPinPress(pin: DoorPin) {
    if (mode === 'addDoor' || mode === 'complex') return;
    setSelected(pin);
    setTarget({ addressKey: pin.addressKey, label: pin.addressKey, unit: pin.unit, location: pin.location, source: 'census' });
    fly(pin.location, CLOSE, true);
    setMode('result');
  }

  const building = target?.unit ? findBuilding(db, target.addressKey, target.unit) : undefined;
  // The saved door for the looked-up unit always wins, so the card never says "no door" when one exists.
  const shownPin = (target?.unit ? findPin(db, target.addressKey, target.unit) : undefined) ?? selected ?? undefined;
  const top = insets.top + 10;

  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Map
        camera={camera}
        mapType={mapType}
        showDoors={showDoors}
        showComplexes={showComplexes}
        pins={db.pins}
        buildings={db.buildings}
        highlightPinId={mode === 'result' ? shownPin?.id : null}
        highlightBuildingId={mode === 'result' ? building?.id : null}
        target={mode === 'result' && !shownPin ? target?.location : null}
        draftPin={mode === 'addDoor' && draftLoc ? { location: draftLoc, doorType } : null}
        onDraftMove={setDraftLoc}
        draftOutline={mode === 'complex' ? corners : null}
        onMapPress={onMapPress}
        onPinPress={onPinPress}
        onCenterChange={(c) => (center.current = c)}
      />
      <View style={{ position: 'absolute', top, left: 0, right: 0 }} pointerEvents="box-none">
        <SearchBar busy={busy} onSearch={onSearch} onLayers={() => {
          if (mode === 'layers') return setMode(beforeLayers.current);
          beforeLayers.current = mode;
          setMode('layers');
        }} />
      </View>
      {(mode === 'addDoor' || mode === 'complex') && (
        <View style={[s.hint, { top: top + 58 }]} pointerEvents="none">
          <Text style={s.hintText}>
            {mode === 'addDoor' ? 'Drag the pin onto the door, or tap the door on the map. Zoom in for the exact spot.' : 'Tap each corner of one building on the satellite view.'}
          </Text>
        </View>
      )}
      {toast && (
        <View style={[s.toast, { top: top + 58 }]} pointerEvents="none" testID="toast">
          <Text style={s.toastText}>{toast}</Text>
        </View>
      )}
      {mode === 'browse' && (
        <View style={[s.fabs, { bottom: insets.bottom + 20 }]}>
          <Pressable testID="fab-add-door" accessibilityRole="button" accessibilityLabel="Add door" style={[s.fab, s.fabPri]} onPress={startAddDoor}>
            <Text style={[s.fabText, { color: '#fff' }]}>+ Add door</Text>
          </Pressable>
          <Pressable testID="fab-map-complex" accessibilityRole="button" accessibilityLabel="Map complex" style={s.fab} onPress={startComplex}>
            <Text style={s.fabText}>Map complex</Text>
          </Pressable>
        </View>
      )}
      {mode === 'layers' && (
        <LayerSheet
          mapType={mapType} setMapType={setMapType}
          showDoors={showDoors} setShowDoors={setShowDoors}
          showComplexes={showComplexes} setShowComplexes={setShowComplexes}
          onClose={() => setMode(beforeLayers.current)}
          demo={{
            running: sim.running,
            canRun: !!target,
            hasData: db.pins.some((x) => x.simulated) || db.buildings.some((x) => x.simulated),
            onToggle: toggleDemo,
            onClear: sim.clear,
          }}
        />
      )}
      {mode === 'result' && target && (
        <ResultCard
          target={target}
          pin={shownPin}
          building={building}
          onAddDoor={startAddDoor}
          onMapComplex={startComplex}
          onClose={() => {
            setMode('browse');
            setSelected(null);
          }}
        />
      )}
      {mode === 'addDoor' && (
        <DoorPinSheet
          unit={unit} setUnit={setUnit} unitLocked={!!target?.unit}
          doorType={doorType} setDoorType={setDoorType}
          note={note} setNote={setNote}
          saving={saving} onSave={saveDoor}
          onCancel={() => { setDraftLoc(null); setMode('result'); }}
        />
      )}
      {mode === 'complex' && (
        <ComplexSheet
          complexName={complexName} setComplexName={setComplexName} nameLocked={!!complexId}
          corners={corners.length} onUndoCorner={() => setCorners((c) => c.slice(0, -1))}
          draft={bDraft} setDraft={setBDraft}
          builtCount={builtCount} onSave={saveBuilding}
          onDone={() => setMode('result')}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#dfe3e8' },
  hint: { position: 'absolute', left: 14, right: 14, backgroundColor: 'rgba(11,11,16,0.82)', borderRadius: 12, padding: 10 },
  hintText: { color: '#fff', fontSize: 14, fontFamily: F.semi },
  toast: { position: 'absolute', left: 14, right: 14, backgroundColor: INK, borderRadius: 12, padding: 11 },
  toastText: { color: '#fff', fontSize: 13, fontFamily: F.semi },
  fabs: { position: 'absolute', right: 14, gap: 10, alignItems: 'flex-end' },
  fab: { backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, elevation: 6 },
  fabPri: { backgroundColor: BRAND },
  fabText: { fontFamily: F.black, fontSize: 14, color: INK },
});
