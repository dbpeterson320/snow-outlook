// The phone: joins the TV, then draws whatever control the TV asks for.
(function (root) {
  var A = root.Art, doc = root.document, box = doc.getElementById('phone'), net = null, code = '', me = null, cur = null, last = null, boss = null, off = 0, tries = 0, sheet = null, ticker = null;
  function store(k, v) { try { if (v === undefined) return root.localStorage.getItem('dav-' + k) || ''; root.localStorage.setItem('dav-' + k, v); } catch (e) { return ''; } }
  function pid() { var p = store('pid'); if (!p) { var b = new Uint32Array(3); root.crypto.getRandomValues(b); p = Array.prototype.map.call(b, function (x) { return x.toString(36); }).join(''); store('pid', p); } return p; }
  var ID = pid();
  // Tiny element builder. Text is always set as text, never as markup.
  function el(tag, o, kids) { var e = doc.createElement(tag), k; o = o || {}; for (k in o) { if (k === 'text') e.textContent = o[k]; else if (k === 'on') for (var n in o.on) e.addEventListener(n, o.on[n]); else if (k === 'css') e.style.cssText = o[k]; else if (o[k] === true) e.setAttribute(k, ''); else if (o[k] !== false && o[k] != null) e.setAttribute(k, o[k]); } (kids || []).forEach(function (c) { if (c) e.appendChild(c); }); return e; }
  function btn(s, fn, cls) { return el('button', { type: 'button', 'class': cls || 'go', text: s, on: { click: fn } }); }
  function face(kind, px, o) { var c = el('canvas', { 'class': 'face', width: px * 2, height: px * 2, css: 'width:' + px + 'px;height:' + px + 'px', 'aria-hidden': 'true' }), g = c.getContext('2d'); if (g) A.head(g, kind, px, px * 1.14, px * 1.6, o); return c; }
  function send(m) { if (net) net.send(m); }
  function buzz(ms) { try { if (root.navigator.vibrate) root.navigator.vibrate(ms); } catch (e) {} }
  function show(cls, kids) { clearInterval(ticker); box.className = cls; box.textContent = ''; kids.forEach(function (k) { if (k) box.appendChild(k); }); root.scrollTo(0, 0); }
  function awake() { try { if (root.navigator.wakeLock) root.navigator.wakeLock.request('screen').catch(function () {}); } catch (e) {} }

  // ---- getting on the couch ----
  function askCode(msg) {
    var i = el('input', { id: 'code', maxlength: 7, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', 'aria-label': 'Code on the TV', placeholder: 'Code' });
    function ok(e) { if (e) e.preventDefault(); var c = root.Net.clean(i.value); if (c.length === 5) { code = c; try { root.history.replaceState(null, '', '#' + c); } catch (x) {} askName(); } else { i.focus(); note.textContent = 'The code is five letters.'; } }
    var note = el('p', { 'class': 'note', role: 'status', text: msg || '' });
    show('join', [el('h1', { text: 'Davenport' }), el('p', { text: 'Couch games for one TV and every phone.' }), el('form', { on: { submit: ok } }, [el('label', { 'for': 'code', text: 'Type the five letters on the TV' }), i, el('button', { type: 'submit', 'class': 'go', text: 'Next' })]), note, el('a', { href: 'demo.html', text: 'Try it alone on this phone' }), el('a', { href: '?tv', text: 'Use this screen as the TV' })]);
  }
  function askName(msg) {
    var kind = A.KINDS[store('kind')] ? store('kind') : A.ORDER[Math.floor(Math.random() * 8)], i = el('input', { id: 'name', maxlength: 12, autocomplete: 'off', spellcheck: 'false' }), grid; i.value = store('name');
    function paint() { grid.textContent = ''; A.ORDER.forEach(function (k) { var b = el('button', { type: 'button', 'class': 'pet', 'aria-pressed': k === kind ? 'true' : 'false', 'aria-label': A.KINDS[k].label, css: 'border-color:' + (k === kind ? A.KINDS[k].hat : 'transparent'), on: { click: function () { kind = k; paint(); } } }, [face(k, 62)]); grid.appendChild(b); }); }
    grid = el('div', { 'class': 'pets', role: 'group', 'aria-label': 'Pick your animal' }); paint();
    function ok(e) { if (e) e.preventDefault(); var n = i.value.trim(); if (!n) { i.focus(); note.textContent = 'What should the TV call you?'; return; } store('name', n); store('kind', kind); me = { name: n, kind: kind }; tries = 0; awake(); connect(); }
    var note = el('p', { 'class': 'note', role: 'status', text: msg || '' });
    show('join', [el('form', { on: { submit: ok } }, [el('label', { 'for': 'name', text: 'Your name' }), i, el('p', { 'class': 'lab', text: 'Your animal' }), grid, el('button', { type: 'submit', 'class': 'go', text: 'Get on the couch' })]), note]);
  }
  function connect() {
    if (net) net.stop(); cur = null; show('wait', [face(me.kind, 120, { blink: tries > 0 }), el('h2', { text: tries ? 'Finding the TV again' : 'Finding the TV' }), el('p', { text: tries > 2 ? 'Is this phone on the same Wi-Fi as the TV?' : 'One second.' }), tries > 1 ? btn('Type a new code', function () { if (net) net.stop(); askCode(); }, 'ghost') : null]);
    var mine = net = root.Net.phone(code, {
      open: function () { mine.send({ t: 'hello', pid: ID, name: me.name, kind: me.kind }); },
      msg: function (m) { if (mine === net) hear(m); },
      close: function (why) { if (mine !== net) return; closeSheet(); clearInterval(ticker); if (why === 'nocode' && tries === 0 && !store('joined-' + code)) return askCode('No TV has that code. Check the letters.'); if (why === 'browser') return askCode("This phone's browser is too old for the games. Try Chrome or Safari."); tries++; if (tries > 25) return askCode('The TV went away. Open the games on it again.'); setTimeout(function () { if (mine === net) connect(); }, Math.min(4000, 400 * tries)); }
    });
  }
  function hear(m) {
    if (m.t === 'hi') { tries = 0; store('joined-' + code, '1'); me.name = m.name; me.kind = m.kind; off = m.now - Date.now(); doc.documentElement.style.setProperty('--me', A.KINDS[me.kind].hat); }
    else if (m.t === 'no') { net.stop(); if (m.why === 'full') askCode('The couch is full. It seats eight.'); else askCode('You were taken off the couch.'); }
    else if (m.t === 'buzz') buzz(m.ms);
    else if (m.t === 'view') { boss = m.boss ? m : null; render(m.v); }
  }

  // ---- controls ----
  function top() { return el('header', {}, [face(me.kind, 40), el('b', { text: me.name }), boss ? btn('Remote', openSheet, 'chip') : null]); }
  function next(v) { return v.next ? btn(v.next, function () { send({ t: 'next' }); }, 'ghost') : null; }
  function render(v) {
    if (cur && last && last.k === v.k && last.id === v.id && !!boss === cur.boss && cur.update) { last = v; cur.update(v); return; }
    closeSheet(); last = v; cur = (VIEWS[v.k] || VIEWS.wait)(v) || {}; cur.boss = !!boss;
  }
  function holdable(b, down, up) { // press and hold that survives a finger sliding off
    var on = false; function a(e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) {} if (!on) { on = true; b.classList.add('on'); down(); } } function z() { if (on) { on = false; b.classList.remove('on'); up(); } }
    b.addEventListener('pointerdown', a); b.addEventListener('pointerup', z); b.addEventListener('pointercancel', z); b.addEventListener('lostpointercapture', z); b.letGo = z;
    b.addEventListener('keydown', function (e) { if ((e.key === ' ' || e.key === 'Enter') && !on) { e.preventDefault(); on = true; b.classList.add('on'); down(); } }); b.addEventListener('keyup', z); return b;
  }
  var VIEWS = {
    lobby: function (v) { var s = el('p', { text: v.sub }); show('wait', [top(), el('button', { type: 'button', 'class': 'big-face', 'aria-label': 'Hop', on: { pointerdown: function () { send({ t: 'hop' }); buzz(20); } } }, [face(me.kind, 190)]), el('h2', { text: 'Tap to hop' }), s]); return { update: function (v) { s.textContent = v.sub; } }; },
    wait: function (v) { var h = el('h2', { text: v.title }), s = el('p', { text: v.sub || '' }), n = el('div', { 'class': 'foot' }), was = v.next; if (v.next) n.appendChild(next(v)); show('wait', [top(), face(me.kind, 120, { blink: true }), h, s, n]); return { update: function (v) { h.textContent = v.title; s.textContent = v.sub || ''; if (v.next !== was) { was = v.next; n.textContent = ''; if (v.next) n.appendChild(next(v)); } } }; },
    menu: function (v) {
      function draw(v) { show('menu', [top(), el('h2', { text: 'Pick a game' })].concat(v.games.map(function (d) { var c = el('canvas', { width: 220, height: 220, 'aria-hidden': 'true' }), g = c.getContext('2d'), def = root.Games.filter(function (x) { return x.id === d.id; })[0]; if (g && def) def.icon(g, 110, 200, 180); return el('button', { type: 'button', 'class': 'card', disabled: !d.ok, css: 'background:' + d.tint, on: { click: function () { send({ t: 'choose', id: d.id }); } } }, [c, el('span', {}, [el('b', { text: d.name }), el('i', { text: d.ok ? d.line : 'Needs at least ' + d.min + ' phones.' })])]); }), [btn('Hop', function () { send({ t: 'hop' }); }, 'ghost')])); }
      var was = JSON.stringify(v); draw(v); return { update: function (n) { var j = JSON.stringify(n); if (j !== was) { was = j; draw(n); } } };
    },
    howto: function (v) { // others getting ready must never swap the button out from under a finger
      var was, w; function draw(v) { was = v.ready + '|' + v.lead; w = el('p', { text: '' }); show('menu', [top(), el('h2', { text: v.title }), el('ol', {}, v.how.map(function (s) { return el('li', { text: s }); })), v.ready ? w : btn('I am ready', function () { send({ t: 'ready' }); }), v.lead && v.ready ? btn('Start now', function () { send({ t: 'start' }); }, 'ghost') : null]); }
      function up(v) { if (was !== v.ready + '|' + v.lead) draw(v); w.textContent = 'Waiting for ' + v.wait + '.'; } up(v); return { update: up };
    },
    results: function (v) { show('wait', [top(), face(me.kind, 130, {}), el('h2', { text: v.title }), el('p', { text: v.sub }), v.lead ? el('div', { 'class': 'foot' }, [btn('Play it again', function () { send({ t: 'again' }); }), btn('Pick another game', function () { send({ t: 'home' }); }, 'ghost')]) : el('p', { text: v.who + ' has the remote.' })]); return { update: function () {} }; },
    hold: function (v) {
      var on = false, l = el('b', { text: v.label }), s = el('p', { text: v.sub }), b = holdable(el('button', { type: 'button', 'class': 'hold' }, [l]), function () { on = true; send({ t: 'hold', d: 1 }); }, function () { on = false; send({ t: 'hold', d: 0 }); });
      b.classList.toggle('off', !!v.off); show('play', [top(), s, b]); return { letGo: b.letGo, update: function (v) { l.textContent = v.label; s.textContent = v.sub; b.classList.toggle('off', !!v.off); if (v.off) b.letGo(); } };
    },
    drive: function (v) {
      var y = 0, held = { up: 0, down: 0 }; function tell() { var n = held.down - held.up; if (n !== y) { y = n; send({ t: 'steer', y: y }); } }
      function arrow(k, s, n) { return holdable(el('button', { type: 'button', 'class': 'arrow ' + k, 'aria-label': n }, [el('span', { text: s })]), function () { held[k] = 1; tell(); buzz(10); }, function () { held[k] = 0; tell(); }); }
      var cans = el('span', { 'class': 'cans' }), bo = el('button', { type: 'button', 'class': 'boost', on: { pointerdown: function (e) { e.preventDefault(); send({ t: 'boost' }); } } }, [el('b', { text: 'Boost' }), cans]), u = arrow('up', '\u25B2', 'Steer up'), d = arrow('down', '\u25BC', 'Steer down');
      function gas(v) { cans.textContent = ''; for (var i = 0; i < 3; i++) cans.appendChild(el('i', { 'class': i < v.gas ? 'full' : '' })); bo.classList.toggle('off', !v.gas); } gas(v); show('play drive', [top(), u, bo, d]); return { letGo: function () { u.letGo(); d.letGo(); }, update: gas };
    },
    pick: function (v) { show('ask', [top(), v.tag ? el('p', { 'class': 'tag', text: v.tag }) : null, el('h2', { text: v.title })].concat(v.opts.map(function (o, i) { return btn(o, function () { send({ t: 'pick', i: i, id: v.id }); }, 'opt'); }))); return { update: function () {} }; },
    num: function (v) {
      var n = Math.round((v.min + v.max) / 2), big = el('output', { text: n }), r = el('input', { type: 'range', min: v.min, max: v.max, step: 1, 'aria-label': v.title }); r.value = n; function set(x) { n = Math.max(v.min, Math.min(v.max, x)); r.value = n; big.textContent = n; } r.addEventListener('input', function () { set(+r.value); });
      show('ask', [top(), el('p', { 'class': 'tag', text: v.tag }), el('h2', { text: v.title }), el('div', { 'class': 'num' }, [btn('\u2212', function () { set(n - 1); }, 'chip'), el('div', {}, [big, el('p', { text: v.unit })]), btn('+', function () { set(n + 1); }, 'chip')]), r, btn('Lock it in', function () { send({ t: 'num', v: n, id: v.id }); })]); return { update: function () {} };
    },
    text: function (v) {
      var i = el('input', { id: 'say', maxlength: v.max, autocomplete: 'off', 'aria-label': v.title }), k = 0, c = el('canvas', { width: 200, height: 480, 'class': 'art', 'aria-hidden': 'true' }), g = c.getContext('2d'); if (g) A.monster(g, v.art, 0, 0, 1 / 3);
      show('ask', [top(), el('h2', { text: v.title }), c, el('form', { on: { submit: function (e) { e.preventDefault(); if (!i.value.trim()) { i.value = v.ideas[k++ % v.ideas.length]; return; } send({ t: 'say', v: i.value }); } } }, [i, btn('Surprise me', function () { i.value = v.ideas[k++ % v.ideas.length]; }, 'ghost'), el('button', { type: 'submit', 'class': 'go', text: 'That is the name' })])]); return { update: function () {} };
    },
    draw: function (v) {
      var INKS = ['#10242b', '#ef3b3b', '#ff8a1f', '#ffcf2e', '#35a853', '#2f7bff', '#9a5bff', '#ff6fae', '#8a5630'], list = [], ink = INKS[0], w = 12, now = null, c = el('canvas', { width: 1200, height: 960, 'class': 'pad', 'aria-label': 'Drawing pad' }), g = c.getContext('2d'), left = el('b', { 'class': 'left' }), row = el('div', { 'class': 'inks' }), sizes = el('div', { 'class': 'tools' }), sentDone = false;
      function paint() { if (!g) return; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 1200, 960); A.strokes(g, now ? list.concat([now]) : list, 0, 0, 2); g.fillStyle = '#ef3b3b'; [240, 360].forEach(function (x) { if (v.part > 0) g.fillRect(x * 2 - 5, 0, 10, 34); if (v.part < 2) g.fillRect(x * 2 - 5, 926, 10, 34); }); }
      function at(e) { var r = c.getBoundingClientRect(); return [Math.round((e.clientX - r.left) * 600 / (r.width || 1)), Math.round((e.clientY - r.top) * 480 / (r.height || 1))]; }
      function save(done) { send({ t: 'ink', id: v.id, s: list, done: !!done }); }
      c.addEventListener('pointerdown', function (e) { e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (x) {} now = { c: ink, w: w, p: at(e) }; paint(); });
      c.addEventListener('pointermove', function (e) { if (!now) return; e.preventDefault(); var p = at(e), q = now.p, n = q.length; if (Math.abs(p[0] - q[n - 2]) + Math.abs(p[1] - q[n - 1]) < 5) return; if (n < 1200) q.push(p[0], p[1]); paint(); });
      function up() { if (!now) return; list.push(now); now = null; paint(); save(); } c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
      function tools() { row.textContent = ''; INKS.concat(['#fffdf6']).forEach(function (k, i) { row.appendChild(el('button', { type: 'button', 'class': 'ink' + (k === ink ? ' sel' : ''), css: 'background:' + k, 'aria-label': i === 9 ? 'Eraser' : 'Color ' + (i + 1), text: i === 9 ? 'Erase' : '', on: { click: function () { ink = k; tools(); } } })); }); sizes.textContent = ''; [6, 12, 30, 60].forEach(function (s, i) { sizes.appendChild(el('button', { type: 'button', 'class': 'size' + (s === w ? ' sel' : ''), 'aria-label': ['Thin', 'Medium', 'Thick', 'Huge'][i], on: { click: function () { w = s; tools(); } } }, [el('i', { css: 'width:' + (6 + i * 7) + 'px;height:' + (6 + i * 7) + 'px' })])); }); sizes.appendChild(btn('Undo', function () { list.pop(); paint(); save(); }, 'chip')); }
      tools(); var note = el('p', { 'class': 'hint', text: v.title + ' ' + v.hint + '.' });
      show('pad-view', [el('header', {}, [face(me.kind, 40), note, left]), c, row, sizes, btn('Done', function () { if (!list.length) { note.textContent = 'Draw something first.'; return; } if (!sentDone) { sentDone = true; save(true); } }), boss ? btn('Remote', openSheet, 'ghost') : null]); paint();
      function clock() { var s = Math.max(0, Math.ceil((v.ends - Date.now() - off) / 1000)); left.textContent = s; left.classList.toggle('low', s < 11); } clock(); ticker = setInterval(clock, 500); return { update: function () {} };
    },
    gallery: function (v) {
      show('menu', [top(), el('h2', { text: v.title })].concat(v.items.map(function (m) { var c = el('canvas', { width: 600, height: 1560, 'class': 'poster', role: 'img', 'aria-label': m.name }), g = c.getContext('2d'); if (g) { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 600, 1560); A.monster(g, m.parts, 0, 0, 1); A.text(g, m.name, 300, 1520, 56, { a: 'center', c: A.INK, max: 560 }); }
        return el('figure', {}, [c, btn('Save ' + m.name, function () { c.toBlob(function (b) { var u = root.URL.createObjectURL(b), a = el('a', { href: u, download: m.name.replace(/[^\w -]/g, '') + '.png' }); doc.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { root.URL.revokeObjectURL(u); }, 4000); }); }, 'ghost')]); }), [next(v)])); return { update: function () {} };
    }
  };
  // ---- the remote: only the person who has it sees this ----
  function openSheet() {
    closeSheet(); if (!boss) return; if (cur && cur.letGo) cur.letGo(); var b = boss;
    sheet = el('div', { 'class': 'sheet', role: 'dialog', 'aria-label': 'Remote' }, [el('h2', { text: 'Remote' }), !b.away ? btn('Stop this game', function () { send({ t: 'home' }); closeSheet(); }) : null,
      btn(b.lag ? 'TV is casting: on' : 'TV is casting: off', function () { send({ t: 'lag', v: !b.lag }); closeSheet(); }, 'ghost'), el('p', { text: 'Turn this on if the picture runs behind. The moose gives everyone more time.' }), btn(b.quiet ? 'Sound: off' : 'Sound: on', function () { send({ t: 'quiet', v: !b.quiet }); closeSheet(); }, 'ghost')]
      .concat(b.people.filter(function (p) { return p.pid !== ID && !root.Net.demo(); }).map(function (p) { return el('div', { 'class': 'person' }, [face(p.kind, 40), el('b', { text: p.name }), p.on ? btn('Give remote', function () { send({ t: 'lead', pid: p.pid }); closeSheet(); }, 'chip') : null, btn('Remove', function () { send({ t: 'kick', pid: p.pid }); closeSheet(); }, 'chip')]); }), [btn('Close', closeSheet, 'ghost')])); doc.body.appendChild(sheet);
  }
  function closeSheet() { if (sheet) { sheet.remove(); sheet = null; } }
  function begin() {
    code = root.Net.clean(root.location.hash); doc.addEventListener('contextmenu', function (e) { if (box.className.indexOf('join') < 0) e.preventDefault(); });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) { if (cur && cur.letGo) cur.letGo(); } else awake(); });
    root.addEventListener('hashchange', function () { var c = root.Net.clean(root.location.hash); if (c.length === 5 && c !== code) { code = c; if (net) { var n = net; net = null; n.stop(); } askName(); } });
    if (code.length !== 5) return askCode(); if (!root.Net.demo() && store('joined-' + code) && store('name')) { me = { name: store('name'), kind: store('kind') }; connect(); } else askName();
  }
  root.Phone = { begin: begin };
})(window);
