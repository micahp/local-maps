// Renders the real Local Maps app (web build) in headless Chromium with real tiles and real geocoding,
// and saves phone-size screenshots of every map layer plus the door-pin and complex flows.
//
// Phase 1 (no flags): one screenshot per base layer at the address, before anything is saved.
//   node scripts/render-proof.mjs
// If the complex sits outside the close shot, move it with --pan=X,Y (screen pixels, up is negative), e.g. --pan=0,-380.
// Look at proof/4-satellite-close.png (786x1704 image), find the unit's real door and the roof corners of
// its building, and pass those image pixels to Phase 2. They are turned into map coordinates with
// proof/4-satellite-close.json, so they stay right even though the camera moves between phases.
//   node scripts/render-proof.mjs --door=420,660 "--corners=300,500;520,500;520,800;300,800" --label=C --from=401 --to=432 --type=stairwell
//
// Needs: npm install, npx expo export --platform web (writes dist/), and Playwright with Chromium.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')));
const ADDRESS = args.address ?? '1201 E Park Blvd Apt 425, Plano, TX 75074';
const OUT = args.out ?? 'proof';
const DIST = args.dist ?? 'dist';
const PORT = +(args.port ?? 8099);
await mkdir(OUT, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const file = join(DIST, path === '/' ? 'index.html' : path);
  try {
    res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' });
    res.end(await readFile(file));
  } catch {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(await readFile(join(DIST, 'index.html')));
  }
}).listen(PORT);

const browser = await chromium.launch(args.chrome ? { executablePath: args.chrome } : {});
const page = await browser.newPage({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
if (process.env.STUB_GEOCODER) {
  // Offline layout test only: fake geocoder answer, tiles blocked. Never use for proof.
  await page.route(/census\.gov|nominatim/, (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ result: { addressMatches: [{ matchedAddress: 'STUB ADDRESS', coordinates: { x: -96.6989, y: 33.0198 } }] } }) }));
}
page.on('pageerror', (e) => console.log('pageerror:', e.message));
const settle = async (ms = 2500) => { await page.waitForLoadState('networkidle').catch(() => {}); await page.waitForTimeout(ms); };
const shot = async (name) => { await settle(); await page.screenshot({ path: `${OUT}/${name}.png` }); console.log('saved', `${OUT}/${name}.png`); };
const pickBase = async (key) => { await page.getByTestId('layers-button').click(); await page.getByTestId('base-' + key).click(); await page.getByTestId('layers-done').click(); };

await page.goto(`http://localhost:${PORT}`);
await settle(1500);
await page.getByTestId('search-input').fill(ADDRESS);
await page.getByTestId('search-input').press('Enter');
await page.getByTestId('result-title').waitFor({ timeout: 20000 });
console.log('result:', await page.getByTestId('result-title').innerText());

const LAYERS = ['standard', 'satellite', 'hybrid', 'terrain'];
const phase2 = !!args.door;
if (!phase2) {
  // Close the card so the whole map shows at the address.
  await page.getByTestId('result-close').click();
  for (const [i, k] of LAYERS.entries()) { await pickBase(k); await shot(`${i}-${k}`); }
  await pickBase('satellite');
  await page.evaluate(() => window.__lmMap.setZoom(window.__lmMap.getZoom() + 1, { animate: false }));
  if (args.pan) await page.evaluate((d) => window.__lmMap.panBy(d, { animate: false }), args.pan.split(',').map(Number));
  await shot('4-satellite-close');
  const b = await page.evaluate(() => { const m = window.__lmMap, s = m.getSize(), nw = m.containerPointToLatLng([0, 0]), se = m.containerPointToLatLng([s.x, s.y]); return { w: s.x, h: s.y, north: nw.lat, west: nw.lng, south: se.lat, east: se.lng }; });
  await writeFile(`${OUT}/4-satellite-close.json`, JSON.stringify(b, null, 2));
} else {
  const ref = JSON.parse(await readFile(`${OUT}/4-satellite-close.json`, 'utf8'));
  // Image pixels (2x) on 4-satellite-close.png -> lat/lng.
  const toLL = ([x, y]) => [ref.north + ((y / 2) / ref.h) * (ref.south - ref.north), ref.west + ((x / 2) / ref.w) * (ref.east - ref.west)];
  // Click lat/lngs on the live map, panning first so none sit under the search bar or the sheet.
  const clickAll = async (lls) => {
    const pts = () => page.evaluate((a) => a.map(([la, ln]) => { const p = window.__lmMap.latLngToContainerPoint([la, ln]); return [p.x, p.y]; }), lls);
    const sheet = await page.getByTestId('sheet').boundingBox();
    let ps = await pts();
    const top = 185, bottom = (sheet?.y ?? 852) - 16;
    const minY = Math.min(...ps.map((p) => p[1])), maxY = Math.max(...ps.map((p) => p[1]));
    const dy = maxY > bottom ? maxY - bottom : minY < top ? minY - top : 0;
    if (dy) { await page.evaluate((d) => window.__lmMap.panBy([0, d], { animate: false }), dy); await page.waitForTimeout(600); ps = await pts(); }
    for (const [x, y] of ps) { await page.mouse.click(x, y); await page.waitForTimeout(200); }
  };
  const px = (s) => s.split(',').map(Number);
  // Door flow on satellite.
  await page.getByTestId('add-door').click();
  await shot('10-add-door-start');
  await clickAll([toLL(px(args.door))]);
  await page.getByTestId('type-' + (args.type ?? 'stairwell')).click();
  if (args.note) await page.getByTestId('note-input').fill(args.note);
  await shot('11-door-placed');
  await page.getByTestId('save-door').click();
  await shot('12-door-saved-card');
  // Complex flow.
  await page.getByTestId('result-close').click();
  await page.getByTestId('fab-map-complex').click();
  await settle(1500);
  await page.getByTestId('complex-name').fill(args.complex ?? '1201 Park');
  await clickAll((args.corners ?? '').split(';').filter(Boolean).map((c) => toLL(px(c))));
  await page.getByTestId('b-label').fill(args.label ?? 'A');
  await page.getByTestId('b-from').fill(args.from ?? '401');
  await page.getByTestId('b-to').fill(args.to ?? '432');
  await shot('13-building-corners');
  await page.getByTestId('save-building').click();
  await page.getByTestId('complex-secondary').click();
  await shot('14-unit-card-with-building');
  // Every layer again, now with the Doors and Complexes overlays on real imagery.
  await page.getByTestId('result-close').click();
  for (const [i, k] of LAYERS.entries()) { await pickBase(k); await shot(`2${i}-${k}-with-doors-and-complexes`); }
  await page.getByTestId('layers-button').click();
  await shot('30-layers-sheet');
}
await browser.close();
server.close();
