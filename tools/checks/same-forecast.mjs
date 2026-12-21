// Check: Glencoe shows the same 3-day snow total everywhere in the app.
//
//   node tools/checks/same-forecast.mjs
//
// Loads the real index.html in a browser with every forecast service answered from made-up but realistic data
// (no network), at a fixed time, then reads "Next 3 days" up top, "3 days" in Your spots and "Next 3 d" in
// Best direction to ride. Fails if they differ from each other, or from the total worked out here independently
// (National Weather Service hours first, then the average of the 4 models). Also checks the window label.
// It writes the same made-up data to tools/checks/fixtures/ so the Android widget test can check the widgets
// get the same number (android/widgets/src/test/.../SameForecastTest.kt).
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Playwright: the copy installed on this machine (npm i playwright, or a global install)
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FIXTURES = path.join(ROOT, 'tools/checks/fixtures');
const H = 3600000;
const OFF = -6 * 3600;                         // Central Standard Time, seconds
const MODELS = ['ecmwf_ifs', 'gfs_seamless', 'gem_seamless', 'icon_seamless'];
const GLENCOE = { id: 'glencoe-44.769--94.152', name: 'Glencoe', region: 'Minnesota', lat: 44.769, lon: -94.152 };
const OTHERS = [
  { id: 'brainerd-46.358--94.201', name: 'Brainerd', region: 'Minnesota', lat: 46.358, lon: -94.201 },
  { id: 'duluth-46.783--92.107', name: 'Duluth', region: 'Minnesota', lat: 46.783, lon: -92.107 }
];

/* ---------- made-up weather, the same for a place and hour whichever request asks ---------- */
const placeKey = (lat, lon) => `${(+lat).toFixed(2)},${(+lon).toFixed(2)}`;
function seed(lat, lon) { return Math.abs(Math.sin(+lat * 12.9898 + +lon * 78.233) * 43758.5453) % 1; }
// A storm crossing Mon night to Wed, stronger to the east and north, each model a little different.
function modelSnow(lat, lon, model, utcHourEnd) {
  const m = MODELS.indexOf(model), sd = seed(lat, lon);
  const peak = Date.UTC(2026, 11, 23, 6) + (m - 1.5) * 3 * H + (sd - 0.5) * 8 * H;
  const width = (14 + m * 2) * H, x = (utcHourEnd - peak) / width;
  const size = 0.12 + 0.05 * m + 0.08 * sd + 0.03 * (+lat - 44.5) + 0.02 * (+lon + 94.2);
  const tail = 0.01 * (1 + Math.sin(utcHourEnd / H / 5 + m));   // light snow now and then, so every hour counts
  return Math.max(0, size * Math.exp(-x * x) + tail);
}
// NWS: 6-hour periods in millimeters, from the top of the current 6 hours, for `hours` hours.
function nwsPeriods(lat, lon, nowMs, hours) {
  const start = Math.floor(nowMs / (6 * H)) * 6 * H, out = [];
  for (let t = start; t < start + hours * H; t += 6 * H) {
    let inches = 0;
    for (let k = 1; k <= 6; k++) inches += 0.8 * modelSnow(lat, lon, 'gfs_seamless', t + k * H);
    out.push({ validTime: new Date(t).toISOString().replace('.000Z', '+00:00') + '/PT6H', value: Math.round(inches * 25.4 * 1000) / 1000 });
  }
  return out;
}
const localStamp = (utcMs) => new Date(utcMs + OFF * 1000).toISOString().slice(0, 16);
function hoursFrom(startUtc, n) { const t = []; for (let i = 0; i < n; i++) t.push(startUtc + i * H); return t; }
function todayStartUtc(nowMs) { return Math.floor((nowMs + OFF * 1000) / (24 * H)) * 24 * H - OFF * 1000; }

