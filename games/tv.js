// The TV: owns the room, the players, the rules and the picture. Phones only show what the TV tells them to.
(function (root) {
  var A = root.Art, doc = root.document, W = 1920, H = 1080, MAX = 8;
  var cv = doc.getElementById('tv'), g = cv.getContext('2d');
  var code = '', url = '', qr = null, net = null, trouble = '', players = [], byConn = {}, starsOf = {}, state = 'lobby', game = null, scene = null, rows = [], t = 0, since = 0, lagging = false, quiet = false, tint = 0;
  function store(k, v) { try { if (v === undefined) return JSON.parse(root.sessionStorage.getItem('dav-' + k)); root.sessionStorage.setItem('dav-' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function keep(k, v) { try { if (v === undefined) return JSON.parse(root.localStorage.getItem('dav-' + k)); root.localStorage.setItem('dav-' + k, JSON.stringify(v)); } catch (e) { return null; } }
  function clean(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function sound(n) { if (!quiet) root.Sound.play(n); }
  function online() { return players.filter(function (p) { return p.online; }); }
  function lead() { return players.filter(function (p) { return p.lead; })[0]; }

  // What a game may use.
  var api = {
    rnd: Math.random, now: function () { return Date.now(); }, shuffle: shuffle, pick: function (a) { return a[Math.floor(Math.random() * a.length)]; }, lag: function () { return lagging; }, sound: sound, cleanText: clean,
    byId: function (id) { return players.filter(function (p) { return p.pid === id; })[0]; }, tell: function (p, m) { if (p.conn) net.send(p.conn, m); }, done: finish,
    // Deals from a list without repeats, and remembers across nights.
    unseen: function (key, list) { var seen = keep(key) || [], bag = shuffle(list.map(function (x, i) { return i; }).filter(function (i) { return seen.indexOf(i) < 0; })); return function () { if (!bag.length) { seen = []; bag = shuffle(list.map(function (x, i) { return i; })); } var i = bag.pop(); seen.push(i); keep(key, seen); return list[i]; }; },
    clock: function (g, left, total) { var x = 1800, y = 110, low = left < 10; A.oval(g, x, y, 64, 64, A.INK); g.strokeStyle = low ? '#ef3b3b' : '#ffcf2e'; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.arc(x, y, 55, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0.001, Math.min(1, left / total))); g.stroke(); A.text(g, Math.ceil(left), x, y + 17, 48, { a: 'center' }); },
    tag: function (g, p, x, y, size) { g.font = A.font(size); var w = g.measureText(p.name).width + size * 1.1; A.box(g, x - w / 2, y, w, size * 1.42, size * 0.71, A.INK); A.text(g, p.name, x, y + size * 1.07, size, { a: 'center', c: A.KINDS[p.kind].hat }); },
    banner: function (g, s, a) { var h = Math.min(1, a * 4) * 260; g.fillStyle = A.INK; g.fillRect(0, 540 - h / 2, W, h); if (a > 0.2) A.text(g, s, 960, 590, 150, { f: 'S', a: 'center', c: '#ffcf2e' }); }
  };

  function go(s) { state = s; since = t; push(); }
  function finish(r) {
    rows = r.sort(function (a, b) { return b.score - a.score; }); var rank = 0; rows.forEach(function (x, i) { if (i && x.score < rows[i - 1].score) rank = i; x.rank = rank; x.stars = rank === 0 ? 3 : rank === 1 ? 2 : 1; x.p.stars += x.stars; starsOf[x.p.pid] = x.p.stars; });
    store('stars', starsOf); sound('win'); go('results');
  }
  function choose(id) { var d = root.Games.filter(function (x) { return x.id === id; })[0]; if (!d || online().length < d.min) return; game = d; scene = null; players.forEach(function (p) { p.ready = false; }); go('howto'); }
  function play() { players = players.filter(function (p) { return p.online; }); if (!players.length) return go('lobby'); if (players.length < game.min) return go('lobby'); scene = game.make(api, players.slice()); go('play'); }
  function home() { scene = null; game = null; players = players.filter(function (p) { return p.online || t - p.gone < 60; }); go('lobby'); }

  // ---- people ----
  function hello(conn, m) {
    var pid = clean(m.pid, 24); if (!pid) return; var p = api.byId(pid);
    if (!p) {
      if (players.length >= MAX) { var gone = players.filter(function (q) { return !q.online; })[0]; if (gone && state === 'lobby') players.splice(players.indexOf(gone), 1); else { net.send(conn, { t: 'no', why: 'full' }); return; } }
      p = { pid: pid, name: '', kind: '', stars: starsOf[pid] || 0, online: false, lead: false, ready: false, seat: t, hop: 0, gone: 0, sent: '' }; players.push(p); sound('pop');
    } else if (p.conn && p.conn !== conn) { delete byConn[p.conn]; net.kick(p.conn); }
    var taken = players.filter(function (q) { return q !== p; }).map(function (q) { return q.kind; });
    p.kind = A.KINDS[m.kind] && taken.indexOf(m.kind) < 0 ? m.kind : p.kind || A.ORDER.filter(function (k) { return taken.indexOf(k) < 0; })[0];
    p.name = clean(m.name, 12) || p.name || A.KINDS[p.kind].label; p.conn = conn; p.online = true; p.sent = ''; byConn[conn] = p;
    if (!lead()) p.lead = true;
    net.send(conn, { t: 'hi', name: p.name, kind: p.kind, now: Date.now() }); push();
  }
  function left(conn) { var p = byConn[conn]; if (!p) return; delete byConn[conn]; if (p.conn === conn) { p.conn = null; p.online = false; p.gone = t; } push(); }
  function handLead(to) { players.forEach(function (p) { p.lead = p === to; }); push(); }
  function hear(conn, m) {
    if (!m || typeof m !== 'object') return; if (m.t === 'hello') return hello(conn, m);
    var p = byConn[conn]; if (!p) return;
    if (m.t === 'hop') { if (t - p.hop > 0.5) { p.hop = t; if (state === 'lobby' || state === 'howto') sound('pop'); } return; }
    if (p.lead) {
      if (m.t === 'choose' && (state === 'lobby' || state === 'results')) return choose(m.id);
      if (m.t === 'start' && state === 'howto') return play();
      if (m.t === 'again' && state === 'results') return play();
      if (m.t === 'home') return home();
      if (m.t === 'lag') { lagging = !!m.v; return push(); }
      if (m.t === 'quiet') { quiet = !!m.v; return push(); }
      if (m.t === 'lead') { var q = api.byId(m.pid); if (q && q.online) handLead(q); return; }
      if (m.t === 'kick') { var k = api.byId(m.pid); if (k && k !== p) { if (k.conn) { net.send(k.conn, { t: 'no', why: 'removed' }); var c = k.conn; setTimeout(function () { net.kick(c); }, 300); delete byConn[c]; } k.online = false; k.conn = null; if (state !== 'play') players.splice(players.indexOf(k), 1); push(); } return; }
    }
    if (m.t === 'ready' && state === 'howto') { p.ready = true; sound('pop'); if (online().every(function (q) { return q.ready; })) return play(); return push(); }
    if (state === 'play' && scene) { scene.input(p, m); push(); }
  }

  // ---- what each phone shows ----
  function view(p) {
    var L = lead();
    if (state === 'lobby') return p.lead ? { k: 'menu', id: 'menu', games: root.Games.map(function (d) { return { id: d.id, name: d.name, line: d.line, tint: d.tint, min: d.min, ok: online().length >= d.min }; }) } : { k: 'lobby', id: 'lobby', sub: L ? L.name + ' is picking a game.' : 'Hang on.' };
    if (state === 'howto') return { k: 'howto', id: 'how-' + game.id, title: game.name, how: game.how, ready: p.ready, lead: p.lead, wait: online().filter(function (q) { return !q.ready; }).map(function (q) { return q.name; }).join(', ') };
    if (state === 'results') { var r = rows.filter(function (x) { return x.p === p; })[0]; return { k: 'results', id: 'res', title: r ? ['You won', 'Second place', 'Third place'][r.rank] || 'Nice one' : 'Next one is yours', sub: r ? r.label + ', ' + r.stars + (r.stars === 1 ? ' star' : ' stars') : '', lead: p.lead, who: L ? L.name : '' }; }
    if (scene) { if (scenePeople.indexOf(p) < 0) return { k: 'lobby', id: 'late', sub: "You're in the next game." }; return scene.view(p); }
    return { k: 'wait', id: 'x', title: 'Hang on', sub: '' };
  }
  var scenePeople = [];
  function push() {
    if (state === 'play' && scene && !scene.ps) { scene.ps = players.slice(); scenePeople = scene.ps; }
    var people = null; players.forEach(function (p) {
      if (!p.online) return; var v = view(p), o = { t: 'view', v: v, boss: p.lead }; if (p.lead) { people = people || players.map(function (q) { return { pid: q.pid, name: q.name, kind: q.kind, on: q.online }; }); o.people = people; o.lag = lagging; o.quiet = quiet; o.away = state === 'lobby'; }
      var j = JSON.stringify(o); if (j !== p.sent) { p.sent = j; net.send(p.conn, o); }
    });
  }

  // ---- pictures ----
  function room(g, warm) {
    g.fillStyle = '#12505b'; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.035)'; for (var i = 0; i < 20; i++) g.fillRect(i * 110, 0, 55, 820);
    g.fillStyle = '#7d4526'; g.fillRect(0, 880, W, 200); g.fillStyle = '#93542f'; g.fillRect(0, 880, W, 12); g.fillStyle = 'rgba(0,0,0,.13)'; for (i = 0; i < 4; i++) g.fillRect(0, 925 + i * 48, W, 4);
    A.oval(g, 960, 1010, 760, 62, '#e8d2a0'); A.oval(g, 960, 1008, 690, 50, '#ef3b3b'); A.oval(g, 960, 1006, 600, 39, '#e8d2a0');
  }
  function seats(g, y, mark) {
    var n = players.length, x0 = 330, x1 = 1590, i; A.couchBack(g, 160, y, 1600);
    for (i = 0; i < n; i++) { var p = players[i], x = n === 1 ? 960 : n < 5 ? 960 + (i - (n - 1) / 2) * 340 : x0 + (x1 - x0) * i / (n - 1), s = n < 5 ? 300 : 230, fall = Math.min(1, (t - p.seat) / 0.4), h = t - p.hop < 0.45 ? Math.sin((t - p.hop) / 0.45 * Math.PI) * 90 : 0; p.x = x;
      g.globalAlpha = p.online ? 1 : 0.4; A.animal(g, p.kind, x, y + 245 - h - (1 - fall * fall) * 700, s, { pose: 'sit', blink: !p.online || Math.sin(t * 0.8 + i * 2.1) > 0.985, mouth: h > 20 ? 'o' : '', cheer: h > 0 || (mark && mark(p)), look: Math.sin(t * 0.5 + i) * 0.7 }); g.globalAlpha = 1; }
    A.couchFront(g, 160, y, 1600);
    for (i = 0; i < n; i++) { p = players[i]; var w = n < 5 ? 270 : 156; A.box(g, p.x - w / 2, y + 262, w, 62, 31, A.INK); A.text(g, p.name, p.x, y + 305, n < 5 ? 38 : 28, { a: 'center', c: A.KINDS[p.kind].hat, max: w - 26 }); if (p.stars) { A.box(g, p.x - 46, y + 332, 92, 42, 21, A.INK); A.star(g, p.x - 20, y + 353, 14, '#ffcf2e'); A.text(g, p.stars, p.x + 2, y + 364, 30, { c: '#ffcf2e' }); } if (p.lead) { var rw = n < 5 ? 210 : 140; A.box(g, p.x - rw / 2, y + 222, rw, n < 5 ? 38 : 30, 10, '#ffcf2e'); A.text(g, 'has the remote', p.x, y + (n < 5 ? 250 : 243), n < 5 ? 25 : 17, { a: 'center', c: A.INK, max: rw - 12 }); } }
  }
  function code3(g, x, y, s) { A.box(g, x - 24, y - 24, s + 48, s + 48, 16, '#8f4f2a'); A.box(g, x, y, s, s, 6, '#fffdf6'); if (!qr) return; var n = qr.getModuleCount(), c = (s - 36) / n; g.fillStyle = A.INK; for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) if (qr.isDark(i, j)) g.fillRect(x + 18 + j * c, y + 18 + i * c, c + 0.6, c + 0.6); }
  function drawLobby(g) {
    room(g); A.text(g, 'Davenport', 110, 240, 210, { f: 'S', c: '#ffcf2e' }); 
    if (root.Net.demo()) { A.text(g, 'This half is the TV.', 116, 340, 58, {}); A.text(g, 'The half below is your phone.', 116, 420, 58, { f: 'M' }); }
    else if (code) {
      A.text(g, 'Point your phone camera at the square,', 116, 330, 44, { f: 'M' }); A.text(g, 'or go to', 116, 392, 44, { f: 'M' }); var w = A.text(g, url.replace(/^https?:\/\//, ''), 312, 392, 44, { max: 850, c: '#ffcf2e' }); A.text(g, 'and type', 116, 454, 44, { f: 'M' }); A.text(g, code.split('').join(' '), 330, 464, 74, { c: '#fff6df' });
      code3(g, 1400, 88, 390);
    } else A.wrap(g, trouble || 'Getting the couch ready...', 116, 340, 46, 1100, { f: 'M' });
    seats(g, 640); if (!players.length && code && !root.Net.demo()) A.text(g, 'Nobody on the couch yet', 960, 790, 58, { f: 'S', a: 'center' });
    if (!root.Sound.awake() && !root.Net.demo()) A.text(g, 'For sound, press OK on the TV remote or click once.', 116, 530, 30, { f: 'M', c: '#9fd0d3' });
  }
  function drawHow(g) {
    g.fillStyle = game.tint; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(255,255,255,.05)'; for (var i = 0; i < 9; i++) A.oval(g, 420, 640, 700 - i * 80, 560 - i * 64, 'rgba(255,255,255,.022)');
    game.icon(g, 430, 860, 560); A.text(g, game.name, 860, 230, 130, { f: 'S', c: '#ffcf2e', max: 960 }); 
    game.how.forEach(function (s, i) { A.oval(g, 900, 372 + i * 158, 40, 40, '#ffcf2e'); A.text(g, i + 1, 900, 389 + i * 158, 46, { a: 'center', c: A.INK }); A.wrap(g, s, 975, 360 + i * 158, 46, 850, { lines: 2 }); });
    var gap = Math.min(150, 940 / players.length); players.forEach(function (p, i) { var x = 920 + i * gap; g.globalAlpha = p.online ? 1 : 0.4; A.head(g, p.kind, x, 880, 100, { blink: !p.ready }); g.globalAlpha = 1; A.text(g, p.ready ? 'Ready' : '...', x, 975, 32, { a: 'center', c: p.ready ? '#ffcf2e' : '#fff6df', f: 'M' }); });
  }
  function drawResults(g) {
    room(g); var a = t - since, n = rows.length, small = n > 4; A.text(g, rows.length && rows[0].rank === 0 && rows[1] && rows[1].rank === 0 ? 'A tie!' : rows[0].p.name + ' takes it', 960, 160, 130, { f: 'S', a: 'center', c: '#ffcf2e', max: 1700 });
    rows.forEach(function (r, i) { if (a < 0.25 * (n - i)) return; var col = small ? i % 2 : 0, y = small ? 212 + Math.floor(i / 2) * 90 : 212 + i * 92, x = small ? (col ? 980 : 160) : 460, w = small ? 780 : 1000; A.box(g, x, y, w, 84, 42, r.rank ? 'rgba(16,36,43,.72)' : A.INK); A.head(g, r.p.kind, x + 54, y + 46, 82, { mouth: r.rank ? '' : 'o' }); A.text(g, r.p.name, x + 118, y + 57, 44, { max: 290 }); A.text(g, r.label, x + w - 170, y + 56, 34, { f: 'M', a: 'right', c: '#ffe2b8', max: 290 }); for (var k = 0; k < r.stars; k++) A.star(g, x + w - 38 - k * 44, y + 42, 19, '#ffcf2e'); });
    seats(g, 700, function (p) { return rows[0].p === p; });
  }
  function draw() {
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); g.globalAlpha = 1;
    if (state === 'lobby') drawLobby(g); else if (state === 'howto') drawHow(g); else if (state === 'results') drawResults(g); else if (scene) scene.draw(g, t);
    if (state !== 'lobby') { var off = players.filter(function (p) { return !p.online && scenePeople.indexOf(p) >= 0; }); if (state === 'play' && off.length) { A.box(g, 90, 1010, 760, 50, 25, A.INK); A.text(g, off.map(function (p) { return p.name; }).join(', ') + ' dropped off. Room code: ' + code, 114, 1045, 28, { f: 'M', max: 710 }); } }
  }
  function step(dt) {
    t += dt; if (state === 'play' && scene) { var n = Math.ceil(dt / 0.034), i; for (i = 0; i < n && state === 'play' && scene; i++) scene.update(dt / n); push(); }
    var L = lead(); if (!L || (!L.online && t - L.gone > 8)) { var o = online()[0]; if (o && o !== L) handLead(o); }
    if (state === 'lobby') { var c = players.length; players = players.filter(function (p) { return p.online || t - p.gone < 60; }); if (c !== players.length) push(); }
  }
  // ---- start ----
  function fit() { var w = Math.min(root.innerWidth, root.innerHeight * 16 / 9), s = w * Math.min(2, root.devicePixelRatio || 1), sharp = Math.max(960, Math.min(1920, s)) * cut; cv.style.width = w + 'px'; cv.style.height = w * 9 / 16 + 'px'; cv.width = Math.round(sharp); cv.height = Math.round(sharp * 9 / 16); }
  var cut = 1, slow = 0, last = 0;
  function frame(now) { var ms = now - last; last = now; if (ms > 0 && ms < 1000) { step(Math.min(0.12, ms / 1000)); if (state === 'play') { slow = ms > 40 ? slow + 1 : Math.max(0, slow - 1); if (slow > 45 && cut > 0.5) { cut *= 0.75; slow = 0; fit(); } } } draw(); root.requestAnimationFrame(frame); }
  function begin() {
    fit(); root.addEventListener('resize', fit); starsOf = store('stars') || {}; url = root.location.origin + root.location.pathname.replace(/index\.html$/, '');
    if (typeof root.Peer !== 'function' && root.DAVENPORT.link === 'peer') trouble = 'Part of the page did not load. Refresh it once.';
    var old = root.Net.demo() ? null : store('code');
    if (!trouble) net = root.Net.tv(old || root.Net.newCode(), {
      ready: function (c) { code = c; trouble = ''; if (!root.Net.demo()) store('code', c); qr = root.qrcode(0, 'M'); qr.addData(url + '#' + c); qr.make(); },
      join: function () {}, msg: hear, leave: left,
      fail: function (w) { if (!code) trouble = w === 'browser' ? "This TV's browser can't run the games. Open this page on a computer plugged into the TV instead." : "Can't get online yet. Check the TV's Wi-Fi. Still trying..."; }
    }, !!old);
    root.addEventListener('click', full); root.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'f') full(); });
    awake(); doc.addEventListener('visibilitychange', function () { if (!doc.hidden) awake(); });
    root.requestAnimationFrame(frame);
  }
  function full() { if (root.Net.demo()) return; var el = doc.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen; if (f && !doc.fullscreenElement && !doc.webkitFullscreenElement) try { var q = f.call(el); if (q && q.catch) q.catch(function () {}); } catch (e) {} }
  function awake() { try { if (root.navigator.wakeLock) root.navigator.wakeLock.request('screen').catch(function () {}); } catch (e) {} }
  root.SAMPLE_MONSTER = [[{ c: '#2f7bff', w: 26, p: [180, 430, 120, 300, 180, 140, 300, 100, 420, 140, 480, 300, 420, 430] }, { c: '#10242b', w: 46, p: [230, 260] }, { c: '#10242b', w: 46, p: [370, 250] }, { c: '#ef3b3b', w: 22, p: [220, 350, 300, 390, 390, 340] }, { c: '#2f7bff', w: 18, p: [230, 120, 200, 30] }, { c: '#2f7bff', w: 18, p: [370, 120, 420, 30] }], [{ c: '#ff8a1f', w: 30, p: [240, 10, 170, 200, 200, 380, 240, 470] }, { c: '#ff8a1f', w: 30, p: [360, 10, 440, 200, 400, 380, 360, 470] }, { c: '#ff8a1f', w: 26, p: [190, 130, 80, 60] }, { c: '#ff8a1f', w: 26, p: [420, 130, 540, 230] }, { c: '#10242b', w: 26, p: [300, 150] }, { c: '#10242b', w: 26, p: [300, 260] }], [{ c: '#35a853', w: 34, p: [240, 10, 220, 200, 230, 380, 130, 400] }, { c: '#35a853', w: 34, p: [360, 10, 380, 200, 370, 380, 480, 400] }]];
  root.Tv = { begin: begin, step: step, draw: draw, size: function (w, h) { cv.width = w; cv.height = h; }, get: function () { return { state: state, players: players, scene: scene, game: game, rows: rows, code: code, trouble: trouble }; } };
})(window);
