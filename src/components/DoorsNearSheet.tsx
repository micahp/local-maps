import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { doorColor, doorLabel, INK, MUTED } from '../lib/doorTypes';
import { F } from '../lib/fonts';
import type { DoorPin } from '../lib/types';
import { Btn, Sheet, ui } from './ui';

const fmt = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1609.34).toFixed(1)} mi`);

export function DoorsNearSheet({ rows, fromMe, onOpen, onNavigate, onClose }: {
  rows: { pin: DoorPin; distanceM: number }[]; fromMe: boolean;
  onOpen: (pin: DoorPin) => void; onNavigate: (pin: DoorPin) => void; onClose: () => void;
}) {
  return (
    <Sheet>
      <Text style={ui.h}>Doors near {fromMe ? 'you' : 'the map center'}</Text>
      {rows.length === 0 ? <Text style={[ui.body, { marginVertical: 8 }]}>No saved doors yet. Stand at a door and tap Door here.</Text> : null}
      <ScrollView style={{ maxHeight: 300 }}>
        {rows.slice(0, 20).map(({ pin, distanceM }) => (
          <Pressable key={pin.id} style={s.row} onPress={() => onOpen(pin)} testID={'near-' + pin.unit}>
            <View style={[s.dot, { backgroundColor: doorColor(pin.doorType) }]} />
            <View style={{ flex: 1 }}>
              <Text style={s.unit}>Unit {pin.unit} · {fmt(distanceM)}</Text>
              <Text style={s.addr} numberOfLines={1}>{doorLabel(pin.doorType)} door · {pin.addressKey}</Text>
            </View>
            <Btn label="Go" style={s.go} onPress={() => onNavigate(pin)} testID={'near-go-' + pin.unit} />
          </Pressable>
        ))}
      </ScrollView>
      <Btn kind="secondary" label="Close" onPress={onClose} testID="near-close" />
    </Sheet>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#eef0f2' },
  dot: { width: 14, height: 14, borderRadius: 7 },
  unit: { fontFamily: F.black, fontSize: 15, color: INK },
  addr: { fontFamily: F.semi, fontSize: 12, color: MUTED },
  go: { marginTop: 0, paddingHorizontal: 18, paddingVertical: 9 },
});