// An Open-Meteo answer for one place, shaped like the real one (keys per model, local times, inches).
function openMeteo(lat, lon, q, nowMs) {
  const past = +(q.get('past_days') || 0), days = +(q.get('forecast_days') || 7);
  const start = todayStartUtc(nowMs) - past * 24 * H, n = (past + days) * 24;
  const stamps = hoursFrom(start, n), models = (q.get('models') || 'best_match').split(',');
  const hourly = { time: stamps.map(localStamp) }, hourly_units = { time: 'iso8601', snowfall: 'inch' };
  const wanted = (q.get('hourly') || '').split(',').filter(Boolean);
  for (const m of models) for (const f of wanted) {
    hourly[`${f}_${m}`] = stamps.map((t) => f === 'snowfall' ? +modelSnow(lat, lon, m, t).toFixed(3)
      : f === 'temperature_2m' ? 20 + 6 * Math.sin((t / H - 15) / 24 * 2 * Math.PI)
      : f === 'snow_depth' ? 0.08 : f === 'weather_code' ? 73 : 0);
  }
  if (wanted.includes('snow_depth')) hourly_units.snow_depth = 'm';
  const out = { latitude: +lat, longitude: +lon, utc_offset_seconds: OFF, timezone: 'America/Chicago', hourly, hourly_units };
  const dwanted = (q.get('daily') || '').split(',').filter(Boolean);
  if (dwanted.length) {
    const dstarts = hoursFrom(start, past + days).map((_, i) => start + i * 24 * H);
    out.daily = { time: dstarts.map((t) => localStamp(t).slice(0, 10)) };
    out.daily_units = { snowfall_sum: 'inch' };
    for (const m of models) for (const f of dwanted) {
      out.daily[`${f}_${m}`] = dstarts.map((t) => {
        if (f === 'snowfall_sum') { let s = 0; for (let k = 1; k <= 24; k++) s += modelSnow(lat, lon, m, t + k * H); return +s.toFixed(3); }
        return f === 'weather_code' ? 73 : f === 'temperature_2m_max' ? 26 : f === 'temperature_2m_min' ? 14 : f === 'apparent_temperature_min' ? 3 : f === 'wind_gusts_10m_max' ? 22 : 0;
      });
    }
  }
  if (q.get('current')) {
    out.current = {};
    for (const m of models) for (const f of q.get('current').split(',')) out.current[`${f}_${m}`] = f === 'weather_code' ? 71 : 18;
  }
  return out;
}

// The 3-day total worked out here, without the app: hour by hour, NWS where its periods cover the hour, else the
// 4-model average. The window is the 72 hours after the top of the current hour, local time.
function expected72(lat, lon, nowMs, nws) {
  const top = Math.floor((nowMs + OFF * 1000) / H) * H - OFF * 1000;
  let total = 0;
  for (let k = 1; k <= 72; k++) {
    const end = top + k * H, start = end - H;
    const p = nws && nws.find((v) => { const [a] = v.validTime.split('/'); const s = Date.parse(a); return start >= s && end <= s + 6 * H; });
    if (p) total += p.value / 25.4 / 6;
    else total += MODELS.reduce((s, m) => s + +modelSnow(lat, lon, m, end).toFixed(3), 0) / MODELS.length;
  }
  return { total, end: localStamp(top + 72 * H) };
}
function fmtIn(v) { return v < 0.05 ? '0' : v >= 10 ? String(Math.round(v)) : v.toFixed(1); }
function through(local) {
  const hr = +local.slice(11, 13), day = (iso) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
  if (hr === 0) return 'through ' + day(new Date(Date.parse(local.slice(0, 10) + 'T00:00:00Z') - 24 * H).toISOString().slice(0, 10)) + ' midnight';
  return 'through ' + day(local.slice(0, 10)) + ' ' + (hr === 12 ? 'noon' : (hr % 12) + (hr < 12 ? ' AM' : ' PM'));
}

