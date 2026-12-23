// Check: the storm ride tracker (storm/index.html) adds up snow correctly and never shows a total that's missing hours.
//
//   node tools/checks/storm.mjs
//
// Loads the real page in a browser with every weather service answered from made-up data at a fixed time (no network).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const H = 3600000, START = Date.UTC(2026, 11, 23, 0), THU = Date.UTC(2026, 11, 24, 15);   // Tue 6 PM, Thu 9 AM Central
const MM = 5.08;            // NWS: 0.2 in an hour for everyone, sent as millimeters per 6 hours
const MODEL = { ecmwf_ifs: 0.1, gfs_seamless: 0.1, gem_seamless: 0.2, icon_seamless: 0.2 };   // averages 0.15 in an hour
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  let p = path.join(ROOT, q.url.split(/[?#]/)[0]); if (p.endsWith('/')) p += 'index.html';
  fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[path.extname(p)] || 'text/plain' }); r.end(b); });
});
await new Promise((ok) => server.listen(0, ok));
const iso = (t) => new Date(t).toISOString().replace('.000Z', '+00:00');

function grid(from, times = 1) {
  const values = [], hourly = [];
  for (let t = from; t < Date.UTC(2026, 11, 29); t += 6 * H) values.push({ validTime: iso(t) + '/PT6H', value: MM * 6 * times });
  for (let t = from; t < Date.UTC(2026, 11, 29); t += H) hourly.push({ validTime: iso(t) + '/PT1H', value: 40 });
  return { properties: { updateTime: iso(from), snowfallAmount: { uom: 'wmoUnit:mm', values }, windGust: { values: hourly }, temperature: { values: hourly.map((v) => ({ ...v, value: -10 })) }, windChill: { values: [] } } };
}
function models(q) {
  const from = Date.UTC(2026, 11, 20), time = Array.from({ length: 24 * 12 }, (_, i) => new Date(from + i * H).toISOString().slice(0, 16));
  return q.get('latitude').split(',').map(() => ({ hourly: { time, ...Object.fromEntries(Object.entries(MODEL).map(([m, v]) => ['snowfall_' + m, time.map(() => v)])) } }));
}
const browser = await chromium.launch();
let bad = 0;
async function run(name, now, opt, expect) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 800 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install({ time: now });
  await page.route((u) => u.hostname !== 'localhost', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === 'api.weather.gov') {
      if (opt.nws === false) return r.abort();
      if (u.pathname.startsWith('/gridpoints/')) return r.fulfill({ json: grid(opt.nwsFrom, u.pathname.endsWith('/1,1') ? 2 : 1) });   // trail spots get double, so a mix-up with a town shows
      if (u.pathname.startsWith('/points/')) return r.fulfill({ json: { properties: { forecastGridData: 'https://api.weather.gov/gridpoints/MPX/1,1' } } });
      if (u.pathname.startsWith('/alerts/')) return r.fulfill({ json: { features: [] } });
    }
    if (u.hostname === 'api.open-meteo.com' && opt.models !== false) return r.fulfill({ json: models(u.searchParams) });
    if (u.hostname === 'data.rcc-acis.org') return r.fulfill({ json: { data: [{ meta: { ll: [-94.15, 44.77] }, data: [['1'], ['T'], ['M'], ['M']] }] } });
    return r.abort();
  });
  await page.goto(`http://localhost:${server.address().port}/storm/#thu${opt.town === null ? '' : '-' + (opt.town || 'glencoe')}`);
  await page.clock.runFor(100);
  await page.waitForFunction(() => /Checked |Couldn’t|Can’t/.test(document.querySelector('#pick').textContent), null, { timeout: 15000, polling: 50 });
  const got = await page.evaluate(() => ({ big: document.querySelector('.big')?.innerText.replace(/\s+/g, ' ') || document.querySelector('#pick').innerText, claims: /No town in reach/.test(document.body.innerText), wide: document.documentElement.scrollWidth > innerWidth }));
  const ok = got.big === expect && !got.wide && !errors.length && !(opt.unknown && got.claims);
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: "${got.big}"${ok ? '' : ` (expected "${expect}")`}${opt.unknown && got.claims ? ' says no town gets enough when it does not know' : ''}${got.wide ? ' wider than the screen' : ''}${errors.length ? ' ' + errors.join('; ') : ''}`);
  await ctx.close();
}
const hours = (THU - START) / H, noonWed = Date.UTC(2026, 11, 23, 18);
const inches = (n) => n.toFixed(1) + ' inches', past = (noonWed - START) / H;
const before = Date.UTC(2026, 11, 22, 18);
await run('before the storm, NWS covers it all', before, { nwsFrom: before }, inches(hours * 0.2));
await run('before the storm, models down', before, { nwsFrom: before, models: false }, inches(hours * 0.2));
await run('mid-storm, models fill the hours NWS has dropped', noonWed, { nwsFrom: noonWed }, inches(past * 0.15 + (hours - past) * 0.2));
await run('mid-storm, models down: no total rather than a low one', noonWed, { nwsFrom: noonWed, models: false }, 'Can’t total the snow right now');
await run('mid-storm, models down, no town picked: says so, claims nothing', noonWed, { nwsFrom: noonWed, models: false, town: null, unknown: true }, 'Can’t total the snow right now. One of the forecast services isn’t answering. Tap Refresh in a few minutes.');
await run('NWS down: average of the models', before, { nws: false }, inches(hours * 0.15));
await run('Le Sueur shows the town, not the county trails', before, { nwsFrom: before, town: 'le-sueur' }, inches(hours * 0.2));
await run('Goodhue shows the town, not the county trails', before, { nwsFrom: before, town: 'goodhue' }, inches(hours * 0.2));
await run('everything down', before, { nws: false, models: false }, 'Couldn’t reach the weather services. Check your signal, then tap Refresh.');
await browser.close(); server.close();
if (bad) { console.error(bad + ' failed'); process.exit(1); }
