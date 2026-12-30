// @ts-check
/* Room scanner. Runs in Chrome on Android with WebXR. No network calls; scans live in localStorage. */
'use strict';
{
const G = /** @type {any} */ (globalThis).G;
const $ = (/** @type {string} */ id) => /** @type {any} */ (document.getElementById(id));
const IN = 39.37007874, KEY = 'room-scans-1';
/** @typedef {[number,number,number]} V */
const add = (/** @type {V} */ a, /** @type {V} */ b, k = 1) => /** @type {V} */ ([a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]);
const cross = (/** @type {V} */ a, /** @type {V} */ b) => /** @type {V} */ ([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
const norm = (/** @type {V} */ a) => { const l = Math.hypot(...a) || 1; return /** @type {V} */ ([a[0] / l, a[1] / l, a[2] / l]); };

/* ---------- saved scans ---------- */
/** @type {any[]} */ let rooms = [];
try { const j = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(j)) rooms = j; } catch (e) { rooms = []; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(rooms)); } catch (e) { $('msg').textContent = 'This browser would not save the scan. Copy it before you close the page.'; } };
const text = () => JSON.stringify({ scan: 1, rooms: rooms.map((r) => ({ name: r.name, h: r.h && Math.round(r.h * 4) / 4, ses: r.ses, tape: r.tape, pts: r.pts.map((/** @type {number[]} */ p) => p.map((v) => Math.round(v * 10) / 10)), ops: r.ops.map((/** @type {any} */ o) => ({ kind: o.kind, e: o.e, at: Math.round(o.at * 10) / 10, w: Math.round(o.w * 10) / 10, h: Math.round(o.h * 10) / 10, sill: Math.round(o.sill * 10) / 10 })) })) });
const esc = (/** @type {any} */ s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');

function list() {
  $('none').hidden = rooms.length > 0; $('out').hidden = !rooms.length;
  $('rooms').innerHTML = rooms.map((r, n) => {
    const v = [{ ...r, pts: r.pts.map((/** @type {number[]} */ p) => p.slice()) }]; G.turn(v, -G.mainAngle(v), [0, 0]);
    const q = v[0], b = G.bbox(q.pts), pad = 26, f = Math.max(b.x1 - b.x0, b.y1 - b.y0) / 22;
    const walls = q.pts.map((/** @type {any} */ _, /** @type {number} */ i) => {
      const e = G.edge(q, i), m = [(e.a[0] + e.b[0]) / 2 + e.out[0] * f * 0.9, (e.a[1] + e.b[1]) / 2 + e.out[1] * f * 0.9];
      return `<text x="${m[0]}" y="${m[1]}" font-size="${f}" text-anchor="middle" dominant-baseline="central" font-weight="700" fill="currentColor">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] || i + 1}</text>`;
    }).join('');
    const ops = q.ops.map((/** @type {any} */ o) => { const e = G.edge(q, o.e), p = (/** @type {number} */ k) => `${e.a[0] + e.d[0] * k} ${e.a[1] + e.d[1] * k}`; return `<path d="M${p(o.at)}L${p(o.at + o.w)}" stroke="${o.kind === 'window' ? '#3f8fd0' : '#ffc91f'}" stroke-width="6"/>`; }).join('');
    return `<section class="room" data-n="${n}"><h3>${esc(r.name)}</h3><svg viewBox="${b.x0 - pad} ${b.y0 - pad} ${b.x1 - b.x0 + 2 * pad} ${b.y1 - b.y0 + 2 * pad}" role="img" aria-label="Outline of ${esc(r.name)}"><path d="M${q.pts.map((/** @type {number[]} */ p) => p.join(' ')).join('L')}Z" fill="none" stroke="currentColor" stroke-width="4"/>${ops}${walls}</svg>
<p class="note">${r.h ? 'Ceiling ' + G.fmt(r.h) + '. ' : 'Ceiling not marked. '}${r.ops.length} opening${r.ops.length === 1 ? '' : 's'}.${r.gap != null ? ' The room closed within ' + G.fmt(r.gap) + '.' : ''}</p>
${q.pts.map((/** @type {any} */ _, /** @type {number} */ i) => { const L = G.edge(q, i).L, ft = Math.floor((L + 0.05) / 12), inch = Math.round(Math.max(0, L - ft * 12) * 4) / 4; return `<div class="wall"><b>${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] || i + 1}</b><span class="note">${r.tape[i] ? 'Tape' : 'Camera'}</span><label class="u"><input inputmode="numeric" aria-label="Wall ${i + 1} feet" data-w="${i}" data-k="ft" value="${ft}"><i>ft</i></label><label class="u"><input inputmode="decimal" aria-label="Wall ${i + 1} inches" data-w="${i}" data-k="in" value="${inch}"><i>in</i></label></div>`; }).join('')}
<div class="row"><button data-del="${n}">Delete this room</button></div></section>`;
  }).join('');
  $('raw').value = rooms.length ? text() : '';
}
/** The first tape length in a room scales the room (and any others from the same walk not yet taped). Later ones fix that wall. */
function tape(/** @type {any} */ r, /** @type {number} */ i, /** @type {number} */ L) {
  const now = G.edge(r, i).L; if (!(L >= 6) || !(now > 0)) return 'That length looks too short.';
  const any = Object.keys(r.tape).length;
  if (!any) {
    const f = L / now; if (f < 0.7 || f > 1.4) return `That's a big change from ${G.fmt(now)}. Check the wall letter, or scan the room again.`;
    const g = rooms.filter((s) => s === r || (s.ses === r.ses && !Object.keys(s.tape).length)); G.scale(g, f, r.pts[0]); if (r.h && !r.hTape) for (const s of g) if (s.h) s.h *= f;
    r.tape[i] = true; return `Scaled ${g.length === 1 ? 'the room' : 'the ' + g.length + ' rooms from that walk'} to your tape.`;
  }
  const q = G.setLen(r, i, L); if (!q.ok) return "That length doesn't fit this room's shape.";
  r.tape[i] = true; return 'Wall set to your tape.';
}
$('rooms').addEventListener('change', (/** @type {any} */ ev) => {
  const t = ev.target, box = t.closest('.room'); if (!box || !t.dataset.k) return;
  const w = +t.dataset.w, g = (/** @type {string} */ k) => +String(box.querySelector(`[data-w="${w}"][data-k="${k}"]`).value).replace(',', '.');
  const L = g('ft') * 12 + g('in'); if (!Number.isFinite(L)) { $('msg').textContent = 'Type numbers only.'; return; }
  $('msg').textContent = tape(rooms[+box.dataset.n], w, L); save(); list();
});
let sure = 0;
$('rooms').addEventListener('click', (/** @type {any} */ ev) => { const b = ev.target.closest('[data-del]'); if (!b) return; if (b.dataset.sure) { rooms.splice(+b.dataset.del, 1); save(); list(); } else { b.dataset.sure = '1'; b.textContent = 'Tap again to delete'; } });
$('wipe').onclick = () => { if (Date.now() - sure < 5000) { rooms = []; save(); list(); $('wipe').textContent = 'Delete all scans'; } else { sure = Date.now(); $('wipe').textContent = 'Tap again to delete all'; } };
$('copy').onclick = () => { $('raw').hidden = false; $('raw').value = text(); const p = navigator.clipboard ? navigator.clipboard.writeText(text()) : Promise.reject(new Error('none')); p.then(() => { $('msg').textContent = 'Copied. Open your house plan, tap Add a room, then Paste a scan.'; }, () => { $('raw').select(); $('msg').textContent = 'Press and hold the text below to copy it.'; }); };

