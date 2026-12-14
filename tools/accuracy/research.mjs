// Snow Outlook accuracy, "start from the research" (Dec 12, 2026).
//   NODE_USE_ENV_PROXY=1 node tools/accuracy/research.mjs     (writes research.md and research.json beside this file)
//
// Tests the setup forecasters already use, rather than searching for a mix from scratch:
//   - the National Blend of Models (NOAA's own calibrated blend, with its own snow-to-liquid ratio),
//   - Kuchera snow-to-liquid ratios on each model instead of Open-Meteo's flat 7:1,
//   - the app's current model part (average of ECMWF, GFS, GEM, ICON at 7:1) as the baseline.
// Light tuning only: which models go in the average. Chosen on last winter (fit), then scored on this season (check).
//
// Data:
//   Measured: NOAA GHCN-Daily snowfall via NCEI, median of each place's 3 best-reporting stations, station day 7 AM-7 AM.
//   1, 3 and 5 days ahead: Open-Meteo Previous Runs API. It has no upper-air temperatures, so Kuchera there uses the
//     2 m temperature only ("surface-only Kuchera"), which runs fluffy when there's a warm layer aloft.
//   Same-day run (0-1 day ahead): Open-Meteo Historical Forecast API, which has 925/850/700/500 hPa temperatures for
//     GFS, GEM and ICON (and ECMWF through ecmwf_ifs025 when present), so full Kuchera can be checked there.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kucheraRatio, KUCHERA_LEVELS } from './kuchera.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const CACHE = path.join(here, 'cache'); fs.mkdirSync(CACHE, { recursive: true });

const PLACES = [
  { name: 'Glencoe', lat: 44.769, lon: -94.152, bbox: [44.95, -94.40, 44.60, -93.95] },
  { name: 'Brainerd', lat: 46.358, lon: -94.201, bbox: [46.55, -94.45, 46.20, -93.95] },
  { name: 'Duluth', lat: 46.783, lon: -92.107, bbox: [46.95, -92.35, 46.65, -91.90] },
];
const FIT = ['2025-11-01', '2026-03-31'], CHECK = ['2026-11-01', '2026-12-11'];
const SEASONS = { fit: FIT, check: CHECK };
const M4 = [['ecmwf_ifs', 'ECMWF'], ['gfs_seamless', 'GFS'], ['gem_seamless', 'GEM'], ['icon_seamless', 'ICON']];
const NBM = 'ncep_nbm_conus';
const LEADS = [1, 3, 5];
const MM_IN = 1 / 25.4;

async function getJSON(url, file) {
  const f = path.join(CACHE, file);
  if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf8'));
  for (let t = 0; t < 6; t++) {
    const r = await fetch(url);
    const text = await r.text();
    if (r.ok) { fs.writeFileSync(f, text); return JSON.parse(text); }
    if (r.status === 429 || r.status >= 500) { console.log('wait', r.status, text.slice(0, 120)); await new Promise((res) => setTimeout(res, 20000 * (t + 1))); continue; }
    throw new Error(r.status + ' ' + url + ' ' + text.slice(0, 200));
  }
  throw new Error('gave up: ' + url);
}

/* ---------- measured snow ---------- */
async function observed(p) {
  const [n, w, s, e] = p.bbox, names = new Map(), obs = {}, count = {};
  for (const [a, b] of Object.values(SEASONS)) {
    const j = await getJSON(`https://www.ncei.noaa.gov/access/services/search/v1/data?dataset=daily-summaries&bbox=${n},${w},${s},${e}&dataTypes=SNOW&startDate=${a}&endDate=${b}&limit=100`, `st-${p.name}-${a}-${b}.json`);
    for (const r of j.results || []) { const st = r.stations && r.stations[0]; if (st) names.set(st.id, st.name); }
    const ids = [...names.keys()].join(',');
    const o = await getJSON(`https://www.ncei.noaa.gov/access/services/data/v1?dataset=daily-summaries&stations=${ids}&dataTypes=SNOW&startDate=${a}&endDate=${b}&format=json&units=metric`, `obs-${p.name}-${a}-${b}.json`);
    for (const r of o) { if (r.SNOW == null || r.SNOW === '') continue; (obs[r.STATION] = obs[r.STATION] || {})[r.DATE] = +r.SNOW * MM_IN; count[r.STATION] = (count[r.STATION] || 0) + 1; }
  }
  const best = Object.keys(count).sort((x, y) => count[y] - count[x]).slice(0, 3), days = {}, med = {};
  for (const id of best) for (const [d, v] of Object.entries(obs[id])) (days[d] = days[d] || []).push(v);
  for (const [d, v] of Object.entries(days)) { v.sort((x, y) => x - y); med[d] = v[Math.floor(v.length / 2)]; }
  return { med, best: best.map((id) => ({ id, name: names.get(id), reports: count[id] })) };
}

