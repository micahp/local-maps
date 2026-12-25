import { StyleSheet, Text, View } from 'react-native';
import { doorColor, type DoorType } from '../lib/doorTypes';
import { F } from '../lib/fonts';

/** Teardrop door pin, point at the bottom. Used for native markers and the legend. */
export function PinGlyph({ type, size = 30, big, label, dashed }: { type: DoorType; size?: number; big?: boolean; label?: string; dashed?: boolean }) {
  const s = big ? size * 1.25 : size;
  return (
    <View style={{ width: s, height: s * 1.35, alignItems: 'center' }}>
      <View
        style={[
          styles.drop,
          {
            width: s,
            height: s,
            borderRadius: s / 2,
            backgroundColor: dashed ? 'rgba(255,255,255,0.25)' : doorColor(type),
            borderStyle: dashed ? 'dashed' : 'solid',
          },
        ]}
      >
        <View style={[styles.dot, { width: s * 0.36, height: s * 0.36, borderRadius: s }]} />
      </View>
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  drop: {
    borderBottomRightRadius: 0,
    transform: [{ rotate: '45deg' }],
    borderWidth: 2.5,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 4,
  },
  dot: { backgroundColor: '#fff' },
  label: { position: 'absolute', bottom: -2, fontSize: 10, fontFamily: F.black, color: '#fff', textShadowColor: '#000', textShadowRadius: 3 },
});