/* ---------- can this phone do it ---------- */
async function check() {
  const say = (/** @type {string} */ s, bad = true) => { $('can').textContent = s; $('can').className = bad ? 'bad' : ''; };
  if (!window.isSecureContext) return say('This page needs an https address to use the camera.');
  if (!navigator.xr) return say("This browser can't measure with the camera. Open this page in Chrome on your Android phone.");
  try {
    if (await navigator.xr.isSessionSupported('immersive-ar')) { say('Your phone is ready. Chrome will ask to use the camera.', false); $('start').disabled = false; }
    else say("This phone can't measure here yet. Update Chrome and install Google Play Services for AR from the Play Store, then reload. If it still says this, the phone can't do it, and you can type tape measure sizes into your house plan instead.");
  } catch (e) { say('This page is not allowed to use the camera for measuring here. Open its own address in Chrome.'); }
}

/* ---------- the scan ---------- */
/** @type {any} */ let S = null; /* the live session's state */
/** @type {WebGLRenderingContext|null} */ let gl = null;
/** @type {any} */ let P = null;
function setup(/** @type {WebGLRenderingContext} */ g) {
  const sh = (/** @type {number} */ t, /** @type {string} */ s) => { const o = /** @type {WebGLShader} */ (g.createShader(t)); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) || 'shader'); return o; };
  const p = /** @type {WebGLProgram} */ (g.createProgram());
  g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec3 p;attribute vec4 c;uniform mat4 v,j;varying vec4 k;void main(){k=c;gl_Position=j*v*vec4(p,1.);}'));
  g.attachShader(p, sh(g.FRAGMENT_SHADER, 'precision mediump float;varying vec4 k;void main(){gl_FragColor=vec4(k.rgb*k.a,k.a);}'));
  g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('link');
  P = { p, b: g.createBuffer(), a: g.getAttribLocation(p, 'p'), c: g.getAttribLocation(p, 'c'), v: g.getUniformLocation(p, 'v'), j: g.getUniformLocation(p, 'j') };
}
const YEL = [1, 0.79, 0.12, 1], WHT = [1, 1, 1, 0.95], RED = [1, 0.35, 0.22, 1], BLU = [0.4, 0.75, 1, 1], WALL = [1, 0.79, 0.12, 0.13];

