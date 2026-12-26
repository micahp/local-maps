import { Text, View } from 'react-native';
import { doorColor, doorLabel } from '../lib/doorTypes';
import { navApps, type NavApp } from '../lib/navigate';
import type { Building, DoorPin, Target } from '../lib/types';
import { Btn, Sheet, ui } from './ui';

const fmtDist = (m: number) => (m < 1000 ? `${Math.round(m)} m away` : `${(m / 1609.34).toFixed(1)} mi away`);

export function ResultCard({ target, pin, building, distanceM, doneByMe, onNavigate, onConfirm, onAddDoor, onMapComplex, onClose }: {
  target: Target; pin?: DoorPin; building?: Building; distanceM: number | null; doneByMe?: boolean;
  onNavigate: (app: NavApp) => void; onConfirm: () => void;
  onAddDoor: () => void; onMapComplex: () => void; onClose: () => void;
}) {
  const unit = target.unit || pin?.unit;
  const apps = navApps();
  // Offer Confirm only once, and never on a door you just saved or confirmed yourself.
  const near = distanceM !== null && distanceM <= 50 && !doneByMe;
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
            {distanceM !== null ? <Text style={ui.pill} testID="door-distance">{fmtDist(distanceM)}</Text> : null}
            {pin.simulated ? <Text style={[ui.pill, { backgroundColor: '#fff3ee', color: '#c2410c' }]}>Simulated</Text> : null}
            {pin.lastBy ? <Text style={ui.pill}>Last: {pin.lastBy}</Text> : null}
            {doneByMe ? <Text style={[ui.pill, { color: '#15803d' }]} testID="done-by-me">You confirmed this</Text> : null}
          </View>
          {pin.note ? <Text style={[ui.field, ui.body]}>“{pin.note}”</Text> : null}
          {near ? (
            <View style={ui.two}>
              <Btn style={{ flex: 2 }} label="Confirm this door" testID="confirm-door" onPress={onConfirm} />
              <Btn style={{ flex: 1 }} kind="secondary" label="Fix it" testID="fix-door" onPress={onAddDoor} />
            </View>
          ) : (
            <View style={ui.two}>
              <Btn style={{ flex: 2 }} label={`Navigate · ${apps[0].label}`} testID="navigate" onPress={() => onNavigate(apps[0].key)} />
              <Btn style={{ flex: 1 }} kind="secondary" label="Fix it" testID="fix-door" onPress={onAddDoor} />
            </View>
          )}
          <View style={ui.two}>
            {(near ? apps : apps.slice(1)).map((a) => (
              <Btn key={a.key} style={{ flex: 1 }} kind="secondary" label={a.label} onPress={() => onNavigate(a.key)} />
            ))}
            <Btn style={{ flex: 1 }} kind="secondary" label="Close" onPress={onClose} testID="result-close" />
          </View>
        </>
      ) : (
        <>
          <Text style={[ui.body, { marginBottom: 6 }]}>
            {unit ? `No door saved for unit ${unit} yet.` : 'Add the unit to look up its door.'}
            {building ? ` Building ${building.label} holds units ${building.unitFrom}–${building.unitTo}.` : ''}
          </Text>
          <View style={ui.two}>
            <Btn style={{ flex: 1 }} label="Add door" testID="add-door" onPress={onAddDoor} />
            <Btn style={{ flex: 1 }} kind="secondary" label="Map complex" testID="map-complex" onPress={onMapComplex} />
          </View>
          <View style={ui.two}>
            <Btn style={{ flex: 1 }} kind="secondary" label={`Drive here · ${apps[0].label}`} testID="navigate-address" onPress={() => onNavigate(apps[0].key)} />
            <Btn style={{ flex: 1 }} kind="secondary" label="Close" onPress={onClose} testID="result-close" />
          </View>
        </>
      )}
    </Sheet>
  );
}
