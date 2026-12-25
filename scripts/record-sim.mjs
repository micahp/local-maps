// Records a video of the real Local Maps app (web build) while 4 simulated drivers fill in a complex.
//   npx expo export --platform web
//   node scripts/record-sim.mjs [--address="1201 E Park Blvd Apt 425, Plano, TX 75074"] [--chrome=/path/to/chrome]
// Writes proof/sim-demo.webm, plus proof/sim-demo.mp4 when ffmpeg is installed, and a few stills.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { execFileSync } from 'node:child_process';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split(/=(.*)/s).slice(0, 2)));
const ADDRESS = args.address ?? '1201 E Park Blvd Apt 425, Plano, TX 75074';
const OUT = args.out ?? 'proof';
const DIST = args.dist ?? 'dist';
const PORT = +(args.port ?? 8098);
await mkdir(OUT, { recursive: true });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.png': 'image/png', '.ico': 'image/x-icon' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
  const file = join(DIST, path === '/' ? 'index.html' : path);
  try { res.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }); res.end(await readFile(file)); }
  catch { res.writeHead(200, { 'content-type': 'text/html' }); res.end(await readFile(join(DIST, 'index.html'))); }
}).listen(PORT);

const browser = await chromium.launch(args.chrome ? { executablePath: args.chrome } : {});
const context = await browser.newContext({ viewport: { width: 393, height: 852 }, deviceScaleFactor: 2 });
const page = await context.newPage();
// Record with Chrome's own screencast (no Playwright ffmpeg download needed), then encode with system ffmpeg.
const FRAMES = `${OUT}/sim-frames`;
await rm(FRAMES, { recursive: true, force: true });
await mkdir(FRAMES, { recursive: true });
const cdp = await context.newCDPSession(page);
const frames = [];
cdp.on('Page.screencastFrame', async (f) => {
  frames.push({ t: f.metadata.timestamp, data: f.data });
  await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: 786, maxHeight: 1704, everyNthFrame: 1 });
page.on('pageerror', (e) => console.log('pageerror:', e.message));
if (process.env.STUB_NETWORK) {
  // Offline layout test only (no real tiles or geocoder). Never use for the real video.
  const { stubRoutes } = await import(process.env.STUB_NETWORK);
  await stubRoutes(page);
}
const pause = (ms) => page.waitForTimeout(ms);
const still = async (n) => { await page.screenshot({ path: `${OUT}/sim-${n}.png` }); console.log('still', n); };

await page.goto(`http://localhost:${PORT}`);
await pause(2000);
await page.getByTestId('search-input').click();
await page.getByTestId('search-input').pressSequentially(ADDRESS, { delay: 35 });
await page.getByTestId('search-input').press('Enter');
await page.getByTestId('result-title').waitFor({ timeout: 20000 });
await pause(2500);
await page.getByTestId('result-close').click();
await page.getByTestId('layers-button').click();
await pause(900);
await page.getByTestId('base-satellite').click();
await pause(900);
await page.getByTestId('toggle-demo').click();
await pause(3000);
await still('1-early');
// The point of the video is real building outlines: stop rather than record the plain-rectangle fallback.
await page.getByText(/^Sim driver \d|Couldn't load real building outlines/).first().waitFor({ timeout: 60000 });
if (await page.getByText(/Couldn't load real building outlines/).isVisible()) {
  console.log('Overpass did not return building outlines, so the app fell back to plain rectangles. Not recording; try again.');
  process.exit(1);
}
await page.getByText(/Sim driver \d moved/).waitFor({ timeout: 120000 }).catch(() => {});
await still('2-moved');
await page.getByText(/^Demo done/).waitFor({ timeout: 120000 });
await pause(2500);
await still('3-lookup-card');
await pause(3000);
// Tap another driver's door to show its card.
await page.getByTestId('result-close').click();
await pause(800);
const pins = page.locator('.leaflet-marker-icon:not(.leaflet-marker-draggable)').filter({ has: page.locator('div > div > div') });
const n = await pins.count();
if (n > 2) { await pins.nth(2).dispatchEvent('click'); await pause(3500); await still('4-other-door'); }
await pause(1500);
await cdp.send('Page.stopScreencast');
// Chrome only sends a frame when the page changes, so hold each frame until the next one: fixed 15 fps.
const FPS = 15;
let k = 0;
for (let i = 0; i < frames.length; i++) {
  const end = i + 1 < frames.length ? frames[i + 1].t : frames[i].t + 1.5;
  const reps = Math.max(1, Math.round((end - frames[i].t) * FPS));
  const buf = Buffer.from(frames[i].data, 'base64');
  for (let r = 0; r < reps; r++) await writeFile(`${FRAMES}/${String(k++).padStart(5, '0')}.jpg`, buf);
}
console.log('frames', k, 'seconds', (k / FPS).toFixed(1));
await context.close();
try {
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${FRAMES}/%05d.jpg`, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23', '-movflags', '+faststart', `${OUT}/sim-demo.mp4`]);
  console.log('video', `${OUT}/sim-demo.mp4`);
  await rm(FRAMES, { recursive: true, force: true });
} catch { console.log(`ffmpeg not found; frames kept in ${FRAMES}`); }
await browser.close();
server.close();