/* ---------- forecasts ---------- */
// series[source][lead]['YYYY-MM-DDTHH'] = inches of snow in the hour ending then (local time)
function put(series, src, lead, times, arr) {
  if (!arr) return;
  const o = ((series[src] = series[src] || {})[lead] = (series[src] || {})[lead] || {});
  times.forEach((h, i) => { if (arr[i] != null) o[h.slice(0, 13)] = arr[i]; });
}
async function forecasts(p) {
  const series = {}, have = {};
  const q = `latitude=${p.lat}&longitude=${p.lon}&timezone=America%2FChicago&precipitation_unit=inch&temperature_unit=celsius`;
  for (const [a, b] of Object.values(SEASONS)) {
    // 1, 3, 5 days ahead
    const vars = LEADS.flatMap((l) => [`snowfall_previous_day${l}`, `temperature_2m_previous_day${l}`]).join(',');
    const j = await getJSON(`https://previous-runs-api.open-meteo.com/v1/forecast?${q}&hourly=${vars}&models=${[...M4.map((m) => m[0]), NBM].join(',')}&start_date=${a}&end_date=${b}`, `pr-${p.name}-${a}-${b}.json`);
    const t = j.hourly.time;
    for (const m of [...M4.map((x) => x[0]), NBM]) for (const l of LEADS) {
      const sn = j.hourly[`snowfall_previous_day${l}_${m}`], t2 = j.hourly[`temperature_2m_previous_day${l}_${m}`];
      put(series, m, l, t, sn);
      if (m !== NBM && sn && t2) put(series, m + '_ks', l, t, sn.map((v, i) => { if (v == null) return null; const r = kucheraRatio([t2[i]]); return r == null ? null : v * r / 7; }));
    }
    // same-day run, full Kuchera (lead "0")
    const hv = ['snowfall', ...KUCHERA_LEVELS].join(',');
    const h = await getJSON(`https://historical-forecast-api.open-meteo.com/v1/forecast?${q}&hourly=${hv}&models=${[...M4.map((m) => m[0]), NBM, 'ecmwf_ifs025'].join(',')}&start_date=${a}&end_date=${b}`, `hf-${p.name}-${a}-${b}.json`);
    const ht = h.hourly.time;
    for (const m of [...M4.map((x) => x[0]), NBM]) {
      const sn = h.hourly[`snowfall_${m}`];
      put(series, m, 0, ht, sn);
      if (m === NBM || !sn) continue;
      const tm = m === 'ecmwf_ifs' ? 'ecmwf_ifs025' : m;   // ecmwf_ifs has no pressure levels there; the 0.25° run of the same model does
      const lv = KUCHERA_LEVELS.map((k) => h.hourly[`${k}_${tm}`] || h.hourly[`${k}_${m}`]);
      const full = lv.slice(1).every((a) => a && a.filter((v) => v != null).length > a.length * 0.8);
      have[m] = full;
      put(series, m + '_k', 0, ht, sn.map((v, i) => { if (v == null) return null; const r = kucheraRatio(lv.map((a) => a && a[i])); return r == null ? null : v * r / 7; }));
      put(series, m + '_ks', 0, ht, sn.map((v, i) => { if (v == null) return null; const r = kucheraRatio([lv[0] && lv[0][i]]); return r == null ? null : v * r / 7; }));
    }
  }
  return { series, have };
}
// Station day D: the 24 hours ending 07:00 local on D. Times are local strings, handled as if UTC.
function window24(s, d) {
  if (!s) return null;
  const end = new Date(d + 'T07:00:00Z'); let sum = 0, n = 0;
  for (let k = 0; k < 24; k++) { const h = new Date(end.getTime() - k * 3600000).toISOString().slice(0, 13); if (s[h] != null) { sum += s[h]; n++; } }
  return n >= 20 ? sum : null;
}