/* ---------- a small web server for the app's own files ---------- */
function serve() {
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
  const srv = http.createServer((req, res) => {
    const p = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' });
    fs.createReadStream(p).pipe(res);
  });
  return new Promise((r) => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function scenario(browser, base, name, nowIso, { nwsDown = false, nwsHours = 66, colorScheme = 'light', shots = '' } = {}) {
  const nowMs = Date.parse(nowIso);
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, serviceWorkers: 'block', timezoneId: 'America/Chicago', colorScheme, deviceScaleFactor: shots ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.setFixedTime(new Date(nowMs));
  await ctx.addInitScript(([spots, homeId]) => {
    localStorage.setItem('snowOutlook.spots.v1', JSON.stringify(spots));
    localStorage.setItem('snowOutlook.selected.v1', JSON.stringify(homeId));
    localStorage.setItem('snowOutlook.home.v1', JSON.stringify(homeId));
    localStorage.setItem('snowOutlook.radius.v1', '50');
  }, [[GLENCOE, ...OTHERS], GLENCOE.id]);

  await ctx.route('**/*', async (route) => {
    const u = new URL(route.request().url());
    if (u.origin === base) return route.continue();
    if (u.hostname === 'api.open-meteo.com') {
      const lats = u.searchParams.get('latitude').split(','), lons = u.searchParams.get('longitude').split(',');
      const all = lats.map((la, i) => openMeteo(la, lons[i], u.searchParams, nowMs));
      return route.fulfill({ json: all.length === 1 ? all[0] : all });
    }
    if (u.hostname === 'api.weather.gov' && u.pathname.startsWith('/points/')) {
      const [la, lo] = u.pathname.split('/')[2].split(',');
      return route.fulfill({ json: { properties: { forecastGridData: `https://api.weather.gov/gridpoints/MPX/${la},${lo}` } } });
    }
    if (u.hostname === 'api.weather.gov' && u.pathname.startsWith('/gridpoints/')) {
      if (nwsDown) return route.fulfill({ status: 500, body: 'down' });
      const [la, lo] = u.pathname.split('/')[3].split(',');
      return route.fulfill({ json: { properties: { snowfallAmount: { uom: 'wmoUnit:mm', values: nwsPeriods(la, lo, nowMs, nwsHours) } } } });
    }
    if (u.hostname === 'api.weather.gov' && u.pathname.startsWith('/alerts/')) return route.fulfill({ json: { features: [] } });
    if (u.hostname === 'data.rcc-acis.org') {   // snow on the ground measured by observers (2.6.0)
      return route.fulfill({ json: { data: [1.5, 2, 2, 2.5].map((v, k) => ({ meta: { name: 'Observer ' + (k + 1) }, data: [['1'], ['1'], [String(v)], ['M']] })) } });
    }
    if (u.hostname === 'mapservices.weather.noaa.gov') {
      return route.fulfill({ json: { results: [{ layerId: 3, attributes: { 'Service Pixel Value': '0.05' } }, { layerId: 2, attributes: { idp_validtime: '12/21/2026 12:00:00 PM' } }] } });
    }
    return route.abort();
  });

  await page.goto(base + '/index.html');
  await page.waitForSelector('table.cmp.dir tr.home', { timeout: 20000 });
  await page.waitForFunction(() => [...document.querySelectorAll('#compare tbody th button')].some((b) => b.textContent === 'Glencoe'));
  const got = await page.evaluate(() => {
    const dd = [...document.querySelectorAll('#hero .stats div')].find((d) => d.querySelector('dt').textContent === 'Next 3 days');
    const row = [...document.querySelectorAll('#compare tbody tr')].find((r) => r.querySelector('th button').textContent === 'Glencoe');
    const home = document.querySelector('table.cmp.dir tr.home');
    return {
      hero: dd && dd.querySelector('dd').textContent.replace(' in', ''),
      spots: row && row.querySelectorAll('td')[1].textContent,
      direction: home && home.querySelectorAll('td')[2].textContent,
      spotsNote: (document.querySelector('#compare p.sub') || {}).textContent || '',
      dirNote: [...document.querySelectorAll('#direction p.sub')].map((p) => p.textContent).join(' ')
    };
  });
  if (shots) {
    fs.mkdirSync(shots, { recursive: true });
    for (const id of ['hero', 'direction', 'compare']) await page.locator('#' + id).screenshot({ path: path.join(shots, `${id}-${colorScheme}.png`) });
  }
  await ctx.close();

  const nws = nwsDown ? null : nwsPeriods(GLENCOE.lat.toFixed(4), GLENCOE.lon.toFixed(4), nowMs, nwsHours);
  const exp = expected72(GLENCOE.lat, GLENCOE.lon, nowMs, nws), want = fmtIn(exp.total), label = through(exp.end);
  const problems = [];
  for (const k of ['hero', 'spots', 'direction']) if (got[k] !== want) problems.push(`${k} shows ${got[k]} in, expected ${want} in`);
  if (!got.spotsNote.includes(label)) problems.push(`Your spots doesn't say "${label}" (says: ${got.spotsNote})`);
  if (!got.dirNote.includes(label)) problems.push(`Best direction doesn't say "${label}" (says: ${got.dirNote})`);
  if (errors.length) problems.push('page errors: ' + errors.join('; '));
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${name}: up top ${got.hero}, Your spots ${got.spots}, Best direction ${got.direction}; expected ${want} in, ${label} (exact ${exp.total.toFixed(4)})`);
  problems.forEach((p) => console.log('       ' + p));
  return { ok: !problems.length, nowMs, exp, nws };
}

function writeFixtures(nowMs, exp, nws) {
  // What the widgets ask Open-Meteo for (Fetch.forecasts) and the NWS answer, for SameForecastTest.kt
  fs.mkdirSync(FIXTURES, { recursive: true });
  const q = new URLSearchParams({ hourly: 'snowfall', daily: 'snowfall_sum', models: MODELS.join(','), forecast_days: '8' });
  fs.writeFileSync(path.join(FIXTURES, 'glencoe-open-meteo.json'), JSON.stringify(openMeteo(GLENCOE.lat, GLENCOE.lon, q, nowMs)));
  fs.writeFileSync(path.join(FIXTURES, 'glencoe-nws.json'), JSON.stringify({ properties: { snowfallAmount: { uom: 'wmoUnit:mm', values: nws } } }));
  fs.writeFileSync(path.join(FIXTURES, 'glencoe-expected.json'), JSON.stringify({
    now: new Date(nowMs).toISOString(), next72: +exp.total.toFixed(6), shown: fmtIn(exp.total), through: through(exp.end)
  }, null, 2) + '\n');
}

const srv = await serve();
const base = `http://127.0.0.1:${srv.address().port}`;
const browser = await chromium.launch();
let ok = true, first;
try {
  // Mon Dec 21, 8:09 AM in Glencoe, when Derek saw three different numbers. NWS covers 66 hours, so the
  // 3-day window crosses from NWS to the model average, like it does for real.
  first = await scenario(browser, base, 'Mon 8:09 AM, NWS then models', '2026-12-21T14:09:00Z');
  ok = first.ok && ok;
  ok = (await scenario(browser, base, 'Mon 8:09 AM, NWS down', '2026-12-21T14:09:00Z', { nwsDown: true })).ok && ok;
  ok = (await scenario(browser, base, 'Tue 12:30 AM (window ends at midnight)', '2026-12-22T06:30:00Z', { nwsHours: 120 })).ok && ok;
  // SHOTS=<folder> also saves phone-size pictures of the three sections, light and dark
  if (process.env.SHOTS) for (const cs of ['light', 'dark']) {
    ok = (await scenario(browser, base, `Mon 8:09 AM, ${cs} mode pictures`, '2026-12-21T14:09:00Z', { colorScheme: cs, shots: process.env.SHOTS })).ok && ok;
  }
} finally {
  await browser.close();
  srv.close();
}
if (first) writeFixtures(first.nowMs, first.exp, first.nws);
console.log(ok ? 'PASS: Glencoe shows the same 3-day total everywhere.' : 'FAILED');
process.exit(ok ? 0 : 1);