/** where the camera points on the floor, or on a wall of the room being scanned */
function onFloor(/** @type {V} */ o, /** @type {V} */ d, /** @type {number} */ y) { if (d[1] > -0.05) return null; const t = (y - o[1]) / d[1]; return t > 0 && t < 12 ? add(o, d, t) : null; }
function onWall(/** @type {V} */ o, /** @type {V} */ d, /** @type {V[]} */ pts, only = -1) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    if (only >= 0 && i !== only) continue;
    const a = pts[i], b = pts[(i + 1) % pts.length], ux = b[0] - a[0], uz = b[2] - a[2], L = Math.hypot(ux, uz); if (L < 0.05) continue;
    const nx = uz / L, nz = -ux / L, k = d[0] * nx + d[2] * nz; if (Math.abs(k) < 1e-4) continue;
    const t = ((a[0] - o[0]) * nx + (a[2] - o[2]) * nz) / k; if (t <= 0.05 || t > 15) continue;
    const p = add(o, d, t), s = ((p[0] - a[0]) * ux + (p[2] - a[2]) * uz) / L; if (only < 0 && (s < -0.05 || s > L + 0.05)) continue;
    if (!best || t < best.t) best = { t, i, p, s: Math.max(0, Math.min(L, s)), L };
  }
  return best;
}
/** marked corners to a saved room, in inches on the plan (x right, z down the page) */
function finish(/** @type {any} */ s, /** @type {string} */ name) {
  const y = s.floor, pts = s.pts.map((/** @type {V} */ p) => [p[0] * IN, p[2] * IN]);
  const r = { id: G.nid(), name, pts, ses: s.ses, tape: {}, gap: s.gap == null ? null : s.gap * IN, h: s.ceil ? (s.ceil - y) * IN : 0,
    ops: s.ops.map((/** @type {any} */ o) => ({ kind: o.kind, e: o.i, at: Math.min(o.s0, o.s1) * IN, w: Math.abs(o.s1 - o.s0) * IN, h: (o.top - o.bot) * IN, sill: (o.bot - y) * IN })) };
  if (G.area(r.pts) < 0) { const n = r.pts.length; for (const o of r.ops) { const L = Math.hypot(r.pts[(o.e + 1) % n][0] - r.pts[o.e][0], r.pts[(o.e + 1) % n][1] - r.pts[o.e][1]); o.at = L - o.at - o.w; o.e = (2 * n - 2 - o.e) % n; } r.pts.reverse(); }
  rooms.push(r); save(); return r;
}
const NAMES = ['Bedroom 1', 'Bedroom 2', 'Bedroom 3', 'Bathroom', 'Hall', 'Living room', 'Kitchen', 'Stairs', 'Closet', 'Basement', 'Garage', 'Other'];
const fresh = (/** @type {any} */ s) => { s.step = s.floor == null ? 'floor' : 'corners'; s.pts = []; s.gap = null; s.ceil = 0; s.ops = []; s.kind = 'door'; s.half = null; s.aims = []; };
function ui() {
  if (!S) return; const st = S.step, h = $('hint'), m = $('mark'), n = $('next'), u = $('undo');
  u.hidden = st === 'floor' || st === 'name' || (st === 'corners' && !S.pts.length); n.hidden = st === 'floor' || st === 'name'; m.hidden = st === 'name';
  n.disabled = st === 'corners' && S.pts.length < 3; n.textContent = st === 'corners' ? 'Close room' : st === 'ceiling' ? 'Skip' : 'Room done';
  if (st === 'corners' && !S.pts.length) { n.disabled = false; n.textContent = 'Stop'; }
  m.textContent = { floor: "That's the floor", corners: 'Mark corner', ceiling: 'Mark the ceiling line', doors: S.half ? 'Mark the opposite corner' : 'Mark top left corner', name: '' }[/** @type {'floor'} */ (st)];
  h.textContent = { floor: 'Move the phone slowly over the floor until the ring lies flat on it.', corners: !S.pts.length ? 'Aim at the first corner, where two walls meet the floor.' : S.pts.length < 3 ? `${S.pts.length} marked. Go to the next corner in order.` : 'Next corner, or aim at the first one again to finish.', ceiling: 'Aim at the line where a wall meets the ceiling.', doors: S.half ? { window: 'Now aim at its bottom right corner.' }[/** @type {'window'} */ (S.kind)] || 'Now aim at its right side, at the floor.' : `Aim at the top left corner of a ${{ door: 'door', closet: 'closet', window: 'window', open: 'wide opening' }[/** @type {'door'} */ (S.kind)]}. ${S.ops.length} marked.`, name: 'Which room was that?' }[/** @type {'floor'} */ (st)];
  $('chips').innerHTML = st === 'doors' && !S.half ? [['door', 'Door'], ['closet', 'Closet'], ['window', 'Window'], ['open', 'Opening']].map(([k, t]) => `<button data-kind="${k}" aria-pressed="${S.kind === k}"${S.kind === k ? ' style="background:#fff;color:#17171a"' : ''}>${t}</button>`).join('') : st === 'name' ? NAMES.map((t) => `<button data-name="${t}">${t}</button>`).join('') : '';
}
/** the steadied aim: the middle of the last few frames */
const aim = () => { const a = S.aims; if (!a.length) return null; const w = a[a.length - 1], g = a.filter((/** @type {any} */ q) => q.i === w.i); const p = /** @type {V} */ ([0, 1, 2].map((k) => g.reduce((/** @type {number} */ s, /** @type {any} */ q) => s + q.p[k], 0) / g.length)); return { ...w, p, s: g.reduce((/** @type {number} */ s, /** @type {any} */ q) => s + (q.s || 0), 0) / g.length }; };
function mark() {
  const a = aim(); if (!a || S.lost) return;
  if (S.step === 'floor') { S.floor = a.p[1]; S.step = 'corners'; }
  else if (S.step === 'corners') {
    const f = S.pts[0], d = f ? Math.hypot(a.p[0] - f[0], a.p[2] - f[2]) : 9;
    if (S.pts.length >= 3 && d < 0.35) { S.gap = d; S.step = 'ceiling'; }
    else { const l = S.pts[S.pts.length - 1]; if (l && Math.hypot(a.p[0] - l[0], a.p[2] - l[2]) < 0.05) return; S.pts.push(a.p); }
  } else if (S.step === 'ceiling') { if (a.p[1] - S.floor < 1.5) { S.say = 'That looks too low for a ceiling. Aim higher.'; return; } S.ceil = a.p[1]; S.step = 'doors'; }
  else if (S.step === 'doors') {
    if (!S.half) S.half = { i: a.i, s: a.s, y: a.p[1] };
    else {
      const w = S.kind === 'window', o = { kind: S.kind, i: S.half.i, s0: S.half.s, s1: a.s, top: Math.max(S.half.y, a.p[1]), bot: w ? Math.min(S.half.y, a.p[1]) : S.floor };
      if (Math.abs(o.s1 - o.s0) < 0.2 || o.top - o.bot < 0.2) { S.say = 'Those two marks are too close together. Mark the opposite corner again.'; return; }
      S.ops.push(o); S.half = null;
    }
  }
  S.aims = []; S.say = ''; if (navigator.vibrate) navigator.vibrate(25); ui();
}
function undo() { S.say = ''; if (S.step === 'corners') S.pts.pop(); else if (S.step === 'ceiling') { S.step = 'corners'; S.gap = null; } else if (S.half) S.half = null; else if (S.ops.length) S.ops.pop(); else { S.step = 'ceiling'; S.ceil = 0; } S.aims = []; ui(); }
function next() { S.aims = []; S.say = ''; if (S.step === 'corners') { if (!S.pts.length) return void S.session.end(); if (S.pts.length < 3) return; S.step = 'ceiling'; } else if (S.step === 'ceiling') S.step = 'doors'; else if (S.step === 'doors') { S.half = null; S.step = 'name'; } ui(); }
$('mark').onclick = mark; $('undo').onclick = undo; $('next').onclick = next;
$('chips').onclick = (/** @type {any} */ ev) => { const b = ev.target.closest('button'); if (!b || !S) return; if (b.dataset.kind) S.kind = b.dataset.kind; if (b.dataset.name) { let t = b.dataset.name, k = 2; while (rooms.some((r) => r.name === t)) t = b.dataset.name + ' (' + k++ + ')'; finish(S, t); fresh(S); S.say = t + ' saved. Walk to the next room, or tap Stop.'; } ui(); };

