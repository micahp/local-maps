# Local Maps

Crowdsourced maps for delivery drivers: look up an address and unit, see which door it really is, and fix it when it's wrong. Starts with apartment complexes (how units are numbered and where each door is).

- Spec: https://claude.ai/artifact/SjHgq3zSJ2VsKukeDLeDC1
- Screens: https://claude.ai/artifact/RCbLnnocEneLqwcs3Ztw9q

## v0.1

- Map with a layer switcher: Standard, Satellite, Hybrid, Terrain (Muted on iPhone), plus Doors and Complexes overlays.
- Address + unit search (US Census geocoder, OpenStreetMap Nominatim as fallback).
- Result card with the unit's door, door type, note, and Navigate (Google Maps or Waze, to the door itself).
- Add or fix a door: drag the pin (or tap the map) onto the door on satellite, pick front, side, back, breezeway, stairwell or other, add a note, save. GPS is only recorded as proof you were nearby.
- Map a complex: tap each building's corners, give it a label, unit range, numbering (all, odd, even) and floors. A looked-up unit then shows its building.
- Everything is saved on the phone for now (AsyncStorage). Shared pins via Supabase come in v0.2.

## On the road

- **Blue dot:** the app asks for location on launch and opens on you. The round button centers on you; tap it again to follow you.
- **Door here:** stand at the door and tap it. The pin drops on your GPS spot and the address fills in from the phone's own reverse geocoder; pick the unit and door type, save. Drag to fine-tune.
- **Navigate:** a door's card starts turn-by-turn to the door's own GPS point (Google Maps on Android; Apple or Google Maps on iPhone; Waze on both).
- **Arrival:** come back to the app within 60 m of that door and it asks: This is the door (confirms it), Door is where I'm standing (moves it to you), or Let me drag it.
- **Confirm:** within 50 m of a door, its card shows Confirm this door.
- **Near me:** saved doors sorted by distance, each with Go.

## Run it in Expo Go on your phone

Expo SDK 58. Install Expo Go from the Play Store (or App Store), then on the server:

```
git clone https://github.com/micahp/local-maps
cd local-maps
npm install
npx expo start --tunnel
```

Scan the QR code with Expo Go. `--tunnel` lets the phone reach the server over the internet; on the same Wi-Fi you can drop it.

## Browser render proof (real tiles)

The phone uses react-native-maps (Google Maps on Android, Apple Maps on iPhone). That library has no web version, so the web build uses `src/map/Map.web.tsx` with Leaflet and free tiles (OpenStreetMap, Esri World Imagery, OpenTopoMap). Every screen and sheet is the same code the phone runs.

```
npm install
npx playwright install chromium
npx expo export --platform web
node scripts/render-proof.mjs            # phase 1: every layer at the address, plus proof/4-satellite-close.png
node scripts/render-proof.mjs --door=X,Y "--corners=X,Y;X,Y;X,Y;X,Y" --label=A --from=401 --to=432 --type=stairwell
```

Phase 2 pixel coordinates are read off `proof/4-satellite-close.png` (the real door, and the real roof corners of its building).

## Simulate several drivers

Look up an address, open Layers and turn on **Simulate 4 drivers here**. Four simulated drivers then map the complex's buildings (real outlines from OpenStreetMap), add doors, confirm each other's doors and move a wrong one, live on the map. Everything they make is marked Simulated; **Clear simulated data** in Layers removes it. Works in Expo Go too.

Video of it on real tiles (needs ffmpeg for the .mp4):

```
npx expo export --platform web
node scripts/record-sim.mjs            # proof/sim-demo.mp4 plus stills
```

## Layout

- `App.tsx` loads Inter and renders `src/screens/MapScreen.tsx`.
- `src/components/`: SearchBar, LayerSheet, ResultCard, DoorPinSheet, ComplexSheet, PinGlyph, ui.
- `src/lib/`: address parsing, geocoding, on-device store, door types, fonts.
- `src/map/`: `Map.native.tsx` (react-native-maps) and `Map.web.tsx` (Leaflet preview).
- `src/sim/`: driver simulator (OpenStreetMap outlines, timeline planner, playback hook).
