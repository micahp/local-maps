// The phone's live position: asks once on launch, then keeps a watch running while the app is open.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import type { LatLng } from './types';

export type MyLocation = { point: LatLng; accuracyM: number | null; heading: number | null; at: number };
export type Permission = 'unknown' | 'granted' | 'denied';

export function useMyLocation() {
  const [me, setMe] = useState<MyLocation | null>(null);
  const [permission, setPermission] = useState<Permission>('unknown');
  const sub = useRef<Location.LocationSubscription | null>(null);

  const startWatch = useCallback(async () => {
    sub.current?.remove();
    sub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1500, distanceInterval: 2 },
      (pos) =>
        setMe({
          point: { latitude: pos.coords.latitude, longitude: pos.coords.longitude },
          accuracyM: pos.coords.accuracy ?? null,
          heading: pos.coords.heading ?? null,
          at: pos.timestamp,
        }),
    );
  }, []);

  const request = useCallback(async () => {
    try {
      const res = await Location.requestForegroundPermissionsAsync();
      setPermission(res.granted ? 'granted' : 'denied');
      if (res.granted) await startWatch();
      return res.granted;
    } catch {
      setPermission('denied');
      return false;
    }
  }, [startWatch]);

  useEffect(() => {
    request();
    return () => sub.current?.remove();
  }, [request]);

  return { me, permission, request };
}
