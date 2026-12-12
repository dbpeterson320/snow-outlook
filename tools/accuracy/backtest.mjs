// Snow Outlook accuracy check: what the forecasts said 1 and 3 days ahead vs what weather stations measured.
//   node tools/accuracy/backtest.mjs            (writes report.md and results.json beside this file)
// Forecasts: Open-Meteo's Previous Runs API (each model's forecast as it stood 1 and 3 days before).
// Measured: NOAA GHCN-Daily snowfall (official co-op and CoCoRaHS volunteer stations), via NCEI.
// Each station's "day" is the 24 hours ending at its 7 AM reading, so forecasts are summed over the same 24 hours.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(here, 'cache'); fs.mkdirSync(CACHE, { recursive: true });

const PLACES = [
  { name: 'Glencoe', lat: 44.769, lon: -94.152, bbox: [44.95, -94.40, 44.60, -93.95] },
  { name: 'Brainerd', lat: 46.358, lon: -94.201, bbox: [46.55, -94.45, 46.20, -93.95] },
  { name: 'Duluth', lat: 46.783, lon: -92.107, bbox: [46.95, -92.35, 46.65, -91.90] },
];
const SEASONS = [['2025-11-01', '2026-03-31'], ['2026-11-01', '2026-12-10']];
const MODELS = [['ecmwf_ifs025', 'ECMWF (what Windy shows first)'], ['gfs_seamless', 'GFS (US)'], ['gem_seamless', 'Canadian GEM'], ['icon_seamless', 'German ICON']];
const LEADS = [1, 3];
const MM_IN = 1 / 25.4;

async function getJSON(url, file) {
  const f = path.join(CACHE, file);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  for (let t = 0; t < 6; t++) {
    const r = await fetch(url);
    const text = await r.text();
    if (r.ok) { fs.writeFileSync(f, text); return JSON.parse(text); }
    if (r.status === 429 || r.status >= 500) { await new Promise((res) => setTimeout(res, 15000 * (t + 1))); continue; }
    throw new Error(r.status + ' ' + url + ' ' + text.slice(0, 200));
  }
  throw new Error('gave up: ' + url);
}

