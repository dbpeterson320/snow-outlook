// The one-phone demo: the TV on top, your phone underneath, and three pretend players on the couch.
(function (root) {
  // demo.html#wifi: no pretend players. Both halves use the real connection, to check that it works. Type the TV's code below.
  if (root.location.hash === '#wifi') { ['index.html?tv', 'index.html?phone'].forEach(function (src, i) { var f = root.document.createElement('iframe'); f.id = i ? 'hand' : 'screen'; f.title = i ? 'Your phone' : 'The TV'; f.src = src; root.document.body.appendChild(f); }); return; }
  var BOTS = [{ name: 'Moe', kind: 'walleye' }, { name: 'Pip', kind: 'owl' }, { name: 'Gus', kind: 'beaver' }], hub = root.DEMO = { phones: {}, n: 0, tv: null, ready: function () { root.setInterval(think, 90); } };
  var doc = root.document, tv = null, mem = {}, t0 = Date.now();
  function frame(id, src, title) { var f = doc.createElement('iframe'); f.id = id; f.src = src; f.title = title; doc.body.appendChild(f); return f; }
  function say(b, m) { hub.tv.msg(b.id, JSON.parse(JSON.stringify(m))); }
  function soon(b, key, wait, fn) { if (b.key !== key) { b.key = key; b.at = now() + wait * (0.6 + Math.random() * 0.8); b.did = false; } if (!b.did && now() > b.at) { b.did = true; fn(); } }
  function now() { return (Date.now() - t0) / 1000; }
  function doodle(part) { // a different scribble each time
    var inks = ['#ef3b3b', '#35a853', '#2f7bff', '#9a5bff', '#ff8a1f'], c = inks[Math.floor(Math.random() * 5)], c2 = inks[Math.floor(Math.random() * 5)], r = function (a, b) { return Math.round(a + Math.random() * (b - a)); }, w = r(70, 210), L, s = [], i;
    function both(p, col, wd) { s.push({ c: col, w: wd, p: p }); s.push({ c: col, w: wd, p: p.map(function (v, i) { return i % 2 ? v : 600 - v; }) }); }
    if (part === 0) { both([240, 478, 300 - w, r(280, 360), 300 - w * 0.9, r(90, 170), 300, r(50, 90)], c, 24); both([r(190, 250), 230], '#10242b', r(30, 70)); s.push({ c: '#ef3b3b', w: 18, p: [300 - w * 0.5, r(330, 380), 300, r(330, 410), 300 + w * 0.5, r(330, 380)] }); for (i = 0; i < r(1, 4); i++) both([300 - w * 0.6 + i * 40, 110, 300 - w * 0.8 + i * 40, r(5, 60)], c2, 16); }
    if (part === 1) { both([240, 2, 300 - w, r(120, 200), 300 - w * 0.9, r(300, 380), 240, 478], c, 26); for (i = 0; i < r(1, 4); i++) both([300 - w * 0.9, 130 + i * 90, r(20, 80), r(40, 420)], c2, 20); for (i = 0; i < 3; i++) s.push({ c: c2, w: r(18, 44), p: [300, 120 + i * 110] }); }
    if (part === 2) { L = r(90, 200); both([240, 2, L, 210, L + 20, 380, L - 80, 420], c, 28); both([L - 80, 420, L + 40, 440], c2, 36); }
    return s;
  }
  function think() {
    if (!tv || !tv.Tv || !hub.tv) return; var g = tv.Tv.get(), you = g.players.some(function (p) { return p.lead && p.online; }) && Object.keys(hub.phones).length;
    if (!you) return; // you sit down first, so you get the remote
    BOTS.forEach(function (b, i) {
      if (!b.id) { if (b.wait === undefined) b.wait = now() + 0.7 + i * 0.6; if (now() > b.wait) { b.id = 'bot' + i; hub.tv.join(b.id); say(b, { t: 'hello', pid: 'bot-' + i, name: b.name, kind: b.kind }); } return; }
      var p = g.players.filter(function (q) { return q.pid === 'bot-' + i; })[0]; if (!p) return;
      if (g.state === 'lobby') { if (Math.random() < 0.012) say(b, { t: 'hop' }); return; }
      if (g.state === 'howto') { soon(b, 'how' + g.game.id, 1.4, function () { say(b, { t: 'ready' }); }); return; }
      if (g.state !== 'play' || !g.scene) { b.key = ''; return; }
      var s = g.scene, id = g.game.id;
      if (id === 'moose') { var m = s.mood(); if (mem.m !== m) { mem.m = m; mem.at = now(); BOTS.forEach(function (x) { x.brave = Math.random() < 0.3 ? 0.9 : 0.15; }); } var d = now() - mem.at, go = m === 'asleep' ? d > 0.45 : m === 'stir' ? d < 0.35 + b.brave : d < 0.35; if (go !== b.on) { b.on = go; say(b, { t: 'hold', d: go ? 1 : 0 }); } }
      if (id === 'race') { var a = s.P[p.pid]; if (!a || now() < (b.next || 0)) return; b.next = now() + 0.28; var goal = s.mid(a.x + 260) + (i - 1) * 40; s.things.forEach(function (o) { if (o.k === 'log' && o.x > a.x + 60 && o.x < a.x + 560) { var y = s.mid(o.x) + o.o * s.half(o.x); if (Math.abs(y - a.y) < 80) goal = y + (o.o > 0 ? -130 : 130); } }); var e = goal - a.y + (Math.random() - 0.5) * 70; say(b, { t: 'steer', y: e > 24 ? 1 : e < -24 ? -1 : 0 }); if (Math.random() < 0.05) say(b, { t: 'boost' }); }
      if (id === 'chair' || id === 'monster') { var v = s.view(p); if (v.k === 'wait' || v.k === 'gallery') return; soon(b, id + v.id, v.k === 'draw' ? 9 : 3.5, function () {
        if (v.k === 'pick') say(b, { t: 'pick', id: v.id, i: Math.floor(Math.random() * v.opts.length) }); else if (v.k === 'num') say(b, { t: 'num', id: v.id, v: Math.round(v.min + Math.random() * (v.max - v.min) * 0.8) }); else if (v.k === 'text') say(b, { t: 'say', v: v.ideas[i] }); else if (v.k === 'draw') say(b, { t: 'ink', id: v.id, s: doodle(v.part), done: true }); }); }
    });
  }
  var f = frame('screen', 'index.html?tv&demo', 'The TV'); f.addEventListener('load', function () { tv = f.contentWindow; });
  var h = frame('hand', 'index.html?phone&demo#DEMOS', 'Your phone'); h.addEventListener('load', function () { h.contentWindow.addEventListener('pointerup', function () { if (tv && tv.Sound) tv.Sound.wake(); }); });
})(window);
