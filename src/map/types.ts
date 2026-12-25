import type { Building, DoorPin, LatLng, MapType } from '../lib/types';
import type { DoorType } from '../lib/doorTypes';

export type Camera = { center: LatLng; delta: number; key: number };

export type MapProps = {
  camera: Camera;
  mapType: MapType;
  showDoors: boolean;
  showComplexes: boolean;
  pins: DoorPin[];
  buildings: Building[];
  highlightPinId?: string | null;
  highlightBuildingId?: string | null;
  target?: LatLng | null;
  draftPin?: { location: LatLng; doorType: DoorType } | null;
  onDraftMove?: (p: LatLng) => void;
  draftOutline?: LatLng[] | null;
  onMapPress?: (p: LatLng) => void;
  onPinPress?: (pin: DoorPin) => void;
  onCenterChange?: (p: LatLng) => void;
  me?: { point: LatLng; accuracyM: number | null } | null; // live position (the native map draws its own blue dot)
  onUserPan?: () => void; // the person dragged the map (turns follow-me off)
};

/** Building label text shown on the Complexes layer, like "C · 301–316". */
export const rangeText = (b: Building) =>
  `${b.unitFrom}–${b.unitTo}${b.pattern === 'odd' ? ' odd' : b.pattern === 'even' ? ' even' : ''}`;
