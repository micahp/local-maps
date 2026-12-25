import { Linking, Text, View } from 'react-native';
import { doorColor, doorLabel } from '../lib/doorTypes';
import type { Building, DoorPin, Target } from '../lib/types';
import { Btn, Sheet, ui } from './ui';

export function navigateTo(lat: number, lng: number, app: 'google' | 'waze') {
  const url =
    app === 'waze'
      ? `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`
      : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
  Linking.openURL(url);
}

export function ResultCard({ target, pin, building, onAddDoor, onMapComplex, onClose }: {
  target: Target; pin?: DoorPin; building?: Building;
  onAddDoor: () => void; onMapComplex: () => void; onClose: () => void;
}) {
  const unit = target.unit || pin?.unit;
  const dest = pin?.location ?? target.location;
  return (
    <Sheet>
      <Text style={ui.h} testID="result-title">
        {unit ? `Unit ${unit}` : 'No unit given'}
        {building ? ` · Building ${building.label}` : ''}
      </Text>
      <Text style={ui.sub} numberOfLines={2}>{target.label}</Text>
      {pin ? (
        <>
          <View style={[ui.row, { marginBottom: 6 }]}>
            <Text style={[ui.pill, { color: doorColor(pin.doorType) }]}>● {doorLabel(pin.doorType)} door</Text>
            <Text style={ui.pill}>Confirmed {pin.confirmations}×</Text>
            {pin.gps ? <Text style={ui.pill}>Saved {Math.round(pin.gps.distanceM)} m from the door</Text> : null}
            {pin.simulated ? <Text style={[ui.pill, { backgroundColor: '#fff3ee', color: '#c2410c' }]}>Simulated</Text> : null}
            {pin.lastBy ? <Text style={ui.pill}>Last: {pin.lastBy}</Text> : null}
          </View>
          {pin.note ? <Text style={[ui.field, ui.body]}>“{pin.note}”</Text> : null}
        </>
      ) : (
        <Text style={[ui.body, { marginBottom: 6 }]}>
          {unit ? `No door saved for unit ${unit} yet.` : 'Add the unit to look up its door.'}
          {building ? ` Building ${building.label} holds units ${building.unitFrom}–${building.unitTo}.` : ''}
        </Text>
      )}
      <View style={ui.two}>
        <Btn style={{ flex: 1 }} label={pin ? 'Navigate' : 'Add door'} testID={pin ? 'navigate' : 'add-door'} onPress={pin ? () => navigateTo(dest.latitude, dest.longitude, 'google') : onAddDoor} />
        <Btn style={{ flex: 1 }} kind="secondary" label={pin ? 'Fix this door' : 'Map complex'} testID={pin ? 'fix-door' : 'map-complex'} onPress={pin ? onAddDoor : onMapComplex} />
      </View>
      {pin ? (
        <View style={ui.two}>
          <Btn style={{ flex: 1 }} kind="secondary" label="Waze" onPress={() => navigateTo(dest.latitude, dest.longitude, 'waze')} />
          <Btn style={{ flex: 1 }} kind="secondary" label="Close" onPress={onClose} testID="result-close" />
        </View>
      ) : (
        <Btn kind="secondary" label="Close" onPress={onClose} testID="result-close" />
      )}
    </Sheet>
  );
}
