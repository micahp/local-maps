import { Text, View } from 'react-native';
import { doorColor, doorLabel } from '../lib/doorTypes';
import type { DoorPin } from '../lib/types';
import { Btn, Sheet, ui } from './ui';

/** Shown when you come back to the app within 60 m of the door you navigated to. */
export function ArrivedSheet({ pin, distanceM, onConfirm, onMoveHere, onDrag, onDismiss }: {
  pin: DoorPin; distanceM: number;
  onConfirm: () => void; onMoveHere: () => void; onDrag: () => void; onDismiss: () => void;
}) {
  return (
    <Sheet>
      <Text style={ui.h} testID="arrived-title">You're at unit {pin.unit}</Text>
      <Text style={ui.sub}>The saved door is {Math.round(distanceM)} m from you.</Text>
      <View style={[ui.row, { marginBottom: 6 }]}>
        <Text style={[ui.pill, { color: doorColor(pin.doorType) }]}>● {doorLabel(pin.doorType)} door</Text>
        <Text style={ui.pill}>Confirmed {pin.confirmations}×</Text>
      </View>
      {pin.note ? <Text style={[ui.field, ui.body]}>“{pin.note}”</Text> : null}
      <Btn label="This is the door" testID="arrived-confirm" onPress={onConfirm} />
      <View style={ui.two}>
        <Btn style={{ flex: 1 }} kind="secondary" label="Door is where I'm standing" testID="arrived-move" onPress={onMoveHere} />
        <Btn style={{ flex: 1 }} kind="secondary" label="Let me drag it" testID="arrived-drag" onPress={onDrag} />
      </View>
      <Btn kind="secondary" label="Not there yet" testID="arrived-dismiss" onPress={onDismiss} />
    </Sheet>
  );
}
