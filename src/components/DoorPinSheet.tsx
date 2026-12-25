import { Text, View } from 'react-native';
import { DOOR_TYPES, type DoorType } from '../lib/doorTypes';
import { Btn, Chip, Field, Label, Sheet, ui } from './ui';

export function DoorPinSheet(p: {
  unit: string; setUnit: (u: string) => void; unitLocked: boolean;
  doorType: DoorType; setDoorType: (t: DoorType) => void;
  note: string; setNote: (n: string) => void;
  saving: boolean; onSave: () => void; onCancel: () => void;
}) {
  return (
    <Sheet>
      <Text style={ui.h}>{p.unit ? `New door · Unit ${p.unit}` : 'New door'}</Text>
      <Text style={[ui.body, { marginTop: 4 }]}>Drag the pin onto the door, or tap the map where the door is.</Text>
      {!p.unitLocked && (
        <>
          <Label>Unit</Label>
          <Field testID="unit-input" value={p.unit} onChangeText={(t) => p.setUnit(t.toUpperCase())} placeholder="e.g. 2314" autoCapitalize="characters" />
        </>
      )}
      <Label>Door type</Label>
      <View style={ui.row}>
        {DOOR_TYPES.map((d) => (
          <Chip key={d.key} testID={'type-' + d.key} label={d.label} dot={d.color} on={p.doorType === d.key} onPress={() => p.setDoorType(d.key)} />
        ))}
      </View>
      <Label>Note</Label>
      <Field testID="note-input" value={p.note} onChangeText={p.setNote} placeholder="e.g. stairs left of the mailboxes" multiline />
      <View style={ui.two}>
        <Btn style={{ flex: 1 }} kind="secondary" label="Cancel" onPress={p.onCancel} testID="cancel-door" />
        <Btn style={{ flex: 2 }} label={p.saving ? 'Saving…' : 'Save door'} onPress={p.onSave} disabled={p.saving || !p.unit} testID="save-door" />
      </View>
    </Sheet>
  );
}
