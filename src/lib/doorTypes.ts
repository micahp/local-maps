export type DoorType = 'front' | 'side' | 'back' | 'breezeway' | 'stairwell' | 'other';

export const DOOR_TYPES: { key: DoorType; label: string; color: string }[] = [
  { key: 'front', label: 'Front', color: '#2f6bff' },
  { key: 'side', label: 'Side', color: '#10a5a0' },
  { key: 'back', label: 'Back', color: '#7a4dff' },
  { key: 'breezeway', label: 'Breezeway', color: '#f2a20c' },
  { key: 'stairwell', label: 'Stairwell', color: '#e5484d' },
  { key: 'other', label: 'Other', color: '#5b616b' },
];

export const doorColor = (t: DoorType) => DOOR_TYPES.find((d) => d.key === t)?.color ?? '#5b616b';
export const doorLabel = (t: DoorType) => DOOR_TYPES.find((d) => d.key === t)?.label ?? 'Door';

export const BRAND = '#ff5a1f';
export const INK = '#0b0b10';
export const MUTED = '#5b616b';
