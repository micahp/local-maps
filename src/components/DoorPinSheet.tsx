import { useState } from 'react';
import { ActivityIndicator, Keyboard, Pressable, Text, View } from 'react-native';
import { DOOR_TYPES, type DoorType } from '../lib/doorTypes';
import { Btn, Chip, Field, Label, Sheet, ui } from './ui';

export function DoorPinSheet(p: {
  unit: string; setUnit: (u: string) => void; unitLocked: boolean;
  doorType: DoorType; setDoorType: (t: DoorType) => void;
  note: string; setNote: (n: string) => void;
  saving: boolean; onSave: () => void; onCancel: () => void;
  address?: { label: string; from: string } | null; onChangeAddress?: (text: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [addrText, setAddrText] = useState('');
  const [looking, setLooking] = useState(false);
  const FROM: Record<string, string> = { saved: 'from a door saved here', openstreetmap: 'from OpenStreetMap', phone: "from your phone's map", typed: 'you typed it' };
  return (
    <Sheet>
      <Text style={ui.h}>{p.unit ? `New door · Unit ${p.unit}` : 'New door'}</Text>
      <Text style={[ui.body, { marginTop: 4 }]}>Drag the pin onto the door, or tap the map where the door is.</Text>
      {p.address && (
        <>
          <Label>Address</Label>
          {editing ? (
            <Field
              testID="address-input"
              value={addrText}
              onChangeText={setAddrText}
              placeholder="e.g. 1000 E Yager Ln, Austin, TX 78753"
              returnKeyType="done"
              autoFocus
              onSubmitEditing={async () => {
                if (!addrText.trim() || !p.onChangeAddress) return setEditing(false);
                setLooking(true);
                await p.onChangeAddress(addrText.trim());
                setLooking(false);
                setEditing(false);
              }}
            />
          ) : (
            <Pressable testID="address-change" onPress={() => { setAddrText(''); setEditing(true); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={[ui.body, { flex: 1 }]} numberOfLines={2} testID="address-label">{p.address.label}  <Text style={{ color: '#8a9099' }}>({FROM[p.address.from] ?? p.address.from})</Text></Text>
              <Text style={[ui.pill, { color: '#c2410c' }]}>Change</Text>
            </Pressable>
          )}
          {looking ? <ActivityIndicator style={{ marginTop: 6 }} /> : null}
        </>
      )}
      {!p.unitLocked && (
        <>
          <Label>Unit</Label>
          <Field testID="unit-input" value={p.unit} onChangeText={(t) => p.setUnit(t.toUpperCase())} placeholder="e.g. 2314" autoCapitalize="characters" returnKeyType="done" onSubmitEditing={() => Keyboard.dismiss()} />
        </>
      )}
      <Label>Door type</Label>
      <View style={ui.row}>
        {DOOR_TYPES.map((d) => (
          <Chip key={d.key} testID={'type-' + d.key} label={d.label} dot={d.color} on={p.doorType === d.key} onPress={() => p.setDoorType(d.key)} />
        ))}
      </View>
      <Label>Note</Label>
      <Field
        testID="note-input"
        value={p.note}
        onChangeText={(t) => p.setNote(t.replace(/\n/g, ' '))}
        placeholder="e.g. stairs left of the mailboxes"
        multiline
        maxLength={280}
        returnKeyType="done"
        submitBehavior="blurAndSubmit"
        onSubmitEditing={() => Keyboard.dismiss()}
        style={{ minHeight: 44, maxHeight: 110 }}
      />
      <View style={ui.two}>
        <Btn style={{ flex: 1 }} kind="secondary" label="Cancel" onPress={p.onCancel} testID="cancel-door" />
        <Btn style={{ flex: 2 }} label={p.saving ? 'Saving…' : 'Save door'} onPress={p.onSave} disabled={p.saving || !p.unit} testID="save-door" />
      </View>
    </Sheet>
  );
}