/* ---------- scoring (same definitions as backtest.mjs) ---------- */
function score(pairs) {
  const hit = pairs.filter(([f, o]) => o >= 1 && f >= 0.5).length, miss = pairs.filter(([f, o]) => o >= 1 && f < 0.5).length;
  const fa = pairs.filter(([f, o]) => f >= 1 && o < 0.5).length, fcEv = pairs.filter(([f]) => f >= 1).length;
  const wet = pairs.filter(([f, o]) => f >= 0.1 || o >= 0.1), mae = wet.reduce((s, [f, o]) => s + Math.abs(f - o), 0) / Math.max(1, wet.length);
  const sf = pairs.reduce((s, [f]) => s + f, 0), so = pairs.reduce((s, [, o]) => s + o, 0);
  return { days: pairs.length, snowDays: hit + miss, fcDays: fcEv, caught: hit + miss ? hit / (hit + miss) : null, falseAlarms: fcEv ? fa / fcEv : null, mae, bias: so ? sf / so : null };
}
// One number for picking (fit season only): caught minus false alarms minus how far the season total is off (log scale).
const skill = (r) => (r.caught ?? 0) - (r.falseAlarms ?? 0) - (r.bias ? Math.abs(Math.log(r.bias)) : 1);

/* ---------- run ---------- */
const data = [];
for (const p of PLACES) {
  const o = await observed(p), f = await forecasts(p);
  data.push({ p, ...o, ...f });
  console.log(p.name, 'stations:', o.best.map((b) => `${b.name} (${b.reports})`).join('; '), '| full Kuchera:', JSON.stringify(f.have));
}
const inSeason = (d, [a, b]) => d >= a && d <= b;
// pairs for a source function over all places (pooled) or one place
function pairs(fn, lead, season, place) {
  const out = [];
  for (const x of data) {
    if (place && x.p.name !== place) continue;
    for (const d of Object.keys(x.med).sort()) {
      if (!inSeason(d, SEASONS[season])) continue;
      const v = fn(x.series, lead, d);
      if (v != null) out.push([v, x.med[d]]);
    }
  }
  return out;
}
const one = (m) => (s, l, d) => window24(s[m] && s[m][l], d);
const avg = (ids) => (s, l, d) => { const v = ids.map((m) => window24(s[m] && s[m][l], d)); return v.every((x) => x != null) ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const ids4 = M4.map((m) => m[0]);
const subsets = []; for (let k = 1; k < 16; k++) subsets.push(ids4.filter((_, i) => k & (1 << i)));
const short = (ids) => ids.map((m) => M4.find((x) => x[0] === m)[1]).join('+');

const SOURCES = {};
for (const [m, n] of M4) { SOURCES[m] = n + ' at 7:1'; SOURCES[m + '_ks'] = n + ', surface-only Kuchera'; SOURCES[m + '_k'] = n + ', full Kuchera'; }
SOURCES[NBM] = 'National Blend of Models';
const results = [];
const LEADS_ALL = [0, ...LEADS];
for (const lead of LEADS_ALL) {
  const rows = [
    ['current', 'Current app models: 4-model average at 7:1', avg(ids4)],
    ['nbm', 'National Blend of Models', one(NBM)],
    ['avg4_ks', '4-model average, surface-only Kuchera', avg(ids4.map((m) => m + '_ks'))],
  ];
  if (lead === 0) rows.push(['avg4_k', '4-model average, full Kuchera', avg(ids4.map((m) => m + '_k'))]);
  for (const [m, n] of M4) { rows.push([m, n + ' at 7:1', one(m)]); rows.push([m + '_ks', n + ', surface-only Kuchera', one(m + '_ks')]); if (lead === 0) rows.push([m + '_k', n + ', full Kuchera', one(m + '_k')]); }
  // light tuning: best subset of models, chosen on last winter (pooled over the 3 places)
  for (const kind of lead === 0 ? ['', '_ks', '_k'] : ['', '_ks']) {
    let best = null;
    for (const sub of subsets) {
      const r = score(pairs(avg(sub.map((m) => m + kind)), lead, 'fit'));
      if (r.days && (!best || skill(r) > best.s)) best = { sub, s: skill(r) };
    }
    if (best) rows.push([`tuned${kind || '_71'}`, `Tuned average (${short(best.sub)})${kind === '' ? ' at 7:1' : kind === '_ks' ? ', surface-only Kuchera' : ', full Kuchera'}`, avg(best.sub.map((m) => m + kind)), true]);
  }
  for (const [key, label, fn, tuned] of rows) for (const season of ['fit', 'check']) {
    results.push({ lead, key, label, tuned: !!tuned, season, place: 'All 3', ...score(pairs(fn, lead, season)) });
    for (const x of data) results.push({ lead, key, label, tuned: !!tuned, season, place: x.p.name, ...score(pairs(fn, lead, season, x.p.name)) });
  }
}
fs.writeFileSync(path.join(here, 'research.json'), JSON.stringify(results, null, 1));

/* ---------- report ---------- */
const pct = (v) => (v == null ? '–' : Math.round(v * 100) + '%');
const f2 = (v) => (v == null ? '–' : v.toFixed(2));
const leadName = (l) => (l === 0 ? 'Same-day run (0–1 day ahead)' : `${l} day${l > 1 ? 's' : ''} ahead`);
let md = `# Snow Outlook accuracy: testing the research setup\n\nGenerated ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC by \`tools/accuracy/research.mjs\`.\n\n`;
md += `Fit season (used only to pick the tuned average): ${FIT.join(' to ')}. Check season (held out): ${CHECK.join(' to ')}.\n`;
md += `Every row pools Glencoe, Brainerd and Duluth. **n** = days that measured 1 inch or more (the sample behind "Caught"); **fc** = days the source said 1 inch or more (the sample behind "False alarms").\n\n`;
md += `Definitions as in report.md: Caught = share of 1-inch days forecast at 0.5 inch or more; False alarms = share of the source's 1-inch days that measured under 0.5 inch; Typical miss = mean error on days either side had 0.1 inch; Total = forecast snow / measured snow.\n\n`;
for (const lead of LEADS_ALL) {
  md += `## ${leadName(lead)}\n\n| Source | Season | Caught (n) | False alarms (fc) | Typical miss | Total |\n|---|---|---|---|---|---|\n`;
  const keys = [...new Set(results.filter((r) => r.lead === lead).map((r) => r.key))];
  for (const k of keys) for (const season of ['fit', 'check']) {
    const r = results.find((x) => x.lead === lead && x.key === k && x.season === season && x.place === 'All 3');
    if (!r || !r.days) continue;
    md += `| ${season === 'fit' ? r.label : ''} | ${season === 'fit' ? 'last winter' : 'this season'} | ${pct(r.caught)} (${r.snowDays}) | ${pct(r.falseAlarms)} (${r.fcDays}) | ${f2(r.mae)} in | ${pct(r.bias)} |\n`;
  }
  md += '\n';
}
md += '## By place, 1 day ahead, both seasons together\n\n| Place | Source | Caught (n) | False alarms (fc) | Total |\n|---|---|---|---|---|\n';
for (const x of data) for (const k of ['current', 'nbm', 'avg4_ks', 'ecmwf_ifs']) {
  const pr = ['fit', 'check'].map((s) => results.find((r) => r.lead === 1 && r.key === k && r.season === s && r.place === x.p.name));
  const all = score([].concat(...['fit', 'check'].map((s) => pairs(k === 'current' ? avg(ids4) : k === 'nbm' ? one(NBM) : k === 'avg4_ks' ? avg(ids4.map((m) => m + '_ks')) : one(k), 1, s, x.p.name))));
  md += `| ${x.p.name} | ${pr[0].label} | ${pct(all.caught)} (${all.snowDays}) | ${pct(all.falseAlarms)} (${all.fcDays}) | ${pct(all.bias)} |\n`;
}
md += '\n## Stations\n\n' + data.map((x) => `- ${x.p.name}: ` + x.best.map((s) => `${s.name} (${s.id}, ${s.reports} reports)`).join('; ')).join('\n') + '\n';
fs.writeFileSync(path.join(here, 'research.md'), md);
console.log('wrote research.md');
