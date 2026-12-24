// Big Whoops. A sled race on a bumpy trail. ("Whoops" are the bumps in a snowmobile trail.)
(function (root) {
  var A = root.Art, LEN = 27000, BASE = 500;
  function sled(g, p, x, y, a, o) {
    var k = A.KINDS[p.kind], h = o.air || 0, s = o.s || 1; g.save(); A.oval(g, x, y + 34 * s, 74 * s, 16 * s, 'rgba(30,60,90,.28)'); g.translate(x, y - h); g.rotate(a); g.scale(s, s);
    A.line(g, 14, 30, 92, 30, 9, A.INK); A.line(g, 14, -4, 92, -4, 9, A.shade(A.INK, 0.25)); A.line(g, 92, 30, 104, 22, 9, A.INK); A.line(g, 92, -4, 104, -12, 9, A.shade(A.INK, 0.25));
    A.box(g, -88, 2, 100, 26, 12, '#25343c'); A.box(g, -76, -16, 70, 26, 10, '#3a4b55');
    A.poly(g, [-4, -22, 44, -26, 88, 2, 84, 26, 4, 28, -14, 8], k.hat); A.poly(g, [24, -25, 44, -26, 88, 2, 60, 2], A.shade(k.hat, 0.4)); A.poly(g, [8, -24, 30, -52, 38, -50, 34, -24], 'rgba(210,240,255,.8)');
    A.oval(g, 80, 8, 9, 7, '#fff7c2'); A.oval(g, -34, -30, 25, 28, k.fur); A.line(g, -28, -40, 12, -34, 11, A.shade(k.fur, -0.15));
    if (o.boost) { A.poly(g, [-90, 4, -150 - Math.random() * 30, 16, -90, 26], '#ffcf2e'); A.poly(g, [-90, 9, -122, 16, -90, 22], '#fff'); }
    g.restore(); A.head(g, p.kind, x - 34 * s, y - h - 76 * s, 92 * s, { look: 0.7, mouth: o.ouch ? 'o' : '', tilt: o.ouch ? Math.sin(o.ouch * 40) * 0.25 : a * 0.6 });
  }
  root.Games = root.Games || [];
  root.Games.push({
    id: 'race', name: 'Big Whoops', min: 1, tint: '#2c6fb0',
    line: 'Race snowmobiles down a bumpy trail to the cabin.',
    how: ['The sled drives itself. Steer up and down.', 'Stay on the trail. Deep snow is slow, and so are logs.', 'Red gas cans fill your boost. Save one for the bumps.'],
    icon: function (g, x, y, s) { sled(g, { kind: 'raccoon' }, x + s * 0.03, y - s * 0.3, -0.08, { s: s / 260, boost: true }); },
    make: function (tv, ps) {
      var i, seed = [], P = {}, order = [], time = -3.6, cam = 0, over = 0, count = 4, things = [], whoops = [], trees = [], puffs = [], groom = [];
      for (i = 0; i < 3; i++) seed.push(tv.rnd() * 6.28);
      function mid(x) { var e = Math.min(1, Math.max(0, (x - 900) / 1500)); return 570 + e * (150 * Math.sin(x / 1250 + seed[0]) + 90 * Math.sin(x / 560 + seed[1]) + 45 * Math.sin(x / 2900 + seed[2])); }
      function half(x) { return 185 + 34 * Math.sin(x / 1700 + seed[2]) + (ps.length > 4 ? 25 : 0); }
      for (i = 3600; i < LEN - 2500; i += 4300) whoops.push({ x: i + tv.rnd() * 700, w: 640 });
      function inWhoops(x) { for (var j = 0; j < whoops.length; j++) if (x > whoops[j].x && x < whoops[j].x + whoops[j].w) return whoops[j]; return null; }
      for (i = 1900; i < LEN - 700; i += 520 + tv.rnd() * 480) if (!inWhoops(i) && !inWhoops(i + 200)) things.push({ k: 'log', x: i, o: (tv.rnd() * 1.5 - 0.75) });
      for (i = 1300; i < LEN - 900; i += 950 + tv.rnd() * 500) things.push({ k: 'gas', x: i, o: (tv.rnd() * 1.4 - 0.7), by: {} });
      groom.push({ x: 7600, o: -0.45 }, { x: 16500, o: 0.45 });
      for (i = -600; i < LEN + 2600; i += 88) { var ts, side = tv.rnd() < 0.5 ? -1 : 1; ts = 120 + tv.rnd() * 110; trees.push({ x: i, y: mid(i) + side * (half(i) + (side > 0 ? 40 + ts * 1.35 : 150) + tv.rnd() * 330), s: ts }); }
      trees.sort(function (a, b) { return a.y - b.y; });
      ps.forEach(function (p, i) { var n = ps.length; P[p.pid] = { p: p, x: 260 - (i % 2) * 70, y: 570 + (i - (n - 1) / 2) * Math.min(80, 330 / n), vy: 0, v: 0, steer: 0, gas: 1, boost: 0, ouch: 0, air: 0, vz: 0, done: 0 }; });
      function lead() { var m = 0; ps.forEach(function (p) { m = Math.max(m, P[p.pid].x); }); return m; }
      function finish(a) { a.done = time; order.push(a); tv.sound(order.length === 1 ? 'win' : 'good'); tv.tell(a.p, { t: 'buzz', ms: 120 }); }
      return {
        P: P, time: function () { return time; }, order: order, mid: mid, half: half, things: things,
        update: function (dt) {
          time += dt; var c = Math.ceil(-time); if (c !== count) { count = c; if (c > 0 && c < 4) tv.sound('beep'); if (c === 0) tv.sound('go'); }
          if (time < 0) return;
          var L = lead();
          groom.forEach(function (m) { if (L > m.x - 2600) m.x += 190 * dt; });
          ps.forEach(function (p) {
            var a = P[p.pid], h = half(a.x), off = Math.abs(a.y - mid(a.x)) - h, top = BASE * (1 + Math.min(0.34, (L - a.x) / 2600)), w = inWhoops(a.x);
            if (a.done) { a.v += (150 - a.v) * dt * 1.5; if (a.x < LEN + 500 + order.indexOf(a) * -60) a.x += a.v * dt; a.y += (570 + (order.indexOf(a) - 1.5) * 85 - a.y) * dt * 1.4; return; }
            if (a.boost > 0) { a.boost -= dt; top *= 1.55; } if (off > 0) { top *= 0.58; a.y += (a.y < mid(a.x) ? 1 : -1) * 90 * dt; } if (w && a.boost <= 0) top *= 0.86; if (!p.online) { a.steer = Math.max(-1, Math.min(1, (mid(a.x + 260) - a.y) / 60)); top *= 0.92; }
            // Whoever is behind finds gas faster than whoever is in front.
            if (L - a.x > 260 && a.gas < 2) { a.luck = (a.luck || 0) + dt; if (a.luck > 6) { a.luck = 0; a.gas++; tv.sound('pop'); } }
            if (a.ouch > 0) { a.ouch -= dt; top *= 0.3; }
            a.v += (top - a.v) * Math.min(1, dt * (a.v > top ? 3.2 : 2.1)); a.x += a.v * dt;
            a.vy += (a.steer * 400 - a.vy) * Math.min(1, dt * 7); a.y += a.vy * dt; var m = mid(a.x), lim = half(a.x) + 95; if (a.y < m - lim) { a.y = m - lim; a.vy = 0; } if (a.y > m + lim) { a.y = m + lim; a.vy = 0; }
            if (w) { if (a.air <= 0) a.vz = a.boost > 0 ? 330 : 170; } if (a.air > 0 || a.vz > 0) { a.air += a.vz * dt; a.vz -= 900 * dt; if (a.air <= 0) { a.air = 0; a.vz = 0; } }
            things.forEach(function (o) {
              if (Math.abs(o.x - a.x) > 80) return; var oy = mid(o.x) + o.o * half(o.x);
              if (o.k === 'gas') { if (!o.by[p.pid] && a.gas < 3 && Math.abs(oy - a.y) < 62) { o.by[p.pid] = 1; a.gas++; tv.sound('pop'); tv.tell(p, { t: 'buzz', ms: 30 }); } }
              else if (a.hit !== o && a.air < 26 && Math.abs(o.x - a.x) < 62 && Math.abs(oy - a.y) < 52) { a.hit = o; a.ouch = 0.6; a.boost = 0; tv.sound('crash'); tv.tell(p, { t: 'buzz', ms: 200 }); }
            });
            groom.forEach(function (m) { var gy = mid(m.x) + m.o * half(m.x); if (a.x > m.x - 175 && a.x < m.x + 130 && Math.abs(gy - a.y) < 92) { a.y += (a.y < gy ? -1 : 1) * 260 * dt; a.v = Math.min(a.v, 260); } });
            // Nobody gets left off the screen: a tow rope keeps the pack together.
            if (a.x < L - 780) a.x = L - 780;
            if (a.x >= LEN) finish(a);
          });
          for (var i = 0; i < ps.length; i++) for (var j = i + 1; j < ps.length; j++) { var a = P[ps[i].pid], b = P[ps[j].pid], dy = b.y - a.y; if (!a.done && !b.done && Math.abs(a.x - b.x) < 95 && Math.abs(dy) < 46) { var q = (dy >= 0 ? 1 : -1) * 150 * dt; b.y += q; a.y -= q; } }
          cam += (Math.min(LEN - 900, L - 930) - cam) * Math.min(1, dt * 4); if (cam < 0) cam = 0;
          var all = ps.every(function (p) { return P[p.pid].done; }), first = order.length ? order[0].done : 0;
          if (!over && (all || (first && time > first + 14))) { ps.map(function (p) { return P[p.pid]; }).filter(function (a) { return !a.done; }).sort(function (a, b) { return b.x - a.x; }).forEach(function (a) { a.done = time; order.push(a); }); over = 0.001; }
          if (over) { over += dt; if (over > 3) tv.done(order.map(function (a, i) { return { p: a.p, score: 100 - i, label: i ? '+' + Math.max(0.1, a.done - order[0].done).toFixed(1) + ' s' : a.done.toFixed(1) + ' s' }; })); }
        },
        input: function (p, m) { var a = P[p.pid]; if (!a) return; if (m.t === 'steer') a.steer = m.y > 0 ? 1 : m.y < 0 ? -1 : 0; if (m.t === 'boost' && time > 0 && a.gas > 0 && a.boost <= 0 && !a.done) { a.gas--; a.boost = 1.35; tv.sound('boost'); tv.tell(p, { t: 'buzz', ms: 80 }); } },
        view: function (p) { var a = P[p.pid]; if (a.done) return { k: 'wait', id: 'r-done', title: 'You made it', sub: 'Look at the TV.' }; return { k: 'drive', id: 'race', gas: a.gas }; },
        draw: function (g, t) {
          var x, i; g.fillStyle = '#dcecf7'; g.fillRect(0, 0, 1920, 1080);
          for (i = Math.floor(cam / 300) - 1; i < cam / 300 + 8; i++) { var r = Math.sin(i * 91.7) * 0.5 + 0.5; A.oval(g, i * 300 - cam + r * 200, 80 + r * 940, 90, 16, '#c9dff0'); A.oval(g, i * 300 - cam + 90, 1010 - r * 800, 60, 11, '#c9dff0'); }
          function edge(d, c) { g.fillStyle = c; g.beginPath(); for (x = -40; x <= 1960; x += 40) g.lineTo(x, mid(cam + x) - half(cam + x) - d); for (x = 1960; x >= -40; x -= 40) g.lineTo(x, mid(cam + x) + half(cam + x) + d); g.closePath(); g.fill(); }
          edge(16, '#a9c9e2'); edge(0, '#f7fbff'); g.strokeStyle = '#dbe8f3'; g.lineWidth = 4;
          for (i = -3; i <= 3; i++) { g.beginPath(); for (x = -40; x <= 1960; x += 60) g.lineTo(x, mid(cam + x) + i * half(cam + x) * 0.27); g.stroke(); }
          whoops.forEach(function (w) { for (x = w.x; x < w.x + w.w; x += 80) { var sx = x - cam; if (sx < -80 || sx > 2000) continue; var m = mid(x), h = half(x) - 8; A.box(g, sx, m - h, 40, h * 2, 20, '#bcd6ea'); A.box(g, sx, m - h, 20, h * 2, 10, '#fff'); } if (w.x - cam > -200 && w.x - cam < 2100) { var yy = mid(w.x) - half(w.x) - 40; A.line(g, w.x - cam, yy, w.x - cam, yy - 80, 8, '#5a3216'); A.box(g, w.x - cam - 88, yy - 142, 176, 72, 10, '#ffcf2e'); A.text(g, 'WHOOPS', w.x - cam, yy - 92, 36, { a: 'center', c: A.INK, max: 156 }); } });
          if (cam < 700) { x = 330 - cam; for (i = 0; i < 12; i++) A.box(g, x + (i % 2) * 18, mid(330) - 180 + i * 30, 18, 30, 0, A.INK); }
          var fx = LEN - cam; if (fx < 2000) { var fm = mid(LEN), fh = half(LEN); for (i = 0; i * 30 < fh * 2; i++) { A.box(g, fx + (i % 2) * 24, fm - fh + i * 30, 24, 30, 0, A.INK); A.box(g, fx + ((i + 1) % 2) * 24, fm - fh + i * 30, 24, 30, 0, '#ffcf2e'); }
            var cx = fx + 760; A.box(g, cx - 160, fm - 230, 340, 220, 8, '#8f4f2a'); for (i = 0; i < 5; i++) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(cx - 160, fm - 230 + i * 44, 340, 6); } A.poly(g, [cx - 220, fm - 215, cx + 10, fm - 385, cx + 240, fm - 215], '#ef3b3b'); A.poly(g, [cx - 125, fm - 285, cx + 10, fm - 385, cx + 145, fm - 285, cx + 90, fm - 265, cx + 40, fm - 290, cx - 30, fm - 262, cx - 80, fm - 290], '#fff'); A.box(g, cx - 30, fm - 130, 80, 120, 6, '#ffcf2e'); A.box(g, cx - 130, fm - 160, 70, 60, 6, '#ffe89a'); }
          things.forEach(function (o) { var sx = o.x - cam; if (sx < -100 || sx > 2020) return; var y = mid(o.x) + o.o * half(o.x);
            if (o.k === 'log') { A.oval(g, sx, y + 20, 56, 13, 'rgba(30,60,90,.25)'); A.box(g, sx - 24, y - 46, 48, 86, 22, '#7a4a28'); A.oval(g, sx, y - 34, 22, 15, '#e2b67e'); A.oval(g, sx, y - 34, 11, 7, '#b98553'); A.box(g, sx - 22, y - 8, 44, 12, 6, '#fff'); }
            else { var b = Math.sin(t * 4 + o.x) * 6; A.oval(g, sx, y + 28, 30, 8, 'rgba(30,60,90,.25)'); A.box(g, sx - 26, y - 30 + b, 52, 56, 8, '#ef3b3b'); A.box(g, sx - 12, y - 44 + b, 30, 18, 6, '#ef3b3b'); A.box(g, sx - 6, y - 38 + b, 18, 9, 3, '#dcecf7'); A.poly(g, [sx + 4, y - 18 + b, sx - 12, y + 4 + b, sx, y + 4 + b, sx - 4, y + 20 + b, sx + 12, y - 4 + b, sx, y - 4 + b], '#fff'); } });
          var all = ps.map(function (p) { return P[p.pid]; }).map(function (a) { return { y: a.y, f: function () { var sp = Math.atan2(a.vy, 700); if (time > 0 && !a.done) for (var q = 0; q < 4; q++) { var z = (t * 3 + q / 4) % 1; g.globalAlpha = 1 - z; A.oval(g, a.x - cam - 95 - z * 90, a.y + 20 - z * 26 + Math.sin(q * 5 + t * 9) * 9, 13 + z * 20, 9 + z * 14, Math.abs(a.y - mid(a.x)) > half(a.x) ? '#fff' : '#cfe1ef'); g.globalAlpha = 1; } sled(g, a.p, a.x - cam, a.y, sp, { air: a.air, boost: a.boost > 0, ouch: a.ouch > 0 ? a.ouch : 0 }); tv.tag(g, a.p, a.x - cam - 20, a.y + 50, 26); } }; });
          groom.forEach(function (m) { var sx = m.x - cam; if (sx < -300 || sx > 2200) return; var y = mid(m.x) + m.o * half(m.x); all.push({ y: y + 20, f: function () { A.oval(g, sx, y + 62, 160, 20, 'rgba(30,60,90,.28)'); A.box(g, sx - 175, y + 20, 60, 44, 6, '#8aa0ad'); A.box(g, sx - 120, y + 8, 230, 54, 27, A.INK); for (var q = 0; q < 4; q++) A.oval(g, sx - 90 + q * 56, y + 35, 18, 18, '#53666f'); A.box(g, sx - 110, y - 62, 210, 78, 14, '#ff8a1f'); A.box(g, sx + 4, y - 128, 92, 84, 12, '#ff8a1f'); A.box(g, sx + 18, y - 116, 66, 48, 8, '#cfeaf7'); A.box(g, sx + 116, y - 10, 22, 74, 6, '#ffcf2e'); if (Math.sin(t * 9) > 0) A.oval(g, sx + 50, y - 138, 13, 13, '#ffcf2e'); } }); });
          trees.forEach(function (q) { var sx = q.x - cam; if (sx > -150 && sx < 2070) all.push({ y: q.y, f: function () { A.oval(g, sx + 14, q.y, q.s * 0.4, q.s * 0.1, 'rgba(30,60,90,.2)'); A.pine(g, sx, q.y, q.s * 1.3, '#23685a'); } }); });
          all.sort(function (a, b) { return a.y - b.y; }).forEach(function (o) { o.f(); });
          // progress strip
          A.box(g, 90, 52, 1740, 22, 11, A.INK); A.box(g, 94, 56, 1732 * Math.min(1, lead() / LEN), 14, 7, '#ffcf2e');
          ps.map(function (p) { return P[p.pid]; }).sort(function (a, b) { return a.x - b.x; }).forEach(function (a) { A.head(g, a.p.kind, 96 + 1720 * Math.min(1, a.x / LEN), 66, 64); });
          if (time < 0 && time > -3) A.text(g, Math.ceil(-time), 960, 620, 420, { f: 'S', a: 'center', c: '#ef3b3b' }); if (time >= 0 && time < 0.9) A.text(g, 'Go!', 960, 600, 380, { f: 'S', a: 'center', c: '#ef3b3b' });
          order.slice(0, 8).forEach(function (a, i) { A.box(g, 90, 110 + i * 78, 330, 68, 34, A.INK); A.head(g, a.p.kind, 134, 146 + i * 78, 58); A.text(g, (i + 1) + '. ' + a.p.name, 178, 156 + i * 78, 34, { max: 220 }); });
        }
      };
    }
  });
})(window);
