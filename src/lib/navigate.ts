// Hands off turn-by-turn directions to the door's own GPS point (not the leasing office).
import { Linking, Platform } from 'react-native';
import type { LatLng } from './types';

export type NavApp = 'google' | 'apple' | 'waze';

export const navApps = (): { key: NavApp; label: string }[] =>
  Platform.OS === 'ios'
    ? [{ key: 'apple', label: 'Apple Maps' }, { key: 'google', label: 'Google Maps' }, { key: 'waze', label: 'Waze' }]
    : [{ key: 'google', label: 'Google Maps' }, { key: 'waze', label: 'Waze' }];

export async function startNavigation(app: NavApp, d: LatLng) {
  const ll = `${d.latitude},${d.longitude}`;
  const web = {
    google: `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving&dir_action=navigate`,
    apple: `https://maps.apple.com/?daddr=${ll}&dirflg=d`,
    waze: `https://waze.com/ul?ll=${ll}&navigate=yes`,
  }[app];
  // Native schemes jump straight into turn-by-turn; fall back to the web link if the app isn't installed.
  const native =
    app === 'google' && Platform.OS === 'android' ? `google.navigation:q=${ll}&mode=d`
    : app === 'google' && Platform.OS === 'ios' ? `comgooglemaps://?daddr=${ll}&directionsmode=driving`
    : app === 'apple' && Platform.OS === 'ios' ? `maps://?daddr=${ll}&dirflg=d`
    : null;
  if (native) {
    try {
      await Linking.openURL(native);
      return;
    } catch {
      /* fall through */
    }
  }
  await Linking.openURL(web);
}