async function begin() {
  $('start').disabled = true; $('msg').textContent = '';
  try {
    const session = await /** @type {XRSystem} */ (navigator.xr).requestSession('immersive-ar', { requiredFeatures: ['hit-test', 'dom-overlay'], domOverlay: { root: $('ov') } });
    S = { session, ses: G.nid(), floor: null, say: '', lost: false }; fresh(S);
    session.addEventListener('end', () => { S = null; $('ov').hidden = true; $('page').hidden = false; $('start').disabled = false; list(); });
    $('ov').hidden = false; $('page').hidden = true; ui();
    if (!gl) { gl = /** @type {WebGLRenderingContext|null} */ (document.createElement('canvas').getContext('webgl', { xrCompatible: true, alpha: true })); if (!gl) throw new Error('webgl'); setup(gl); }
    const layer = new XRWebGLLayer(session, gl); await session.updateRenderState({ baseLayer: layer });
    const ref = await session.requestReferenceSpace('local'), eye = await session.requestReferenceSpace('viewer');
    const hits = await /** @type {any} */ (session).requestHitTestSource({ space: eye });
    const loop = (/** @type {number} */ _t, /** @type {XRFrame} */ fr) => { if (!S || S.session !== session) return; session.requestAnimationFrame(loop); frame(fr, ref, hits, layer); };
    session.requestAnimationFrame(loop);
  } catch (e) {
    const n = /** @type {any} */ (e).name; if (S) S.session.end().catch(() => {}); $('start').disabled = false; $('ov').hidden = true; $('page').hidden = false;
    $('msg').textContent = n === 'NotAllowedError' ? 'Chrome was not allowed to use the camera. Tap Start again and choose Allow.' : 'Scanning did not start (' + (n || 'error') + '). Update Chrome and Google Play Services for AR, then try again.';
  }
}
$('start').onclick = begin;
document.addEventListener('beforexrselect', (e) => { if (/** @type {any} */ (e.target).closest('button')) e.preventDefault(); });

