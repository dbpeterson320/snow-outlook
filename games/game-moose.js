// Shhh, Moose. Hold to tiptoe, let go before the moose opens its eyes.
(function (root) {
  var A = root.Art, LEFT = 250, RIGHT = 1330, LONG = 80;
  function moose(g, x, y, s, m, t) {
    var up = m === 'awake', half = m === 'stir', br = up ? 0 : Math.sin(t * 1.9) * 5, fur = '#7b4f2f', dk = '#5e3a20', i;
    g.save(); g.translate(x, y); g.scale(s, s);
    A.box(g, -190, -330, 380, 330, 60, '#8c2f39'); A.box(g, -230, -170, 90, 180, 34, '#a63a45'); A.box(g, 140, -170, 90, 180, 34, '#a63a45');
    A.oval(g, 0, -120 + br, 145, 130, fur); A.oval(g, 0, -95 + br, 92, 92, '#b98553');
    for (i = -1; i <= 1; i += 2) { A.box(g, i * 78 - 34, -44, 68, 74, 26, dk); A.oval(g, i * 80, 28, 44, 18, '#2c1a0e'); }
    g.translate(0, -285 + br * 1.4 + (up ? -36 : 0)); if (!up) g.rotate(half ? 0.04 : 0.13);
    for (i = -1; i <= 1; i += 2) { g.save(); g.scale(i, 1); // antlers
      A.poly(g, [40, -70, 96, -112, 92, -178, 122, -150, 140, -206, 160, -152, 190, -196, 194, -138, 226, -150, 206, -92, 150, -58, 60, -46], '#d9b380'); 
      A.oval(g, 88, -38 + (half ? Math.sin(t * 34) * 9 : 0), 38, 17, dk, -0.35 + (up ? -0.35 : 0.2)); A.oval(g, 88, -38 + (half ? Math.sin(t * 34) * 9 : 0), 22, 8, '#d99a83', -0.35 + (up ? -0.35 : 0.2)); g.restore(); }
    A.oval(g, 0, -22, 78, 74, fur); A.oval(g, 0, 58, 84, 62, '#94633d');
    A.oval(g, -30, 44, 12, 9, dk); A.oval(g, 30, 44, 12, 9, dk);
    if (up) { A.oval(g, 0, 90, 30, 20, '#4b1420'); A.oval(g, 0, 98, 18, 9, '#e0566b'); } else A.line(g, -26, 88, 26, 88, 7, dk);
    for (i = -1; i <= 1; i += 2) { if (up) { A.oval(g, i * 33, -26, 25, 28, '#fff'); A.oval(g, i * 33 - 9, -22, 11, 13, A.INK); } else if (half && i < 0) { A.oval(g, i * 33, -20, 20, 9, '#fff'); A.oval(g, i * 33 - 5, -20, 8, 8, A.INK); } else A.line(g, i * 33 - 19, -20, i * 33 + 19, -16, 7, dk); }
    A.poly(g, [-74, -52, 74, -52, 118, -150, 20, -118], '#3a7d6c'); A.oval(g, 122, -148, 21, 21, '#fff'); A.box(g, -84, -68, 168, 30, 15, '#fff'); // nightcap
    g.restore();
  }
  root.Games = root.Games || [];
  root.Games.push({
    id: 'moose', name: 'Shhh, Moose', min: 1, tint: '#3b2a5a',
    line: 'Tiptoe past a sleeping moose and swipe its pancakes.',
    how: ['Hold the button to tiptoe. Let go to freeze.', 'Grab a pancake, then carry it home to your door.', 'If you move while the moose is awake, you lose it.'],
    icon: function (g, x, y, s) { moose(g, x, y, s / 520, 'asleep', 1); },
    make: function (tv, ps) {
      var time = 0, end = LONG, mood = 'asleep', until = 4 + tv.rnd() * 2, mt = 0, snore = 0, over = 0, P = {}, bits = [];
      ps.forEach(function (p, i) { P[p.pid] = { p: p, i: i, x: LEFT, dir: 1, hold: false, on: false, got: 0, back: 0, walk: 0, wow: 0, lost: 0 }; });
      function best() { var b = 0; ps.forEach(function (p) { b = Math.max(b, P[p.pid].got); }); return b; }
      function speed(a) { return (RIGHT - LEFT) / 3.1 * (1 - Math.min(0.3, a.got * 0.035)) * (1 + Math.min(0.3, (best() - a.got) * 0.07)); }
      function go(m, d) { mood = m; mt = 0; until = d; if (m === 'stir') tv.sound('huh'); if (m === 'awake') tv.sound('bellow'); }
      return {
        P: P, mood: function () { return mood; }, left: function () { return end - time; },
        update: function (dt) {
          if (over) { over += dt; if (over > 3) tv.done(ps.map(function (p) { return { p: p, score: P[p.pid].got, label: P[p.pid].got + (P[p.pid].got === 1 ? ' pancake' : ' pancakes') }; })); return; }
          time += dt; mt += dt;
          if (time >= end) { over = 0.001; tv.sound('win'); return; }
          if (mood === 'asleep') { snore -= dt; if (snore < 0) { snore = 2.6; tv.sound('snore'); } }
          if (mt > until) {
            var late = time > end - 25;
            if (mood === 'asleep') go('stir', 0.95 + tv.rnd() * 0.5 + (tv.lag() ? 0.5 : 0));
            else if (mood === 'stir') { if (tv.rnd() < 0.3) go('asleep', 1.2 + tv.rnd() * 2); else go('awake', 1.5 + tv.rnd() * 1.3); }
            else go('asleep', (late ? 1.6 : 2.4) + tv.rnd() * (late ? 2.4 : 4.2));
          }
          var grace = 0.35 + (tv.lag() ? 0.7 : 0);
          ps.forEach(function (p) {
            var a = P[p.pid]; if (a.wow > 0) a.wow -= dt; if (!p.online) a.on = false;
            if (a.back > 0) { a.back -= dt; a.x += (LEFT - a.x) * Math.min(1, dt * 7); if (a.back <= 0) { a.x = LEFT; a.dir = 1; } return; }
            if (!a.on) return;
            if (mood === 'awake' && mt > grace) { a.back = 0.9; a.lost++; a.on = false; a.hold = false; tv.sound('bad'); tv.tell(p, { t: 'buzz', ms: 250 }); return; }
            a.x += a.dir * speed(a) * dt; a.walk += dt * 11;
            if (a.dir > 0 && a.x >= RIGHT) { a.x = RIGHT; a.dir = -1; a.hold = true; a.wow = 0.6; tv.sound('pop'); tv.tell(p, { t: 'buzz', ms: 40 }); }
            else if (a.dir < 0 && a.x <= LEFT) { a.x = LEFT; a.dir = 1; a.hold = false; a.got++; a.wow = 0.8; tv.sound('good'); tv.tell(p, { t: 'buzz', ms: 60 }); }
          });
        },
        input: function (p, m) { var a = P[p.pid]; if (a && m.t === 'hold') a.on = !!m.d && !over; },
        view: function (p) { var a = P[p.pid]; if (over) return { k: 'wait', id: 'm-over', title: "Time's up", sub: 'Look at the TV.' };
          return { k: 'hold', id: 'moose', label: a.back > 0 ? 'Busted' : a.hold ? 'Carry it home' : 'Hold to tiptoe', sub: a.got + (a.got === 1 ? ' pancake' : ' pancakes') + ' home', off: a.back > 0 }; },
        draw: function (g, t) {
          var up = mood === 'awake', n = ps.length, i;
          g.fillStyle = up ? '#6b4a86' : '#35264f'; g.fillRect(0, 0, 1920, 560);
          for (i = 0; i < 1920; i += 160) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(i, 0, 6, 560); }
          A.box(g, 520, 110, 330, 300, 14, '#c98a4b'); A.box(g, 542, 132, 286, 256, 6, '#14213d'); A.oval(g, 745, 205, 38, 38, '#fff3c4'); 
          A.pine(g, 620, 388, 190, '#1f5a4b'); A.pine(g, 720, 388, 130, '#1f5a4b'); g.fillStyle = '#c98a4b'; g.fillRect(677, 132, 14, 256); g.fillRect(542, 252, 286, 14);
          g.fillStyle = up ? '#c4814a' : '#8f5a38'; g.fillRect(0, 560, 1920, 520); g.fillStyle = 'rgba(0,0,0,.14)'; for (i = 0; i < 7; i++) g.fillRect(0, 560 + i * i * 11 + i * 14, 1920, 5);
          A.oval(g, 1650, 1010, 330, 80, 'rgba(0,0,0,.2)');
          // home doors and lanes, back to front
          var gap = Math.min(125, 440 / n), size = n <= 4 ? 178 : n <= 6 ? 150 : 128, y0 = 600;
          A.box(g, 60, 190, 170, 400, 12, '#5a3216'); A.box(g, 76, 206, 138, 384, 8, '#e5a65a'); A.oval(g, 192, 410, 9, 9, '#5a3216');
          moose(g, 1690, 1000, 1.28, mood, t);
          // pancake table
          A.box(g, 1405, 520, 30, 230, 6, '#5a3216'); A.box(g, 1330, 505, 185, 26, 10, '#e5a65a'); A.pancakes(g, 1422, 492, 9, 1.35);
          ps.forEach(function (p, i) {
            var a = P[p.pid], y = y0 + (i + 0.55) * gap + (n < 3 ? 90 : 0), k = A.KINDS[p.kind], fr = up && !a.on;
            A.box(g, 96, y - 8, RIGHT - 30, 16, 8, 'rgba(16,36,43,.22)');
            tv.tag(g, p, 150, y + 10, n > 5 ? 20 : 26); A.pancakes(g, 130, y - 6, Math.min(12, a.got), 0.8); if (a.got) A.text(g, a.got, 208, y + 6, 40, { a: 'center' });
            A.oval(g, a.x + 60, y + 2, 46, 10, 'rgba(0,0,0,.25)');
            A.animal(g, p.kind, a.x + 60, y, size, { pose: 'walk', t: a.on ? a.walk : 0, dir: a.dir, belly: Math.min(1, a.got / 8), hold: a.hold, mouth: a.back > 0 || fr ? 'o' : '', look: a.dir * 0.6, tilt: a.back > 0 ? Math.sin(t * 30) * 0.2 : 0 });
            
          });
          if (mood === 'asleep') for (i = 0; i < 3; i++) { var z = (t * 0.45 + i / 3) % 1; g.globalAlpha = 1 - z; A.text(g, 'Z', 1560 - z * 110, 500 - z * 260, 44 + z * 66, { c: '#d9c8ff' }); g.globalAlpha = 1; }
          if (mood === 'stir') A.text(g, 'hrm?', 1520, 330, 92, { f: 'S', c: '#ffcf2e', a: 'center' });
          if (up) A.text(g, 'FREEZE', 1130, 330, 190, { f: 'S', c: '#ffcf2e', a: 'center' });
          tv.clock(g, Math.max(0, end - time), LONG);
          if (over) tv.banner(g, "Time's up", over);
        }
      };
    }
  });
})(window);