// Stations with snowfall reports in the place's box; keep the 3 with the most reports over the seasons.
async function stations(p) {
  const [n, w, s, e] = p.bbox, out = new Map();
  for (const [a, b] of SEASONS) {
    const j = await getJSON(`https://www.ncei.noaa.gov/access/services/search/v1/data?dataset=daily-summaries&bbox=${n},${w},${s},${e}&dataTypes=SNOW&startDate=${a}&endDate=${b}&limit=100`, `st-${p.name}-${a}.json`);
    for (const r of j.results || []) { const st = r.stations && r.stations[0]; if (st) out.set(st.id, st.name); }
  }
  return [...out.entries()].map(([id, name]) => ({ id, name }));
}
async function observed(p, list) {
  const obs = {}, count = {};
  for (const [a, b] of SEASONS) {
    const ids = list.map((x) => x.id).join(',');
    const j = await getJSON(`https://www.ncei.noaa.gov/access/services/data/v1?dataset=daily-summaries&stations=${ids}&dataTypes=SNOW&startDate=${a}&endDate=${b}&format=json&units=metric`, `obs-${p.name}-${a}.json`);
    for (const r of j) { if (r.SNOW == null || r.SNOW === '') continue; (obs[r.STATION] = obs[r.STATION] || {})[r.DATE] = +r.SNOW * MM_IN; count[r.STATION] = (count[r.STATION] || 0) + 1; }
  }
  // the place's value for a day: the median of its best-reporting stations that reported that day
  const best = Object.keys(count).sort((x, y) => count[y] - count[x]).slice(0, 3);
  const days = {};
  for (const id of best) for (const [d, v] of Object.entries(obs[id])) (days[d] = days[d] || []).push(v);
  const med = {};
  for (const [d, v] of Object.entries(days)) { v.sort((x, y) => x - y); med[d] = v[Math.floor(v.length / 2)]; }
  return { med, best: best.map((id) => ({ id, name: (list.find((x) => x.id === id) || {}).name, reports: count[id] })) };
}
async function forecasts(p) {
  const fc = {};   // model -> lead -> 'YYYY-MM-DDTHH' -> inches
  for (const [a, b] of SEASONS) {
    const vars = ['snowfall', ...LEADS.map((l) => 'snowfall_previous_day' + l)].join(',');
    const j = await getJSON(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&hourly=${vars}&models=${MODELS.map((m) => m[0]).join(',')}&start_date=${a}&end_date=${b}&precipitation_unit=inch&timezone=America%2FChicago`, `fc-${p.name}-${a}.json`);
    const t = j.hourly.time;
    for (const [m] of MODELS) for (const l of LEADS) {
      const arr = j.hourly[`snowfall_previous_day${l}_${m}`];
      if (!arr) continue;
      const o = ((fc[m] = fc[m] || {})[l] = (fc[m] || {})[l] || {});
      t.forEach((h, i) => { if (arr[i] != null) o[h.slice(0, 13)] = arr[i]; });
    }
  }
  return fc;
}
// The station day D covers 07:00 on D-1 to 07:00 on D (each hourly value covers the hour before its time stamp).
function window24(series, d) {
  const end = new Date(d + 'T07:00:00Z'); let s = 0, n = 0;
  for (let k = 0; k < 24; k++) { const h = new Date(end.getTime() - k * 3600000).toISOString().slice(0, 13); if (series[h] != null) { s += series[h]; n++; } }
  return n >= 20 ? s : null;
}
function score(pairs) {   // pairs: [forecast, observed] in inches, both for the same 24 hours
  const ev = 1.0, hit = pairs.filter(([f, o]) => o >= ev && f >= ev - 0.5).length, miss = pairs.filter(([f, o]) => o >= ev && f < ev - 0.5).length;
  const fa = pairs.filter(([f, o]) => f >= ev && o < 0.5).length, fcEv = pairs.filter(([f]) => f >= ev).length;
  const wet = pairs.filter(([f, o]) => f >= 0.1 || o >= 0.1), mae = wet.reduce((s, [f, o]) => s + Math.abs(f - o), 0) / Math.max(1, wet.length);
  const sf = pairs.reduce((s, [f]) => s + f, 0), so = pairs.reduce((s, [, o]) => s + o, 0);
  return { days: pairs.length, snowDays: hit + miss, caught: hit + miss ? hit / (hit + miss) : null, falseAlarms: fcEv ? fa / fcEv : null, mae, bias: so ? sf / so : null, fcTotal: sf, obsTotal: so };
}

const results = [];
for (const p of PLACES) {
  const list = await stations(p), { med, best } = await observed(p, list), fc = await forecasts(p);
  const days = Object.keys(med).sort();
  for (const l of LEADS) {
    const src = {};
    for (const [m] of MODELS) src[m] = days.map((d) => [fc[m] && fc[m][l] ? window24(fc[m][l], d) : null, med[d]]);
    src.avg4 = days.map((d, i) => { const v = MODELS.map(([m]) => src[m][i][0]).filter((x) => x != null); return [v.length === MODELS.length ? v.reduce((a, b) => a + b, 0) / v.length : null, med[d]]; });
    src.avg3 = days.map((d, i) => { const v = MODELS.slice(1).map(([m]) => src[m][i][0]).filter((x) => x != null); return [v.length === 3 ? v.reduce((x, y) => x + y, 0) / 3 : null, med[d]]; });
    for (const [k, rows] of Object.entries(src)) results.push({ place: p.name, lead: l, source: k, stations: best, ...score(rows.filter(([f, o]) => f != null && o != null)) });
  }
  console.log(p.name, 'stations:', best.map((b) => `${b.name} (${b.reports})`).join('; '));
}
fs.writeFileSync(path.join(here, 'results.json'), JSON.stringify(results, null, 1));

// ---------- report ----------
const name = (k) => k === 'avg4' ? 'Average of 4 models (Snow Outlook after the NWS days)' : k === 'avg3' ? 'Average of GFS, GEM and ICON' : MODELS.find((m) => m[0] === k)[1];
const pct = (v) => v == null ? '–' : Math.round(v * 100) + '%';
const f2 = (v) => v == null ? '–' : v.toFixed(2);
let md = `# Snow Outlook accuracy check\n\nGenerated ${new Date().toISOString().slice(0, 10)} by \`tools/accuracy/backtest.mjs\`. Seasons: ${SEASONS.map((s) => s.join(' to ')).join(', ')}.\n\n`;
md += `## The bar for the app stores (proposed Dec 12, 2026)\n\nFor 1 day ahead, at Glencoe, Brainerd and Duluth, the snow Snow Outlook shows should:\n\n1. catch at least 75% of days that measure 1 inch or more,\n2. be a false alarm on no more than 30% of the days it says 1 inch or more,\n3. add up to between 80% and 125% of the snow measured over the season, and\n4. do at least as well as ECMWF, the model Windy shows first.\n\nWhat this can't test yet: the National Weather Service forecast, which the app uses for the next few days in the US. Its past point forecasts aren't in these archives, so it has to be recorded day by day from now on and scored the same way.\n\n`;
md += 'Each row compares what a source forecast for a station day (7 AM to 7 AM) 1 or 3 days ahead with the median of the place\'s best-reporting snowfall stations.\n\n';
md += '- **Caught**: of the days that measured 1 inch or more, the share the forecast had at 0.5 inch or more. Higher is better.\n- **False alarms**: of the days the forecast said 1 inch or more, the share that measured under half an inch. Lower is better.\n- **Typical miss**: average error in inches on days where either side had at least a tenth of an inch. Lower is better.\n- **Total vs measured**: all forecast snow divided by all measured snow. 100% is right on; over 100% runs high.\n\n';
for (const p of PLACES) for (const l of LEADS) {
  const rows = results.filter((r) => r.place === p.name && r.lead === l);
  if (!rows.length) continue;
  const ref = rows.reduce((a, b) => (b.days > a.days ? b : a));
  md += `## ${p.name}, ${l} day${l > 1 ? 's' : ''} ahead\n\n${ref.snowDays} days with 1 inch or more measured, ${ref.days} days compared.\n\n| Source | Caught | False alarms | Typical miss | Total vs measured |\n|---|---|---|---|---|\n`;
  for (const r of rows) md += r.days ? `| ${name(r.source)} | ${pct(r.caught)} | ${pct(r.falseAlarms)} | ${f2(r.mae)} in | ${pct(r.bias)} |\n` : `| ${name(r.source)} | no archived forecasts yet | | | |\n`;
  md += '\n';
}
md += '## Stations used\n\n' + PLACES.map((p) => `- ${p.name}: ` + (results.find((r) => r.place === p.name) || { stations: [] }).stations.map((s) => `${s.name} (${s.id}, ${s.reports} reports)`).join('; ')).join('\n') + '\n';
fs.writeFileSync(path.join(here, 'report.md'), md);
console.log('wrote report.md');
