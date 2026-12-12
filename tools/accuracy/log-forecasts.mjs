// Saves today's snow forecasts for Glencoe, Brainerd and Duluth, so they can be scored later against what
// stations measured (backtest.mjs). The National Weather Service's past point forecasts aren't archived anywhere
// we can query, so this is the only way to score the source the app shows first in the US.
//   node tools/accuracy/log-forecasts.mjs <output folder>
// Writes <folder>/YYYY-MM-DDTHH.json: for each place and each station day (7 AM to 7 AM, Central) in the next
// 7 days, the forecast snow in inches from the NWS and from each model, plus how many days ahead it was.
import fs from 'node:fs';
import path from 'node:path';
import { KUCHERA_LEVELS, kucheraSnow } from './kuchera.mjs';

const OUT = process.argv[2] || 'forecast-log';
const PLACES = [
  { name: 'Glencoe', lat: 44.769, lon: -94.152 },
  { name: 'Brainerd', lat: 46.358, lon: -94.201 },
  { name: 'Duluth', lat: 46.783, lon: -92.107 },
];
// ncep_nbm_conus = NOAA's National Blend of Models, the bias-corrected blend the NWS forecast starts from
const MODELS = ['ncep_nbm_conus', 'ecmwf_ifs', 'ecmwf_ifs025', 'gfs_seamless', 'gem_seamless', 'icon_seamless', 'best_match'];
const UA = { 'User-Agent': 'SnowOutlook accuracy log (github.com/dbpeterson320/snow-outlook)', Accept: 'application/geo+json, application/json' };

async function getJSON(url) {
  for (let t = 0; t < 4; t++) {
    try { const r = await fetch(url, { headers: UA }); if (r.ok) return await r.json(); if (r.status < 500 && r.status !== 429) throw new Error(r.status + ' ' + url); } catch (e) { if (t === 3) throw e; }
    await new Promise((res) => setTimeout(res, 10000 * (t + 1)));
  }
}
// Central time offset for a date (CST -6, CDT -5): good enough for 7 AM station days in Minnesota.
function centralOffsetHours(d) { const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate(); const dstStart = 14 - new Date(Date.UTC(y, 2, 1)).getUTCDay() % 7, dstEnd = 7 - new Date(Date.UTC(y, 10, 1)).getUTCDay() % 7; const inDst = (m > 3 && m < 11) || (m === 3 && day >= dstStart) || (m === 11 && day < dstEnd); return inDst ? -5 : -6; }
// station day D = 7 AM Central on D-1 to 7 AM Central on D, as UTC milliseconds
function stationWindow(dayStr) { const end = new Date(dayStr + 'T07:00:00Z'); const off = centralOffsetHours(end); const endMs = end.getTime() - off * 3600000; return [endMs - 86400000, endMs]; }
function nextStationDays(now, n) { const out = []; const base = new Date(now.getTime() + centralOffsetHours(now) * 3600000); for (let k = 1; k <= n; k++) out.push(new Date(base.getTime() + k * 86400000).toISOString().slice(0, 10)); return out; }

function isoHours(s) { const m = String(s || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/); return m ? ((+m[1] || 0) * 24 + (+m[2] || 0) + (+m[3] || 0) / 60) * 3600000 : 0; }
// NWS snowfallAmount periods -> inches in a window, spreading each period evenly over its hours
function nwsInWindow(values, k, [a, b]) {
  let s = 0, covered = 0;
  for (const v of values) {
    const [t, d] = String(v.validTime || '').split('/'), start = Date.parse(t), dur = isoHours(d);
    if (!isFinite(start) || !dur || v.value == null) continue;
    const lap = Math.min(b, start + dur) - Math.max(a, start);
    if (lap > 0) { s += v.value * k * lap / dur; covered += lap; }
  }
  return covered >= 0.9 * (b - a) ? Math.round(s * 100) / 100 : null;   // only if the NWS forecast covers the whole day
}
function modelInWindow(times, arr, [a, b]) {
  let s = 0, n = 0;
  times.forEach((t, i) => { const ms = Date.parse(t + 'Z'); if (ms > a && ms <= b && arr[i] != null) { s += arr[i]; n++; } });
  return n >= 20 ? Math.round(s * 100) / 100 : null;
}

const now = new Date(), days = nextStationDays(now, 7), out = { savedAt: now.toISOString(), places: {} };
for (const p of PLACES) {
  const rec = { days: {} };
  try {
    const pt = await getJSON(`https://api.weather.gov/points/${p.lat},${p.lon}`);
    const g = await getJSON(pt.properties.forecastGridData);
    const sa = g.properties.snowfallAmount, uom = String(sa.uom || ''), k = /cm$/.test(uom) ? 1 / 2.54 : /in$/.test(uom) ? 1 : 1 / 25.4;
    rec.nwsUpdated = g.properties.updateTime;
    days.forEach((d) => { (rec.days[d] = rec.days[d] || {}).nws = nwsInWindow(sa.values || [], k, stationWindow(d)); });
  } catch (e) { rec.nwsError = String(e.message || e); }
  try {
    const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&hourly=snowfall,${KUCHERA_LEVELS.join(',')}&models=${MODELS.join(',')}&forecast_days=9&precipitation_unit=inch&timezone=GMT`);
    for (const m of MODELS) {
      const arr = j.hourly['snowfall_' + m]; if (!arr) continue;
      // the same snow at a Kuchera ratio, hour by hour, where the model has the temperatures to work it out
      const lv = KUCHERA_LEVELS.map((v) => j.hourly[v + '_' + m] || []);
      const ku = arr.map((x, i) => kucheraSnow(x, lv.map((a) => a[i])));
      days.forEach((d) => { const o = (rec.days[d] = rec.days[d] || {}); o[m] = modelInWindow(j.hourly.time, arr, stationWindow(d)); o[m + '_kuchera'] = modelInWindow(j.hourly.time, ku, stationWindow(d)); });
    }
  } catch (e) { rec.modelError = String(e.message || e); }
  days.forEach((d, i) => { (rec.days[d] = rec.days[d] || {}).lead = i + 1; });
  out.places[p.name] = rec;
}
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, now.toISOString().slice(0, 13) + '.json');
fs.writeFileSync(file, JSON.stringify(out, null, 1));
console.log('saved', file, Object.entries(out.places).map(([n, r]) => `${n}: ${r.nwsError ? 'NWS failed' : 'NWS ok'}, ${r.modelError ? 'models failed' : 'models ok'}`).join('; '));
