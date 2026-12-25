import { Text, View } from 'react-native';
import type { UnitPattern } from '../lib/types';
import { Btn, Chip, Field, Label, Sheet, ui } from './ui';

export type BuildingDraft = { label: string; floors: string; unitFrom: string; unitTo: string; pattern: UnitPattern };

export function ComplexSheet(p: {
  complexName: string; setComplexName: (n: string) => void; nameLocked: boolean;
  corners: number; onUndoCorner: () => void;
  draft: BuildingDraft; setDraft: (d: BuildingDraft) => void;
  builtCount: number; onSave: () => void; onDone: () => void;
}) {
  const d = p.draft;
  const set = (k: keyof BuildingDraft) => (v: string) => p.setDraft({ ...d, [k]: v });
  const ok = p.corners >= 3 && d.label.trim() && /^\d+$/.test(d.unitFrom) && /^\d+$/.test(d.unitTo) && +d.unitTo >= +d.unitFrom;
  return (
    <Sheet>
      {p.nameLocked ? (
        <Text style={ui.h}>{p.complexName}{d.label ? ` · Building ${d.label}` : ''}</Text>
      ) : (
        <>
          <Text style={ui.h}>Map a complex</Text>
          <Label>Complex name</Label>
          <Field testID="complex-name" value={p.complexName} onChangeText={p.setComplexName} placeholder="e.g. Park Place Apartments" />
        </>
      )}
      <Text style={[ui.body, { marginVertical: 6 }]} testID="corner-count">
        {p.corners < 3 ? `Tap the map at each corner of the building (${p.corners} placed, need 3+).` : `${p.corners} corners placed. Tap again to add more.`}
        {p.builtCount ? `  ${p.builtCount} building${p.builtCount > 1 ? 's' : ''} saved.` : ''}
      </Text>
      <View style={ui.two}>
        <View style={{ flex: 1 }}><Label>Building label</Label><Field testID="b-label" value={d.label} onChangeText={(t) => set('label')(t.toUpperCase())} placeholder="C" autoCapitalize="characters" /></View>
        <View style={{ flex: 1 }}><Label>Floors</Label><Field testID="b-floors" value={d.floors} onChangeText={set('floors')} placeholder="3" keyboardType="number-pad" /></View>
      </View>
      <View style={ui.two}>
        <View style={{ flex: 1 }}><Label>First unit</Label><Field testID="b-from" value={d.unitFrom} onChangeText={set('unitFrom')} placeholder="301" keyboardType="number-pad" /></View>
        <View style={{ flex: 1 }}><Label>Last unit</Label><Field testID="b-to" value={d.unitTo} onChangeText={set('unitTo')} placeholder="316" keyboardType="number-pad" /></View>
      </View>
      <Label>Numbering</Label>
      <View style={ui.row}>
        {(['all', 'odd', 'even'] as UnitPattern[]).map((k) => (
          <Chip key={k} testID={'pattern-' + k} label={k === 'all' ? 'All units' : k === 'odd' ? 'Odd only' : 'Even only'} on={d.pattern === k} onPress={() => p.setDraft({ ...d, pattern: k })} />
        ))}
      </View>
      <View style={ui.two}>
        <Btn style={{ flex: 1 }} kind="secondary" label={p.corners ? 'Undo corner' : p.builtCount ? 'Done' : 'Cancel'} onPress={p.corners ? p.onUndoCorner : p.onDone} testID="complex-secondary" />
        <Btn style={{ flex: 2 }} label="Save building" disabled={!ok || !p.complexName.trim()} onPress={p.onSave} testID="save-building" />
      </View>
    </Sheet>
  );
}
