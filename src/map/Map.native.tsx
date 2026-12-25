import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polygon } from 'react-native-maps';
import { PinGlyph } from '../components/PinGlyph';
import { BRAND } from '../lib/doorTypes';
import { centroid } from '../lib/store';
import { rangeText, type MapProps } from './types';
import { F } from '../lib/fonts';

// Apple Maps on iPhone, Google Maps on Android: both ship inside Expo Go.
const nativeType = (t: MapProps['mapType']) => (t === 'terrain' && Platform.OS === 'ios' ? 'mutedStandard' : t);

export default function Map(p: MapProps) {
  const ref = useRef<MapView>(null);
  useEffect(() => {
    ref.current?.animateToRegion(
      { ...p.camera.center, latitudeDelta: p.camera.delta, longitudeDelta: p.camera.delta },
      600,
    );
  }, [p.camera.key]);

  return (
    <MapView
      ref={ref}
      style={StyleSheet.absoluteFill}
      mapType={nativeType(p.mapType)}
      initialRegion={{ ...p.camera.center, latitudeDelta: p.camera.delta, longitudeDelta: p.camera.delta }}
      showsUserLocation
      showsMyLocationButton={false}
      toolbarEnabled={false}
      onPress={(e) => p.onMapPress?.(e.nativeEvent.coordinate)}
      onPanDrag={() => p.onUserPan?.()}
      onRegionChangeComplete={(r) => p.onCenterChange?.({ latitude: r.latitude, longitude: r.longitude })}
    >
      {p.showComplexes &&
        p.buildings.map((b) => (
          <Polygon
            key={'poly' + b.id}
            coordinates={b.outline}
            strokeColor={BRAND}
            strokeWidth={b.id === p.highlightBuildingId ? 4 : 2}
            fillColor={b.id === p.highlightBuildingId ? 'rgba(255,90,31,0.35)' : 'rgba(255,90,31,0.15)'}
          />
        ))}
      {p.showComplexes &&
        p.buildings.map((b) => (
          <Marker key={'lab' + b.id} coordinate={centroid(b.outline)} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
            <View style={styles.bLabel}>
              <Text style={styles.bLetter}>{b.label}</Text>
              <Text style={styles.bRange}>{rangeText(b)}</Text>
            </View>
          </Marker>
        ))}
      {p.draftOutline && p.draftOutline.length > 1 && (
        <Polygon coordinates={p.draftOutline} strokeColor={BRAND} strokeWidth={3} fillColor="rgba(255,90,31,0.22)" />
      )}
      {p.draftOutline?.map((c, i) => (
        <Marker key={'corner' + i} coordinate={c} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
          <View style={styles.corner} />
        </Marker>
      ))}
      {p.showDoors &&
        p.pins.map((pin) => (
          <Marker
            key={pin.id + (pin.id === p.highlightPinId ? 'h' : '')}
            coordinate={pin.location}
            anchor={{ x: 0.5, y: 1 }}
            onPress={() => p.onPinPress?.(pin)}
            tracksViewChanges={false}
          >
            <PinGlyph type={pin.doorType} big={pin.id === p.highlightPinId} />
          </Marker>
        ))}
      {p.target && !p.draftPin && (
        <Marker coordinate={p.target} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
          <View style={styles.target} />
        </Marker>
      )}
      {p.draftPin && (
        <Marker
          key={'draft' + p.draftPin.doorType}
          coordinate={p.draftPin.location}
          anchor={{ x: 0.5, y: 1 }}
          draggable
          onDragEnd={(e) => p.onDraftMove?.(e.nativeEvent.coordinate)}
        >
          <PinGlyph type={p.draftPin.doorType} big />
        </Marker>
      )}
    </MapView>
  );
}

const styles = StyleSheet.create({
  bLabel: { alignItems: 'center' },
  bLetter: {
    backgroundColor: BRAND, color: '#fff', fontFamily: F.black, fontSize: 13, width: 24, height: 24,
    borderRadius: 12, textAlign: 'center', lineHeight: 24, overflow: 'hidden',
  },
  bRange: { marginTop: 2, backgroundColor: '#fff', fontSize: 10, fontFamily: F.bold, paddingHorizontal: 6, borderRadius: 8, overflow: 'hidden' },
  corner: { width: 14, height: 14, borderRadius: 7, backgroundColor: '#fff', borderWidth: 3, borderColor: BRAND },
  target: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#0b0b10', borderWidth: 3, borderColor: '#fff' },
});
