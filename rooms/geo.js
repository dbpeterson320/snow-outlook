/* Shared geometry for the plan page and the room scanner.
   All sizes are inches. x runs right, y runs down the screen.
   A room is the inside face of its walls: pts [[x,y],...] clockwise as drawn,
   so standing inside and facing wall i, its first corner is on your left. */
(function (root) {
  'use strict';
  const G = {};
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const hyp = (a) => Math.hypot(a[0], a[1]);
  const at = (p, d, k) => [p[0] + d[0] * k, p[1] + d[1] * k];
  G.nid = () => 'n' + Math.random().toString(36).slice(2, 9);
  G.num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);

  G.fmt = (inches, whole) => {
    if (!Number.isFinite(inches)) return '?';
    const neg = inches < 0 ? '-' : '';
    let q = Math.round(Math.abs(inches) * (whole ? 1 : 4)) / (whole ? 1 : 4);
    const ft = Math.floor(q / 12 + 1e-9); q -= ft * 12;
    const n = Math.floor(q + 1e-9), f = ['', '¼', '½', '¾'][Math.round((q - n) * 4)];
    return neg + (ft ? ft + "' " : '') + (n || !f ? n : '') + f + '"';
  };

  G.area = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  G.clockwise = (p) => (G.area(p) < 0 ? p.slice().reverse() : p.slice());
  G.bbox = (p) => { const x = p.map((a) => a[0]), y = p.map((a) => a[1]); return { x0: Math.min(...x), y0: Math.min(...y), x1: Math.max(...x), y1: Math.max(...y) }; };
  G.edge = (r, i) => {
    const n = r.pts.length, a = r.pts[((i % n) + n) % n], b = r.pts[(i + 1) % n], v = sub(b, a), L = hyp(v) || 1e-6, d = [v[0] / L, v[1] / L];
    return { a, b, L, d, out: [d[1], -d[0]] };
  };
  G.perim = (r) => r.pts.reduce((s, _, i) => s + G.edge(r, i).L, 0);
  G.inside = (p, q) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if ((a[1] > q[1]) !== (b[1] > q[1]) && q[0] < ((b[0] - a[0]) * (q[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  /* a point well inside, for labels and for starting a walk */
  G.middle = (p) => {
    const b = G.bbox(p); let best = null, bd = -1;
    const far = (q) => { let m = 1e9; for (let i = 0; i < p.length; i++) m = Math.min(m, G.segDist(q, p[i], p[(i + 1) % p.length])); return m; };
    for (let i = 1; i < 12; i++) for (let j = 1; j < 12; j++) {
      const q = [b.x0 + ((b.x1 - b.x0) * i) / 12, b.y0 + ((b.y1 - b.y0) * j) / 12];
      if (!G.inside(p, q)) continue;
      const m = far(q) - Math.hypot(q[0] - (b.x0 + b.x1) / 2, q[1] - (b.y0 + b.y1) / 2) * 0.02; if (m > bd) { bd = m; best = q; }
    }
    return best || p[0].slice();
  };
  G.segDist = (q, a, b) => { const v = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(q, a), v) / (dot(v, v) || 1))); return hyp(sub(q, at(a, v, t))); };
  G.simple = (p) => { /* no wall crosses another */
    const n = p.length, o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
    for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n];
      if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) return false;
    }
    return G.area(p) > 144;
  };

  /* Give wall i a new length. The far side of the room slides; every other wall keeps
     its length except the one opposite that has to give. Returns what gave. */
  G.setLen = (room, i, L, rooms) => {
    const n = room.pts.length, e = G.edge(room, i), k = L - e.L, tape = room.tape || {};
    if (!(L >= 6) || Math.abs(k) < 1e-6) return { ok: L >= 6 };
    let pick = -1, score = -1e9;
    for (let j = 0; j < n; j++) {
      if (j === i) continue; const f = G.edge(room, j);
      if (dot(f.d, e.d) > -0.94 || f.L + k < 6) continue;
      const s = f.L - (tape[j] ? 1e5 : 0); if (s > score) { score = s; pick = j; }
    }
    const pts = room.pts.map((p) => p.slice()), move = [k * e.d[0], k * e.d[1]];
    let gave = -1;
    if (pick < 0) { const m = (i + 1) % n; pts[m] = [pts[m][0] + move[0], pts[m][1] + move[1]]; }
    else { gave = pick; for (let m = (i + 1) % n; ; m = (m + 1) % n) { pts[m] = [pts[m][0] + move[0], pts[m][1] + move[1]]; if (m === pick) break; } }
    if (!G.simple(pts)) return { ok: false };
    const reach = Math.max(...room.pts.map((p) => dot(p, e.d)));
    G.carry(room, pts); room.pts = pts;
    /* rooms wholly past the side that moved go along, so they stay next to it */
    if (rooms) for (const s of rooms) if (s !== room && s.lv === room.lv && Math.min(...s.pts.map((p) => dot(p, e.d))) > reach - 1) G.shift(s, e.d[0] * k, e.d[1] * k);
    G.fitOpenings(room);
    return { ok: true, gave, broke: gave >= 0 && !!tape[gave] ? gave : -1 };
  };
  /* ---------- things in a room: {x, y} is the middle, a the turn, w across, d front to back ---------- */
  G.axes = (q) => { const c = Math.cos(q.a || 0), s = Math.sin(q.a || 0); return [[c, s], [-s, c]]; };
  G.box = (q, pad = 0) => { const [X, Y] = G.axes(q), w = q.w / 2 + pad, d = q.d / 2 + pad, f = (i, j) => [q.x + X[0] * i * w + Y[0] * j * d, q.y + X[1] * i * w + Y[1] * j * d]; return [f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)]; };
  G.hit = (p, q, ease = 0.5) => { /* do two boxes overlap by more than a hair */
    const A = G.box(p), B = G.box(q); for (const ax of [...G.axes(p), ...G.axes(q)]) { const a = A.map((v) => dot(v, ax)), b = B.map((v) => dot(v, ax)); if (Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b)) <= ease) return false; } return true; };
  G.holds = (pts, q, ease = 0.6) => { const b = G.box(q, -ease), n = b.length; for (let i = 0; i < n; i++) { const c = b[(i + 1) % n]; for (const t of [0, 0.25, 0.5, 0.75]) if (!G.inside(pts, [b[i][0] + (c[0] - b[i][0]) * t, b[i][1] + (c[1] - b[i][1]) * t])) return false; } return !pts.some((p) => G.inside(b, p)); };
  /* when a wall moves, what stands against it goes along */
  G.carry = (room, next) => { for (const q of room.items || []) for (let i = 0; i < room.pts.length; i++) { const e = G.edge(room, i), f = G.edge({ pts: next }, i), k = dot(sub(f.a, e.a), e.out); if (Math.abs(k) < 0.01 || Math.abs(dot(e.d, f.d)) < 0.999) continue; const near = Math.min(...G.box(q).map((p) => dot(sub(e.a, p), e.out))), s = dot(sub([q.x, q.y], e.a), e.d); if (near < 8 && s > -6 && s < e.L + 6) { q.x += e.out[0] * k; q.y += e.out[1] * k; } } };
  G.fitOpenings = (room) => { for (const o of room.ops || []) { const L = G.edge(room, o.e).L; o.w = Math.min(o.w, L); o.at = Math.max(0, Math.min(o.at, L - o.w)); } };

  G.moveWall = (room, i, d) => {
    const n = room.pts.length, e = G.edge(room, i), pts = room.pts.map((p) => p.slice()), j = (i + 1) % n;
    pts[i] = at(pts[i], e.out, d); pts[j] = at(pts[j], e.out, d);
    if (!G.simple(pts) || G.edge({ pts }, i).L < 6) return false;
    G.carry(room, pts); room.pts = pts; G.fitOpenings(room); return true;
  };
  G.scale = (rooms, f, o) => { for (const r of rooms) { r.pts = r.pts.map((p) => [o[0] + (p[0] - o[0]) * f, o[1] + (p[1] - o[1]) * f]); for (const q of r.ops || []) { q.at *= f; q.w *= f; } for (const q of r.items || []) { q.x = o[0] + (q.x - o[0]) * f; q.y = o[1] + (q.y - o[1]) * f; } } };
  G.shift = (room, dx, dy) => { room.pts = room.pts.map((p) => [p[0] + dx, p[1] + dy]); for (const q of room.items || []) { q.x += dx; q.y += dy; } };
  G.turn = (rooms, ang, o) => { const c = Math.cos(ang), s = Math.sin(ang); for (const r of rooms) { const f = (p) => { const x = p[0] - o[0], y = p[1] - o[1]; return [o[0] + x * c - y * s, o[1] + x * s + y * c]; }; r.pts = r.pts.map(f); for (const q of r.items || []) { [q.x, q.y] = f([q.x, q.y]); q.a = (q.a || 0) + ang; } } };

  /* the angle, within 45 degrees, that most of the wall length runs along */
  G.mainAngle = (rooms) => { let s = 0, c = 0; for (const r of rooms) for (let i = 0; i < r.pts.length; i++) { const e = G.edge(r, i), a = Math.atan2(e.d[1], e.d[0]) * 4; s += Math.sin(a) * e.L; c += Math.cos(a) * e.L; } return Math.atan2(s, c) / 4; };
  /* pull walls that are nearly square to exactly square, averaging the marks */
  G.square = (pts, tol) => {
    const n = pts.length, lim = Math.sin(((tol || 12) * Math.PI) / 180), px = pts.map((_, i) => i), py = px.slice();
    const f = (p, i) => { while (p[i] !== i) i = p[i]; return i; };
    for (let i = 0; i < n; i++) { const e = G.edge({ pts }, i), j = (i + 1) % n; if (Math.abs(e.d[0]) < lim) px[f(px, i)] = f(px, j); else if (Math.abs(e.d[1]) < lim) py[f(py, i)] = f(py, j); }
    const mean = (p, k) => pts.map((_, i) => { const g = pts.filter((_, j) => f(p, j) === f(p, i)); return g.reduce((s, q) => s + q[k], 0) / g.length; });
    const X = mean(px, 0), Y = mean(py, 1), out = pts.map((_, i) => [X[i], Y[i]]);
    return G.simple(out) ? out : pts.map((p) => p.slice());
  };

  /* For each room and wall: every opening in it, with a neighbour's door showing through.
     Also how thick each wall is, from the gap to the room behind it. */
  G.build = (rooms) => {
    const info = new Map();
    for (const r of rooms) info.set(r.id, r.pts.map((_, i) => ({ holes: [], gap: null })));
    const face = (r, i, s, k) => { /* wall k of s stands back to back with wall i of r */
      const e = G.edge(r, i), f = G.edge(s, k); if (dot(e.d, f.d) > -0.97) return null;
      const g = dot(sub(f.a, e.a), e.out); if (g < -2 || g > 18) return null;
      const u0 = dot(sub(f.b, e.a), e.d), u1 = dot(sub(f.a, e.a), e.d), lo = Math.max(0, u0), hi = Math.min(e.L, u1);
      return hi - lo > 6 ? { g: Math.max(0, g), lo, hi, f } : null;
    };
    for (const r of rooms) for (const o of r.ops || []) if (o.e < r.pts.length) info.get(r.id)[o.e].holes.push({ a: o.at, b: o.at + o.w, h: o.h, sill: o.sill || 0, kind: o.kind, o, r, own: true, twin: false, to: null });
    for (const r of rooms) r.pts.forEach((_, i) => {
      const I = info.get(r.id)[i];
      for (const s of rooms) if (s !== r) s.pts.forEach((__, k) => {
        const m = face(r, i, s, k); if (!m) return;
        if (I.gap === null || m.g < I.gap) I.gap = m.g;
        for (const h of I.holes) if (h.own) {
          const e = G.edge(r, i), A = dot(sub(at(e.a, e.d, h.b), m.f.a), m.f.d), B = dot(sub(at(e.a, e.d, h.a), m.f.a), m.f.d);
          const lo = Math.max(0, A), hi = Math.min(m.f.L, B); if (hi - lo < (h.b - h.a) * 0.5) continue;
          h.to = s; const K = info.get(s.id)[k], same = K.holes.find((x) => Math.min(x.b, hi) - Math.max(x.a, lo) > 0.4 * Math.min(x.b - x.a, hi - lo));
          if (same) { if (same.own) { same.to = r; if (rooms.indexOf(s) > rooms.indexOf(r)) same.twin = true; } }
          else K.holes.push({ a: lo, b: hi, h: h.h, sill: h.sill, kind: h.kind, o: h.o, r, own: false, twin: true, to: r });
        }
      });
    });
    return info;
  };

  /* the outside line of a room's walls: half the gap to a neighbour, or 5 inches */
  G.outer = (r, I) => {
    const n = r.pts.length, E = r.pts.map((_, i) => { const e = G.edge(r, i); e.t = I[i].gap === null ? 5 : Math.max(0.6, I[i].gap / 2); return e; });
    const Q = E.map((e, i) => {
      const f = E[(i + n - 1) % n], q = at(e.a, e.out, e.t), cr = f.d[0] * e.d[1] - f.d[1] * e.d[0]; if (Math.abs(cr) < 0.05) return q;
      const p = at(f.a, f.out, f.t), k = ((q[0] - p[0]) * e.d[1] - (q[1] - p[1]) * e.d[0]) / cr; return at(p, f.d, k);
    });
    return { E, Q };
  };

  /* Bring room B's door onto room A's door: turn B so the walls face, leave a wall's gap. */
  G.join = (A, oa, B, ob, gap, group) => {
    const e = G.edge(A, oa.e), mid = at(e.a, e.d, oa.at + oa.w / 2), f = G.edge(B, ob.e);
    const want = Math.atan2(-e.d[1], -e.d[0]) - Math.atan2(f.d[1], f.d[0]), o = at(f.a, f.d, ob.at + ob.w / 2);
    const all = group || [B]; G.turn(all, want, o);
    const g = at(mid, e.out, gap); for (const r of all) G.shift(r, g[0] - o[0], g[1] - o[1]);
  };

  /* Where a dragged room should land so its walls line up with the ones beside it */
  G.snap = (room, rooms, reach, gap) => {
    let bx = null, by = null;
    const tryit = (d, axis) => { if (Math.abs(d) > reach) return; if (axis) { if (by === null || Math.abs(d) < Math.abs(by)) by = d; } else if (bx === null || Math.abs(d) < Math.abs(bx)) bx = d; };
    for (let i = 0; i < room.pts.length; i++) {
      const e = G.edge(room, i), ax = Math.abs(e.d[0]) > 0.999 ? 1 : Math.abs(e.d[1]) > 0.999 ? 0 : -1; if (ax < 0) continue;
      for (const s of rooms) if (s !== room && s.lv === room.lv) for (let k = 0; k < s.pts.length; k++) {
        const f = G.edge(s, k), par = dot(e.d, f.d); if (Math.abs(par) < 0.999) continue;
        const c = f.a[ax] - e.a[ax], o = 1 - ax, lo = Math.max(Math.min(e.a[o], e.b[o]), Math.min(f.a[o], f.b[o])), hi = Math.min(Math.max(e.a[o], e.b[o]), Math.max(f.a[o], f.b[o]));
        if (par < 0) { if (hi - lo > 6) tryit(c - e.out[ax] * gap, ax); } else if (hi - lo > -40) tryit(c, ax);
      }
    }
    return [bx || 0, by || 0];
  };

  /* ---------- what a room needs ---------- */
  G.qty = (r, holes) => {
    const P = G.perim(r), A = Math.abs(G.area(r.pts)), H = r.h || 96, q = { floor: A / 144, perim: P / 12, wall: 0, base: 0, casing: 0, winTrim: 0, doors: 0, closets: [], windows: 0 };
    let holesArea = 0, off = 0;
    for (const list of holes) for (const h of list.holes) {
      const w = h.b - h.a, t = Math.min(h.h, H - h.sill); holesArea += w * t;
      if (h.kind === 'window') { q.windows++; q.winTrim += 2 * (w + t) + 18; continue; }
      off += w + (h.kind === 'door' || h.kind === 'closet' ? 5 : 0);
      if (h.kind !== 'open') q.casing += 2 * t + w + 9;
      if (h.kind === 'door' && h.own && !h.twin) q.doors++;
      if (h.kind === 'closet' && h.own) q.closets.push({ w: h.o.w, h: h.o.h, ok: !!h.o.ok });
    }
    q.wall = Math.max(0, (P * H - holesArea) / 144); q.base = Math.max(0, P - off) / 12; q.casing /= 12; q.winTrim /= 12;
    q.sheetsWall = Math.ceil((q.wall * 1.1) / 32); q.sheetsCeil = Math.ceil((q.floor * 1.1) / 32);
    q.gal = (q.wall * 2) / 375; q.galCeil = (q.floor * 2) / 375;
    return q;
  };

  /* ---------- scans ---------- */
  G.readScan = (text) => {
    let t = String(text || ''); const a = t.indexOf('{'), b = t.lastIndexOf('}'); if (a < 0 || b <= a) return null;
    let j; try { j = JSON.parse(t.slice(a, b + 1).replace(/[\u201c\u201d]/g, '"')); } catch (e) { return null; }
    if (!j || j.scan !== 1 || !Array.isArray(j.rooms)) return null;
    const out = [];
    for (const r of j.rooms.slice(0, 60)) {
      if (!Array.isArray(r.pts) || r.pts.length < 3 || r.pts.length > 60) continue;
      const pts = r.pts.map((p) => [G.num(p && p[0], NaN), G.num(p && p[1], NaN)]);
      if (pts.some((p) => !Number.isFinite(p[0]) || !Number.isFinite(p[1]) || Math.abs(p[0]) > 1e5 || Math.abs(p[1]) > 1e5)) continue;
      const n = pts.length, flip = G.area(pts) < 0, L0 = pts.map((p, i) => hyp(sub(pts[(i + 1) % n], p)));
      const ops = (Array.isArray(r.ops) ? r.ops : []).slice(0, 40).map((o) => {
        const k = { id: G.nid(), kind: ['door', 'closet', 'window', 'open'].includes(o.kind) ? o.kind : 'door', e: Math.round(G.num(o.e, -1)), at: G.num(o.at, 0), w: G.num(o.w, 32), h: G.num(o.h, 80), sill: G.num(o.sill, 0), hinge: 'l', swing: 'in', src: 'scan' };
        if (k.e < 0 || k.e >= n || !(k.w > 4) || !(k.h > 4)) return null;
        if (flip) { k.at = L0[k.e] - k.at - k.w; k.e = (2 * n - 2 - k.e) % n; }
        return k;
      }).filter(Boolean);
      const tape = {}; for (const k in r.tape || {}) { const i = +k; if (r.tape[k] && i >= 0 && i < n) tape[flip ? (2 * n - 2 - i) % n : i] = true; }
      out.push({ id: G.nid(), name: String(r.name || 'Room').slice(0, 40), h: G.num(r.h, 96), hsrc: r.h ? 'scan' : 'guess', pts: flip ? pts.reverse() : pts, ops, tape, ses: String(r.ses || 's').slice(0, 20), src: 'scan' });
    }
    return out.length ? out : null;
  };
  G.settleScan = (rooms) => { /* square each walk's rooms to the page */
    const by = {}; for (const r of rooms) (by[r.ses] = by[r.ses] || []).push(r);
    for (const k in by) { const g = by[k]; G.turn(g, -G.mainAngle(g), [0, 0]); for (const r of g) { r.pts = G.square(r.pts); G.fitOpenings(r); } }
    return Object.values(by);
  };

  G.tri = (p) => { /* ear clipping, returns triples of points */
    const v = p.map((q) => q.slice()), out = []; let guard = 0;
    while (v.length > 3 && guard++ < 500) {
      let cut = false;
      for (let i = 0; i < v.length; i++) {
        const a = v[(i + v.length - 1) % v.length], b = v[i], c = v[(i + 1) % v.length], cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
        if (cr <= 1e-9) { if (Math.abs(cr) <= 1e-9) { v.splice(i, 1); cut = true; break; } continue; }
        const s = (q, w, r) => (w[0] - q[0]) * (r[1] - q[1]) - (w[1] - q[1]) * (r[0] - q[0]);
        if (v.some((q) => q !== a && q !== b && q !== c && s(a, b, q) >= -1e-9 && s(b, c, q) >= -1e-9 && s(c, a, q) >= -1e-9)) continue;
        out.push([a, b, c]); v.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (v.length === 3) out.push(v); return out;
  };
  root.G = G; if (typeof module !== 'undefined') module.exports = G;
})(typeof self !== 'undefined' ? self : globalThis);