function frame(/** @type {XRFrame} */ fr, /** @type {XRReferenceSpace} */ ref, /** @type {any} */ hits, /** @type {XRWebGLLayer} */ layer) {
  const g = /** @type {WebGLRenderingContext} */ (gl), pose = fr.getViewerPose(ref);
  g.bindFramebuffer(g.FRAMEBUFFER, layer.framebuffer); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
  S.lost = !pose || pose.emulatedPosition; if (!pose) { hud(null, null); return; }
  const m = pose.transform.matrix, o = /** @type {V} */ ([m[12], m[13], m[14]]), d = norm([-m[8], -m[9], -m[10]]);
  /** @type {any} */ let a = null;
  if (S.step === 'floor') {
    for (const h of fr.getHitTestResults(hits)) { const p = h.getPose(ref); if (!p) continue; const q = p.transform.matrix; if (q[5] > 0.9 && o[1] - q[13] > 0.5 && o[1] - q[13] < 2.6) { a = { p: [q[12], q[13], q[14]], i: -1 }; break; } }
  } else if (S.step === 'corners') { const p = onFloor(o, d, S.floor); if (p) a = { p, i: -1 }; }
  else if (S.step === 'ceiling' || S.step === 'doors') a = onWall(o, d, S.pts, S.half ? S.half.i : -1);
  if (a) { a.far = Math.hypot(a.p[0] - o[0], a.p[1] - o[1], a.p[2] - o[2]); S.aims.push(a); if (S.aims.length > 8) S.aims.shift(); } else S.aims = [];
  draw(g, pose, layer, o, aim()); hud(aim(), pose.views[0]);
}
function draw(/** @type {WebGLRenderingContext} */ g, /** @type {XRViewerPose} */ pose, /** @type {XRWebGLLayer} */ layer, /** @type {V} */ cam, /** @type {any} */ a) {
  /** @type {number[]} */ const D = []; const tri = (/** @type {V[]} */ p, /** @type {number[]} */ c) => { for (const q of p) D.push(...q, ...c); };
  const quad = (/** @type {V} */ p, /** @type {V} */ q, /** @type {V} */ r, /** @type {V} */ s, /** @type {number[]} */ c) => tri([p, q, r, p, r, s], c);
  const rib = (/** @type {V} */ p, /** @type {V} */ q, /** @type {number[]} */ c, w = 0.012) => { const mid = /** @type {V} */ ([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]), n = norm(cross(add(q, p, -1), add(cam, mid, -1))); quad(add(p, n, -w), add(q, n, -w), add(q, n, w), add(p, n, w), c); };
  const ring = (/** @type {V} */ c, /** @type {V} */ u, /** @type {V} */ v, /** @type {number} */ r, /** @type {number[]} */ k) => { for (let i = 0; i < 24; i++) { const f = (/** @type {number} */ j, /** @type {number} */ s) => add(add(c, u, Math.cos((j * Math.PI) / 12) * s), v, Math.sin((j * Math.PI) / 12) * s); quad(f(i, r), f(i + 1, r), f(i + 1, r * 0.78), f(i, r * 0.78), k); tri([c, f(i, r * 0.16), f(i + 1, r * 0.16)], k); } };
  const X = /** @type {V} */ ([1, 0, 0]), Y = /** @type {V} */ ([0, 1, 0]), Z = /** @type {V} */ ([0, 0, 1]);
  const pts = S.pts, closed = S.step !== 'corners' && S.step !== 'floor', top = S.ceil || (S.floor || 0) + 2.44;
  pts.forEach((/** @type {V} */ p, /** @type {number} */ i) => { const q = i < pts.length - 1 ? pts[i + 1] : closed ? pts[0] : null; if (q) { rib(p, q, YEL); if (closed) quad(p, q, [q[0], top, q[2]], [p[0], top, p[2]], WALL); } rib(p, [p[0], closed ? top : p[1] + 0.35, p[2]], WHT, 0.007); });
  for (const w of S.ops) { const p = pts[w.i], q = pts[(w.i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[2] - p[2]), at = (/** @type {number} */ s, /** @type {number} */ y) => /** @type {V} */ ([p[0] + ((q[0] - p[0]) * s) / L, y, p[2] + ((q[2] - p[2]) * s) / L]), k = w.kind === 'window' ? BLU : WHT; rib(at(w.s0, w.bot), at(w.s0, w.top), k); rib(at(w.s0, w.top), at(w.s1, w.top), k); rib(at(w.s1, w.top), at(w.s1, w.bot), k); rib(at(w.s1, w.bot), at(w.s0, w.bot), k); }
  if (a) {
    const last = pts[pts.length - 1]; if (S.step === 'corners' && last) rib(last, a.p, WHT, 0.008);
    if (S.step === 'floor' || S.step === 'corners') ring(a.p, X, Z, 0.09, S.lost ? RED : YEL);
    else { const p = pts[a.i], q = pts[(a.i + 1) % pts.length], u = norm([q[0] - p[0], 0, q[2] - p[2]]); ring(a.p, u, Y, 0.07, YEL); if (S.step === 'ceiling') rib(add(p, Y, a.p[1] - p[1]), add(q, Y, a.p[1] - q[1]), WHT, 0.008); if (S.half) { const h = add(add(p, u, S.half.s), Y, S.half.y - p[1]); ring(h, u, Y, 0.05, WHT); } }
  }
  if (!D.length) return;
  g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, P.b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(D), g.DYNAMIC_DRAW);
  g.enableVertexAttribArray(P.a); g.enableVertexAttribArray(P.c); g.vertexAttribPointer(P.a, 3, g.FLOAT, false, 28, 0); g.vertexAttribPointer(P.c, 4, g.FLOAT, false, 28, 12);
  g.disable(g.DEPTH_TEST); g.disable(g.CULL_FACE); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  for (const view of pose.views) { const v = /** @type {XRViewport} */ (layer.getViewport(view)); g.viewport(v.x, v.y, v.width, v.height); g.uniformMatrix4fv(P.v, false, view.transform.inverse.matrix); g.uniformMatrix4fv(P.j, false, view.projectionMatrix); g.drawArrays(g.TRIANGLES, 0, D.length / 7); }
}
function hud(/** @type {any} */ a, /** @type {XRView|null|undefined} */ view) {
  const pts = S.pts, last = pts[pts.length - 1]; let big = '';
  if (a && S.step === 'corners' && last) big = G.fmt(Math.hypot(a.p[0] - last[0], a.p[2] - last[2]) * IN);
  else if (a && S.step === 'ceiling') big = G.fmt((a.p[1] - S.floor) * IN);
  else if (a && S.half) big = G.fmt(Math.abs(a.s - S.half.s) * IN) + ' wide';
  $('big').textContent = big; $('mark').disabled = !a || S.lost;
  $('warn').textContent = S.lost ? 'Lost its place. Point at something with detail and move slowly.' : S.say || (!a ? { floor: 'Looking for the floor…', corners: 'Aim down at the floor.' }[/** @type {'floor'} */ (S.step)] || (S.step === 'name' ? '' : 'Aim at a wall of this room.') : a.far > 3.2 && S.step === 'corners' ? 'Step closer for a better measurement.' : '');
  const box = $('tags'), want = view ? pts.map((/** @type {V} */ p, /** @type {number} */ i) => { const q = pts[i + 1] || (S.step !== 'corners' ? pts[0] : null); if (!q || S.step === 'floor') return null; const c = [(p[0] + q[0]) / 2, p[1] + 0.12, (p[2] + q[2]) / 2, 1], M = view.transform.inverse.matrix, J = view.projectionMatrix, mul = (/** @type {Float32Array} */ K, /** @type {number[]} */ z) => [0, 1, 2, 3].map((r) => K[r] * z[0] + K[4 + r] * z[1] + K[8 + r] * z[2] + K[12 + r] * z[3]), s = mul(J, mul(M, c)); if (s[3] <= 0.05) return null; return { x: (s[0] / s[3] / 2 + 0.5) * innerWidth, y: (0.5 - s[1] / s[3] / 2) * innerHeight, t: G.fmt(Math.hypot(q[0] - p[0], q[2] - p[2]) * IN) }; }).filter(Boolean) : [];
  while (box.children.length < want.length) box.appendChild(document.createElement('span')); while (box.children.length > want.length) box.lastChild.remove();
  want.forEach((/** @type {any} */ w, /** @type {number} */ i) => { const e = box.children[i]; e.textContent = w.t; e.style.transform = `translate(${w.x.toFixed(1)}px,${w.y.toFixed(1)}px) translate(-50%,-50%)`; });
}
list(); check();
}
