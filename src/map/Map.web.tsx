// Browser preview only. Phones use Map.native.tsx (react-native-maps), which has no web version,
// so the web build draws the same layers with Leaflet and free tile servers.
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { BRAND, doorColor } from '../lib/doorTypes';
import { centroid } from '../lib/store';
import { rangeText, type MapProps } from './types';

const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
const BASES: Record<MapProps['mapType'], { url: string; max: number }[]> = {
  standard: [{ url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19 }],
  satellite: [{ url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, max: 20 }],
  hybrid: [
    { url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`, max: 20 },
    { url: `${ESRI}/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}`, max: 20 },
    { url: `${ESRI}/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}`, max: 20 },
  ],
  terrain: [{ url: 'https://tile.opentopomap.org/{z}/{x}/{y}.png', max: 17 }],
};

// delta is the longitude span to show across the map's width, like react-native-maps' longitudeDelta.
const zoomOf = (delta: number, widthPx: number) => Math.min(20, Math.log2((360 * widthPx) / 256 / delta));

const pinHtml = (color: string, big: boolean) => {
  const s = big ? 38 : 30;
  return `<div style="width:${s}px;height:${s * 1.35}px;display:flex;justify-content:center">
    <div style="width:${s}px;height:${s}px;border-radius:50% 50% 0 50%;transform:rotate(45deg);background:${color};
      border:2.5px solid #fff;box-sizing:border-box;box-shadow:0 1px 4px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center">
      <div style="width:${s * 0.36}px;height:${s * 0.36}px;border-radius:50%;background:#fff"></div></div></div>`;
};
const pinIcon = (color: string, big = false) => {
  const s = big ? 38 : 30;
  return L.divIcon({ html: pinHtml(color, big), className: '', iconSize: [s, s * 1.35], iconAnchor: [s / 2, s * 1.35] });
};

export default function Map(p: MapProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const base = useRef<L.LayerGroup | null>(null);
  const over = useRef<L.LayerGroup | null>(null);
  const draft = useRef<L.Marker | null>(null);
  const cb = useRef(p);
  cb.current = p;

  useEffect(() => {
    const m = L.map(el.current!, { zoomControl: false, attributionControl: true, maxZoom: 20, zoomSnap: 0.25 }).setView(
      [p.camera.center.latitude, p.camera.center.longitude],
      zoomOf(p.camera.delta, el.current!.clientWidth || 393),
    );
    m.attributionControl.setPrefix(false);
    base.current = L.layerGroup().addTo(m);
    over.current = L.layerGroup().addTo(m);
    m.on('click', (e: L.LeafletMouseEvent) => cb.current.onMapPress?.({ latitude: e.latlng.lat, longitude: e.latlng.lng }));
    m.on('dragstart', () => cb.current.onUserPan?.());
    m.on('moveend', () => {
      const c = m.getCenter();
      cb.current.onCenterChange?.({ latitude: c.lat, longitude: c.lng });
    });
    map.current = m;
    (window as any).__lmMap = m;
    return () => {
      m.remove();
    };
  }, []);

  useEffect(() => {
    const m = map.current;
    m?.flyTo([p.camera.center.latitude, p.camera.center.longitude], zoomOf(p.camera.delta, m.getSize().x), { duration: 0.6 });
  }, [p.camera.key]);

  useEffect(() => {
    const g = base.current!;
    g.clearLayers();
    for (const b of BASES[p.mapType]) L.tileLayer(b.url, { maxZoom: 20, maxNativeZoom: b.max, attribution: p.mapType === 'standard' ? '© OpenStreetMap' : p.mapType === 'terrain' ? '© OpenTopoMap © OpenStreetMap' : '© Esri' }).addTo(g);
  }, [p.mapType]);

  useEffect(() => {
    const g = over.current!;
    g.clearLayers();
    if (p.showComplexes)
      for (const b of p.buildings) {
        const hi = b.id === p.highlightBuildingId;
        L.polygon(b.outline.map((c) => [c.latitude, c.longitude] as [number, number]), {
          color: BRAND, weight: hi ? 4 : 2, fillColor: BRAND, fillOpacity: hi ? 0.35 : 0.15, interactive: false,
        }).addTo(g);
        // Hang the label just below the building. Door pins stand on the outline and point up from it,
        // so on a small building a label in the middle hides pins and pins hide the label.
        const c = centroid(b.outline);
        const south = Math.min(...b.outline.map((o) => o.latitude));
        L.marker([south, c.longitude], {
          interactive: false,
          zIndexOffset: 600,
          icon: L.divIcon({
            className: '',
            iconSize: [90, 44],
            iconAnchor: [45, -3],
            html: `<div style="display:flex;flex-direction:column;align-items:center;font:700 10px system-ui">
              <div style="background:${BRAND};color:#fff;width:24px;height:24px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800">${escape(b.label)}</div>
              <div style="margin-top:2px;background:#fff;padding:1px 6px;border-radius:8px;color:#0b0b10">${escape(rangeText(b))}</div></div>`,
          }),
        }).addTo(g);
      }
    if (p.draftOutline && p.draftOutline.length > 1)
      L.polygon(p.draftOutline.map((c) => [c.latitude, c.longitude] as [number, number]), { color: BRAND, weight: 3, fillColor: BRAND, fillOpacity: 0.22, interactive: false }).addTo(g);
    p.draftOutline?.forEach((c) =>
      L.circleMarker([c.latitude, c.longitude], { radius: 7, color: BRAND, weight: 3, fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(g),
    );
    if (p.showDoors)
      for (const pin of p.pins) {
        const mk = L.marker([pin.location.latitude, pin.location.longitude], { icon: pinIcon(doorColor(pin.doorType), pin.id === p.highlightPinId) });
        mk.on('click', () => cb.current.onPinPress?.(pin));
        mk.addTo(g);
      }
    if (p.target && !p.draftPin)
      L.circleMarker([p.target.latitude, p.target.longitude], { radius: 7, color: '#fff', weight: 3, fillColor: '#0b0b10', fillOpacity: 1, interactive: false }).addTo(g);
  }, [p.pins, p.buildings, p.showDoors, p.showComplexes, p.highlightPinId, p.highlightBuildingId, p.draftOutline, p.target, p.draftPin == null]);

  const meLayer = useRef<L.LayerGroup | null>(null);
  useEffect(() => {
    const m = map.current!;
    if (!meLayer.current) meLayer.current = L.layerGroup().addTo(m);
    const g = meLayer.current;
    g.clearLayers();
    if (!p.me) return;
    const ll: [number, number] = [p.me.point.latitude, p.me.point.longitude];
    if (p.me.accuracyM) L.circle(ll, { radius: p.me.accuracyM, color: '#1a73e8', weight: 1, fillColor: '#1a73e8', fillOpacity: 0.12, interactive: false }).addTo(g);
    L.circleMarker(ll, { radius: 8, color: '#fff', weight: 3, fillColor: '#1a73e8', fillOpacity: 1, interactive: false }).addTo(g);
  }, [p.me?.point.latitude, p.me?.point.longitude, p.me?.accuracyM]);

  useEffect(() => {
    const m = map.current!;
    if (!p.draftPin) {
      draft.current?.remove();
      draft.current = null;
      return;
    }
    const ll: [number, number] = [p.draftPin.location.latitude, p.draftPin.location.longitude];
    if (!draft.current) {
      draft.current = L.marker(ll, { draggable: true, zIndexOffset: 1000, icon: pinIcon(doorColor(p.draftPin.doorType), true) }).addTo(m);
      draft.current.on('dragend', () => {
        const c = draft.current!.getLatLng();
        cb.current.onDraftMove?.({ latitude: c.lat, longitude: c.lng });
      });
      (window as any).__lmDraft = draft.current;
    } else {
      draft.current.setLatLng(ll);
      draft.current.setIcon(pinIcon(doorColor(p.draftPin.doorType), true));
    }
  }, [p.draftPin?.location.latitude, p.draftPin?.location.longitude, p.draftPin?.doorType, p.draftPin == null]);

  // Leaflet's panes use z-index 400 and up. Isolate them so they can't paint over the app's own controls.
  return <div ref={el} style={{ isolation: 'isolate', position: 'absolute', inset: 0, background: '#dfe3e8' }} />;
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
