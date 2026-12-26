import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type TextInputProps, type ViewStyle } from 'react-native';
import { useKeyboardHeight } from '../lib/useKeyboard';
import { BRAND, INK, MUTED } from '../lib/doorTypes';
import { F } from '../lib/fonts';

export function Sheet({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const kb = useKeyboardHeight();
  const { height } = useWindowDimensions();
  // Sit above the keyboard, and scroll when the form is taller than the room left above it.
  return (
    <View testID="sheet" style={[ui.sheet, kb ? { bottom: kb, paddingBottom: 10 } : null, style]}>
      <View style={ui.grab} />
      <ScrollView
        style={{ maxHeight: height - kb - (kb ? 120 : 160) }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        bounces={false}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Btn({ label, onPress, kind = 'primary', disabled, testID, style }: { label: string; onPress: () => void; kind?: 'primary' | 'secondary'; disabled?: boolean; testID?: string; style?: ViewStyle }) {
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [ui.btn, kind === 'primary' ? ui.pri : ui.sec, (pressed || disabled) && { opacity: 0.6 }, style]}
    >
      <Text style={[ui.btnText, kind === 'primary' ? { color: '#fff' } : { color: INK }]}>{label}</Text>
    </Pressable>
  );
}

export function Chip({ label, on, onPress, dot, testID }: { label: string; on?: boolean; onPress: () => void; dot?: string; testID?: string }) {
  return (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!on }} onPress={onPress} style={[ui.chip, on && ui.chipOn]}>
      {dot ? <View style={[ui.dot, { backgroundColor: dot }]} /> : null}
      <Text style={ui.chipText}>{label}</Text>
    </Pressable>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={ui.label}>{children}</Text>;
}

export function Field(props: TextInputProps) {
  return <TextInput placeholderTextColor="#8a9099" {...props} style={[ui.field, props.style]} />;
}

export const ui = StyleSheet.create({
  body: { fontSize: 14, lineHeight: 20, fontFamily: F.semi, color: '#2b2f36' },
  sheet: {
    position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: '#fff', borderTopLeftRadius: 22, borderTopRightRadius: 22,
    paddingHorizontal: 16, paddingTop: 10, paddingBottom: 22, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 12, elevation: 16,
  },
  grab: { width: 38, height: 4, borderRadius: 4, backgroundColor: '#d4d7dc', alignSelf: 'center', marginBottom: 10 },
  h: { fontSize: 28, lineHeight: 32, fontFamily: F.black, letterSpacing: -0.8, color: INK },
  sub: { fontSize: 18, lineHeight: 23, fontFamily: F.semi, letterSpacing: -0.2, color: MUTED, marginTop: 4, marginBottom: 8 },
  btn: { borderRadius: 12, paddingVertical: 13, alignItems: 'center', marginTop: 10 },
  pri: { backgroundColor: BRAND },
  sec: { backgroundColor: '#f1f2f4' },
  btnText: { fontFamily: F.black, fontSize: 14, letterSpacing: -0.1 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: '#e4e6ea', borderRadius: 999, paddingHorizontal: 11, paddingVertical: 7 },
  chipOn: { borderColor: INK, backgroundColor: '#f5f6f7' },
  chipText: { fontSize: 14, fontFamily: F.semi, color: INK },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { fontSize: 13, fontFamily: F.bold, color: INK, marginTop: 10, marginBottom: 6 },
  field: { borderWidth: 1.5, borderColor: '#e4e6ea', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 10, fontSize: 16, fontFamily: F.semi, color: INK },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  two: { flexDirection: 'row', gap: 8 },
  pill: { backgroundColor: '#f1f2f4', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, fontSize: 13, fontFamily: F.bold, color: INK, overflow: 'hidden' },
});
