// Three-Part Monster. Everyone draws one part without seeing the rest. The old folded-paper parlor game, on phones.
(function (root) {
  var A = root.Art, PART = ['head', 'middle', 'feet'], LONG = 80;
  var HINTS = [
    ['that just smelled something awful', 'with way too many eyes', 'that is very proud of its hair', 'that woke up ten seconds ago', 'with one enormous tooth', 'that thinks it is a king', 'shaped like a vegetable', 'that swallowed a flashlight', 'with ears that do not match', 'that is trying not to laugh', 'wearing the wrong hat', 'that is half bird'],
    ['with at least four arms', 'that ate a whole pizza', 'wearing a very fancy outfit', 'made of kitchen stuff', 'with wings that are too small', 'covered in something sticky', 'holding its favorite snack', 'with a door in it', 'that lifts weights', 'made of snow', 'with somebody living inside', 'carrying a pet'],
    ['on wheels', 'with too many toes', 'wearing somebody else\'s boots', 'made for dancing', 'on skis', 'that are really tentacles', 'that stepped in something', 'with a very long tail', 'that are melting', 'of a chicken', 'with springs', 'that do not agree which way to go']
  ];
  var FIRST = ['Grumbly', 'Sir', 'Princess', 'Old', 'Turbo', 'Captain', 'Soggy', 'Uncle', 'Fancy', 'Tiny', 'Doctor', 'Sneaky'], LAST = ['Waffles', 'Bumpus', 'Noodleknee', 'Snortwell', 'Picklefoot', 'McFluff', 'Gravy', 'Wobblebottom', 'Zork', 'Toasterface', 'Blub', 'Mittens'];
  var AWARDS = ['Who would you want on your side in a snowball fight?', 'Who most likely ate the last cookie?', 'Who gets the comfy spot on the couch?', 'Who would be the worst babysitter?', 'Who smells the strangest?', 'Who would win a dance contest?', 'Who is secretly the nicest?', 'Who should run the house for a day?'];
  function safe(list) { // never trust what a phone sends
    if (!Array.isArray(list)) return []; var left = 9000;
    return list.slice(0, 400).map(function (k) { var p = Array.isArray(k && k.p) ? k.p.slice(0, Math.min(left, 3000)) : []; p = p.map(function (v) { v = Math.round(+v); return v >= -50 && v <= 650 ? v : 0; }); if (p.length % 2) p.pop(); left -= p.length; return { c: /^#[0-9a-f]{6}$/i.test(k && k.c) ? k.c : '#10242b', w: Math.max(2, Math.min(80, +(k && k.w) || 8)), p: p }; }).filter(function (k) { return k.p.length >= 2; });
  }
  root.Games = root.Games || [];
  root.Games.push({
    id: 'monster', name: 'Three-Part Monster', min: 2, tint: '#1f7a5c',
    line: 'Draw a head, a middle or some feet. See what you all made.',
    how: ['Draw one part on your phone and keep it secret.', 'Start from the little marks so the parts join up.', 'Meet the monsters, name them, and vote.'],
    icon: function (g, x, y, s) { var w = s * 0.42; A.box(g, x - w / 2, y - w * 2.4, w, w * 2.4, w * 0.05, '#fffdf6'); A.monster(g, root.SAMPLE_MONSTER || [], x - w / 2, y - w * 2.4, w / 600); },
    make: function (tv, ps) {
      var n = ps.length, step = 'draw', round = 0, t0 = 0, now = 0, ends = tv.now() + LONG * 1000, M = [], show = 0, asks = tv.shuffle(AWARDS).slice(0, 2), ask = 0, votes = {}, drum = false;
      ps.forEach(function (p, i) { M.push({ parts: [[], [], []], by: [], hint: [0, 1, 2].map(function (k) { return tv.pick(HINTS[k]); }), name: '', sent: [false, false, false], pts: 0, ideas: tv.shuffle(FIRST).slice(0, 8).map(function (f, j) { return f + ' ' + tv.shuffle(LAST)[j]; }) }); });
      M.forEach(function (m, i) { m.by = [0, 1, 2].map(function (k) { return ps[(i + k) % n]; }); });
      function mine(p) { for (var i = 0; i < n; i++) if (M[i].by[round] === p) return i; return -1; }
      function namer(p) { return ps.indexOf(p); } // you name the monster whose head you drew
      function set(s, d) { step = s; t0 = now; ends = d ? tv.now() + d * 1000 : 0; drum = false; }
      function next() {
        if (step === 'draw') { if (round < 2) { round++; set('draw', LONG); } else { show = 0; set('show'); } }
        else if (step === 'show') { if (show < n - 1) { show++; set('show'); } else set('name', 60); }
        else if (step === 'name') { M.forEach(function (m) { if (!m.name) m.name = m.ideas[0]; }); votes = {}; set('vote', 45); }
        else if (step === 'vote') { Object.keys(votes).forEach(function (k) { M[votes[k]].pts++; }); tv.sound('win'); set('tally'); }
        else if (step === 'tally') { if (ask < asks.length - 1) { ask++; votes = {}; set('vote', 45); } else set('wall'); }
        else if (step === 'wall') tv.done(ps.map(function (p) { var s = 0; M.forEach(function (m) { if (m.by.indexOf(p) >= 0) s += m.pts; }); return { p: p, score: s, label: s + (s === 1 ? ' vote' : ' votes') }; }));
      }
      function waiting() { return ps.filter(function (p) { if (!p.online) return false; if (step === 'draw') return !M[mine(p)].sent[round]; if (step === 'name') return !M[namer(p)].name; if (step === 'vote') return votes[p.pid] === undefined; return false; }); }
      function names(l) { return l.map(function (p) { return p.name; }).join(', '); }
      return {
        M: M, step: function () { return step; }, waiting: waiting,
        update: function (dt) {
          now += dt; var a = now - t0;
          if (step === 'show' && !drum && a > 0.3) { drum = true; tv.sound('drum'); }
          if ((step === 'draw' || step === 'name' || step === 'vote') && a > 0.8 && (!waiting().length || tv.now() > ends + 1500)) return next();
          if ((step === 'show' && a > 11) || (step === 'tally' && a > 5)) next();
        },
        input: function (p, m) {
          if (m.t === 'ink' && step === 'draw' && m.id === 'd' + round) { var x = M[mine(p)]; if (x) { x.parts[round] = safe(m.s); if (m.done) x.sent[round] = true; } }
          if (m.t === 'ink' && m.id !== 'd' + round && step === 'draw' && round > 0 && m.id === 'd' + (round - 1)) { round--; var y = M[mine(p)]; round++; if (y && !y.sent[round - 1]) y.parts[round - 1] = safe(m.s); }
          if (m.t === 'say' && step === 'name') M[namer(p)].name = tv.cleanText(m.v, 22) || M[namer(p)].ideas[0];
          if (m.t === 'pick' && step === 'vote' && M[m.i]) { votes[p.pid] = m.i; tv.sound('pop'); }
          if (m.t === 'next' && p.lead) next();
        },
        view: function (p) {
          var lead = p.lead ? { next: step === 'show' ? 'Next monster' : step === 'wall' ? 'See the scores' : step === 'tally' ? 'Keep going' : 'Go on without them' } : {}, i;
          if (step === 'draw') { i = mine(p); if (!M[i].sent[round]) return { k: 'draw', id: 'd' + round, part: round, title: 'Draw ' + (round < 2 ? 'a ' + PART[round] : 'feet'), hint: M[i].hint[round], ends: ends }; return Object.assign({ k: 'wait', id: 'w' + round, title: 'Got it', sub: 'Keep it secret. Still drawing: ' + names(waiting()) + '.' }, lead); }
          if (step === 'name') { i = namer(p); if (!M[i].name) return { k: 'text', id: 'name', title: 'You drew this head. What is its name?', max: 22, ideas: M[i].ideas, art: M[i].parts }; return Object.assign({ k: 'wait', id: 'wn', title: M[i].name, sub: 'Still thinking: ' + names(waiting()) + '.' }, lead); }
          if (step === 'vote') { if (votes[p.pid] === undefined) return { k: 'pick', id: 'v' + ask, title: asks[ask], opts: M.map(function (m, i) { return (i + 1) + '. ' + m.name; }) }; return Object.assign({ k: 'wait', id: 'wv' + ask, title: 'Vote is in', sub: 'Still voting: ' + names(waiting()) + '.' }, lead); }
          if (step === 'wall') return Object.assign({ k: 'gallery', id: 'gal', title: 'Your monsters', items: M.map(function (m) { return { name: m.name, parts: m.parts }; }) }, lead);
          return Object.assign({ k: 'wait', id: 's' + step + show + ask, title: 'Eyes on the TV', sub: '' }, lead);
        },
        draw: function (g, t) {
          var a = now - t0, i; g.fillStyle = '#1f7a5c'; g.fillRect(0, 0, 1920, 1080); g.fillStyle = 'rgba(255,255,255,.05)'; for (i = 0; i < 14; i++) g.fillRect(i * 150, 0, 70, 1080);
          function sheet(m, x, y, w, cut) { var s = w / 600, h = 1440 * s; A.box(g, x + 10, y + 12, w, h, 10, 'rgba(0,0,0,.25)'); A.box(g, x, y, w, h, 10, '#fffdf6'); A.monster(g, m.parts, x, y, s); for (var k = 0; k < 3; k++) if (cut && a < cut[k]) { var q = Math.max(0, Math.min(1, (a - cut[k] + 0.35) / 0.35)); g.save(); g.beginPath(); g.rect(x, y + k * h / 3, w, h / 3 + 1); g.clip(); A.plaid(g, x + q * w, y + k * h / 3, w, h / 3 + 1, 0, '#f0702c'); g.restore(); } }
          if (step === 'draw') {
            A.text(g, round < 2 ? 'Draw a ' + PART[round] : 'Draw some feet', 960, 230, 150, { f: 'S', a: 'center', c: '#ffcf2e' }); A.text(g, 'Your phone has your secret hint. No peeking.', 960, 320, 46, { f: 'M', a: 'center' });
            var bw = 330; A.box(g, 960 - bw / 2 + 10, 392, bw, 560, 12, 'rgba(0,0,0,.25)'); A.box(g, 960 - bw / 2, 380, bw, 560, 12, '#fffdf6');
            for (i = 0; i < 3; i++) { if (i !== round) A.plaid(g, 960 - bw / 2, 380 + i * 187, bw, 187, i ? 0 : 12, i < round ? '#f0702c' : '#cfd8d6'); else { A.text(g, '?', 960, 380 + i * 187 + 140, 150, { f: 'S', a: 'center', c: '#ef3b3b' }); } }
            ps.forEach(function (p, i) { var l = i < Math.ceil(n / 2), row = l ? i : i - Math.ceil(n / 2), x = l ? 330 : 1420, y = 460 + row * 130, ok = M[mine(p)].sent[round]; A.head(g, p.kind, x, y + 20, 100, { blink: ok }); A.text(g, p.name, x + 74, y + 18, 44, { max: 330 }); A.text(g, ok ? 'Done' : p.online ? 'Drawing...' : 'Lost their phone', x + 74, y + 60, 32, { f: 'M', c: ok ? '#ffcf2e' : '#cfe9dd' }); });
            tv.clock(g, Math.max(0, (ends - tv.now()) / 1000), LONG);
          } else if (step === 'show') {
            var m = M[show]; sheet(m, 760, 60, 400, [1.0, 2.2, 3.4]); A.text(g, 'Monster ' + (show + 1), 110, 180, 90, { f: 'S', c: '#ffcf2e' });
            for (i = 0; i < 3; i++) if (a > [1.0, 2.2, 3.4][i]) { var yy = 60 + 320 * i + 160; A.line(g, 1180, yy, 1250, yy, 6, '#ffcf2e'); A.head(g, m.by[i].kind, 1330, yy, 120, { mouth: a < 4.5 ? 'o' : '' }); A.text(g, m.by[i].name, 1410, yy - 2, 48, { max: 420 }); A.wrap(g, ['A head ', 'A middle ', 'Feet '][i] + m.hint[i], 1410, yy + 42, 32, 430, { f: 'M', c: '#cfe9dd' }); }
          } else {
            var title = step === 'name' ? 'Name your monster' : step === 'vote' || step === 'tally' ? asks[ask] : 'What a bunch'; A.wrap(g, title, 960, 130, title.length > 30 ? 66 : 96, 1700, { f: 'S', a: 'center', c: '#ffcf2e', lines: 1 });
            var two = n > 5 ? 2 : 1, per = Math.ceil(n / two), w = two === 2 ? 135 : Math.min(290, 1500 / n), h = w * 2.4, gap = 1740 / per;
            M.forEach(function (m, i) { var c = i % per, rw = Math.floor(i / per), cx = 90 + gap * (c + 0.5), y = 185 + rw * (h + 100), win = step === 'tally' && a > 0.5; sheet(m, cx - w / 2, y, w); A.text(g, (i + 1) + '. ' + (m.name || '...'), cx, y + h + 50, 36, { a: 'center', max: gap - 24 });
              if (win) { var v = Object.keys(votes).filter(function (k) { return votes[k] === i; }); v.forEach(function (k, j) { var pp = tv.byId(k); if (pp) A.head(g, pp.kind, cx - (v.length - 1) * 27 + j * 54, y + h * 0.5, 76); }); }
              if (step === 'wall') { m.by.forEach(function (p, j) { A.head(g, p.kind, cx - 50 + j * 50, y + h + 90, 46); }); } });
            if (step === 'name' || step === 'vote') tv.clock(g, Math.max(0, (ends - tv.now()) / 1000), step === 'name' ? 60 : 45);
          }
        }
      };
    }
  });
})(window);
