import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { INK } from '../lib/doorTypes';
import { F } from '../lib/fonts';

export function SearchBar({ onSearch, onLayers, busy, initial = '' }: { onSearch: (q: string) => void; onLayers: () => void; busy: boolean; initial?: string }) {
  const [q, setQ] = useState(initial);
  return (
    <View style={s.wrap}>
      <View style={s.box}>
        <Text style={s.icon}>⌕</Text>
        <TextInput
          testID="search-input"
          value={q}
          onChangeText={setQ}
          placeholder="Address and unit, e.g. 123 Main St Apt 4, Plano TX"
          placeholderTextColor="#8a9099"
          returnKeyType="search"
          onSubmitEditing={() => q.trim() && onSearch(q)}
          style={s.input}
          autoCorrect={false}
        />
        {busy ? <ActivityIndicator color={INK} /> : null}
      </View>
      <Pressable testID="layers-button" accessibilityLabel="Map layers" accessibilityRole="button" onPress={onLayers} style={s.fab}>
        <LayersIcon />
      </Pressable>
    </View>
  );
}

function LayersIcon() {
  // Two stacked diamonds drawn with views, so no icon font is needed.
  return (
    <View style={{ width: 22, height: 20, alignItems: 'center' }}>
      <View style={[s.diamond, { top: 0 }]} />
      <View style={[s.diamond, { top: 7, opacity: 0.55 }]} />
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', gap: 8 },
  box: {
    flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, paddingHorizontal: 12, height: 48,
    shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, elevation: 6,
  },
  icon: { fontSize: 20, color: '#5b616b', marginRight: 6, marginTop: -2 },
  input: { flex: 1, fontSize: 15, fontFamily: F.semi, color: INK, height: 48 },
  fab: { width: 48, height: 48, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 6, elevation: 6 },
  diamond: { position: 'absolute', width: 14, height: 14, borderWidth: 2, borderColor: INK, transform: [{ scaleY: 0.6 }, { rotate: '45deg' }], backgroundColor: '#fff' },
});
