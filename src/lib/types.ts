import type { DoorType } from './doorTypes';

export type LatLng = { latitude: number; longitude: number };

export type DoorPin = {
  id: string;
  addressKey: string; // geocoder's matched street address, upper-cased, no unit
  unit: string;
  location: LatLng;
  doorType: DoorType;
  note: string;
  buildingId?: string;
  confirmations: number;
  gps?: { point: LatLng; accuracyM: number | null; distanceM: number } | null;
  createdAt: string;
  updatedAt: string;
  simulated?: boolean; // made by the driver simulator, not a real driver
  lastBy?: string; // who last added, confirmed or moved it
};

export type UnitPattern = 'all' | 'odd' | 'even';

export type Building = {
  id: string;
  complexId: string;
  label: string;
  outline: LatLng[];
  unitFrom: number;
  unitTo: number;
  pattern: UnitPattern;
  floors: number | null;
  createdAt: string;
  simulated?: boolean;
};

export type Complex = {
  id: string;
  name: string;
  addressKey: string;
  createdAt: string;
  simulated?: boolean;
};

export type MapType = 'standard' | 'satellite' | 'hybrid' | 'terrain';

export type Target = {
  addressKey: string;
  label: string; // matched address as shown
  unit: string;
  location: LatLng;
  source: 'census' | 'nominatim';
};
