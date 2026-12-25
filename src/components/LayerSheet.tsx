import { Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { BRAND, INK } from '../lib/doorTypes';
import type { MapType } from '../lib/types';
import { Btn, Sheet, ui } from './ui';
import { F } from '../lib/fonts';

const BASES: { key: MapType; label: string; colors: [string, string] }[] = [
  { key: 'standard', label: 'Standard', colors: ['#eef1ea', '#ffffff'] },
  { key: 'satellite', label: 'Satellite', colors: ['#3a4733', '#8d8f8a'] },
  { key: 'hybrid', label: 'Hybrid', colors: ['#3a4733', '#e9e9e9'] },
  { key: 'terrain', label: Platform.OS === 'ios' ? 'Muted' : 'Terrain', colors: ['#dfe6cf', '#b9c59a'] },
];

export function LayerSheet(p: {
  mapType: MapType; setMapType: (t: MapType) => void;
  showDoors: boolean; setShowDoors: (v: boolean) => void;
  showComplexes: boolean; setShowComplexes: (v: boolean) => void;
  onClose: () => void;
  demo: { running: boolean; canRun: boolean; hasData: boolean; onToggle: (on: boolean) => void; onClear: () => void };
}) {
  return (
    <Sheet>
      <Text style={ui.h}>Map layers</Text>
      <Text style={ui.label}>Base map</Text>
      <View style={s.seg}>
        {BASES.map((b) => (
          <Pressable key={b.key} testID={'base-' + b.key} accessibilityRole="button" accessibilityLabel={b.label} onPress={() => p.setMapType(b.key)} style={[s.tile, p.mapType === b.key && s.tileOn]}>
            <View style={[s.sw, { backgroundColor: b.colors[0] }]}><View style={[s.swHalf, { backgroundColor: b.colors[1] }]} /></View>
            <Text style={s.tileText}>{b.label}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={ui.label}>Overlays</Text>
      <Row label="Doors" testID="toggle-doors" value={p.showDoors} onChange={p.setShowDoors} />
      <Row label="Complexes" testID="toggle-complexes" value={p.showComplexes} onChange={p.setShowComplexes} />
      <Row label="Best guesses (v0.2)" value={false} disabled />
      <Text style={ui.label}>Demo</Text>
      <Row label={p.demo.canRun ? 'Simulate 4 drivers here' : 'Simulate 4 drivers (look up an address first)'} testID="toggle-demo" value={p.demo.running} onChange={p.demo.onToggle} disabled={!p.demo.canRun && !p.demo.running} />
      {p.demo.hasData && !p.demo.running ? <Btn label="Clear simulated data" kind="secondary" onPress={p.demo.onClear} testID="demo-clear" /> : null}
      <Btn label="Done" kind="secondary" onPress={p.onClose} testID="layers-done" />
    </Sheet>
  );
}

function Row({ label, value, onChange, disabled, testID }: { label: string; value: boolean; onChange?: (v: boolean) => void; disabled?: boolean; testID?: string }) {
  return (
    <View style={s.row}>
      <Text style={[s.rowText, disabled && { color: '#9aa2ad' }]}>{label}</Text>
      <Switch testID={testID} value={value} onValueChange={onChange} disabled={disabled} trackColor={{ true: BRAND, false: '#cfd3d8' }} thumbColor="#fff" />
    </View>
  );
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', gap: 6 },
  tile: { flex: 1, borderWidth: 1.5, borderColor: '#e4e6ea', borderRadius: 10, padding: 5, alignItems: 'center' },
  tileOn: { borderColor: BRAND, backgroundColor: '#fff3ee' },
  sw: { width: '100%', height: 30, borderRadius: 7, overflow: 'hidden', marginBottom: 4 },
  swHalf: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '40%', opacity: 0.8 },
  tileText: { fontSize: 12, fontFamily: F.semi, color: INK },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: 1, borderTopColor: '#eef0f2' },
  rowText: { fontSize: 14, fontFamily: F.semi, color: INK },
});
