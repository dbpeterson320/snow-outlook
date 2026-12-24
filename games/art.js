// Every picture in Davenport is drawn here with plain canvas shapes.
// Used by the TV (all of it) and by the phones (the animal heads and drawings).
(function (root) {
  var INK = '#10242b', CREAM = '#fff6df';
  var TAU = Math.PI * 2;
  // fur, second tone, hat colour. The hat colour is the player's colour everywhere.
  var KINDS = {
    fox:     { label: 'Fox',     fur: '#ea7430', two: '#fff1dc', hat: '#2f7bff' },
    owl:     { label: 'Owl',     fur: '#a06f43', two: '#f0d7a8', hat: '#ffcf2e' },
    bear:    { label: 'Bear',    fur: '#5d4738', two: '#c79a6b', hat: '#ef3b3b' },
    loon:    { label: 'Loon',    fur: '#1c2b36', two: '#ffffff', hat: '#35c46a' },
    walleye: { label: 'Walleye', fur: '#a8a23c', two: '#f3ecc0', hat: '#ff6fae' },
    raccoon: { label: 'Raccoon', fur: '#8f9ba7', two: '#eef2f5', hat: '#ff9a1f' },
    rabbit:  { label: 'Rabbit',  fur: '#f4ebe1', two: '#f7b7c4', hat: '#9a5bff' },
    beaver:  { label: 'Beaver',  fur: '#a9652f', two: '#e9c08d', hat: '#19c8cf' }
  };
  var ORDER = ['fox', 'owl', 'bear', 'loon', 'walleye', 'raccoon', 'rabbit', 'beaver'];

  function rr(g, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function box(g, x, y, w, h, r, c) { g.fillStyle = c; rr(g, x, y, w, h, r); g.fill(); }
  function oval(g, x, y, a, b, c, rot) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, rot || 0, 0, TAU); g.fill(); }
  function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); for (var i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); g.closePath(); g.fill(); }
  function line(g, x1, y1, x2, y2, w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function font(size, f) { return f === 'S' ? '400 ' + size + 'px Shrikhand, "Cooper Black", serif' : (f === 'M' ? '500 ' : '800 ') + size + 'px Lexend, Verdana, sans-serif'; }
  // One line of text that shrinks to fit max.
  function text(g, s, x, y, size, o) {
    o = o || {}; s = String(s); g.font = font(size, o.f); g.textAlign = o.a || 'left'; g.textBaseline = 'alphabetic';
    if (o.max) { var w = g.measureText(s).width; if (w > o.max) g.font = font(Math.floor(size * o.max / w), o.f); }
    g.fillStyle = o.c || CREAM; g.fillText(s, x, y);
    return g.measureText(s).width;
  }
  // Wrapped text. Returns the y under the last line.
  function wrap(g, s, x, y, size, max, o) {
    o = o || {}; var lh = o.lh || size * 1.18, words = String(s).split(' '), cur = '', lines = [];
    g.font = font(size, o.f);
    for (var i = 0; i < words.length; i++) { var t = cur ? cur + ' ' + words[i] : words[i]; if (cur && g.measureText(t).width > max) { lines.push(cur); cur = words[i]; } else cur = t; }
    lines.push(cur);
    if (o.lines && lines.length > o.lines && size > 20) return wrap(g, s, x, y, size * 0.92, max, Object.assign({}, o, { lh: 0 }));
    if (o.mid) y -= (lines.length - 1) * lh / 2;
    for (i = 0; i < lines.length; i++) text(g, lines[i], x, y + i * lh, size, { f: o.f, a: o.a, c: o.c, max: max });
    return y + lines.length * lh;
  }

  function eyes(g, dx, y, r, o, white) {
    for (var i = -1; i <= 1; i += 2) {
      if (o.blink) { line(g, i * dx - r * 0.8, y, i * dx + r * 0.8, y, 4, white ? '#fff' : INK); continue; }
      if (white) oval(g, i * dx, y, r * 1.55, r * 1.7, white);
      oval(g, i * dx + (o.look || 0) * r * 0.5, y, r, r * 1.12, INK);
      oval(g, i * dx + (o.look || 0) * r * 0.5 + r * 0.3, y - r * 0.4, r * 0.34, r * 0.34, '#fff');
    }
  }
  function mouth(g, y, o, c) {
    if (o.mouth === 'o') { oval(g, 0, y + 3, 7, 9, '#7a1f2b'); return; }
    g.strokeStyle = c || INK; g.lineWidth = 3.6; g.lineCap = 'round'; g.beginPath();
    if (o.mouth === 'sad') g.arc(0, y + 12, 9, Math.PI * 1.15, Math.PI * 1.85); else g.arc(0, y - 6, 10, Math.PI * 0.15, Math.PI * 0.85);
    g.stroke();
  }
  function hat(g, c, y) {
    // Knit hat: dome, two stripes of knit, folded band, pompom.
    g.fillStyle = c; g.beginPath(); g.moveTo(-37, y); g.bezierCurveTo(-37, y - 48, 37, y - 48, 37, y); g.closePath(); g.fill();
    g.save(); g.beginPath(); g.moveTo(-37, y); g.bezierCurveTo(-37, y - 48, 37, y - 48, 37, y); g.closePath(); g.clip();
    g.fillStyle = 'rgba(255,255,255,.34)'; for (var i = -4; i < 4; i++) poly(g, [i * 12, y - 12, i * 12 + 6, y - 20, i * 12 + 12, y - 12, i * 12 + 6, y - 15], 'rgba(255,255,255,.55)');
    g.restore();
    box(g, -41, y - 8, 82, 17, 8, c); g.save(); rr(g, -41, y - 8, 82, 17, 8); g.clip(); g.fillStyle = 'rgba(16,36,43,.2)';
    for (i = -40; i < 42; i += 10) g.fillRect(i, y - 8, 3, 17); g.restore();
    oval(g, 0, y - 40, 12, 12, '#fff'); oval(g, -3, y - 43, 5, 5, c);
  }
  // Head, centred on the face. s is the rough height in pixels.
  function head(g, kind, x, y, s, o) {
    o = o || {}; var k = KINDS[kind] || KINDS.fox, i;
    g.save(); g.translate(x, y); g.scale(s / 110, s / 110); if (o.tilt) g.rotate(o.tilt);
    if (kind === 'fox') {
      for (i = -1; i <= 1; i += 2) { poly(g, [i * 44, -8, i * 46, -48, i * 12, -30], k.fur); poly(g, [i * 39, -16, i * 40, -38, i * 20, -28], INK); }
      g.fillStyle = k.fur; g.beginPath(); g.moveTo(-46, -8); g.quadraticCurveTo(-40, -36, 0, -36); g.quadraticCurveTo(40, -36, 46, -8); g.quadraticCurveTo(38, 22, 0, 46); g.quadraticCurveTo(-38, 22, -46, -8); g.fill();
      for (i = -1; i <= 1; i += 2) { g.fillStyle = k.two; g.beginPath(); g.moveTo(i * 45, -2); g.quadraticCurveTo(i * 22, 2, 0, 24); g.lineTo(0, 46); g.quadraticCurveTo(i * 36, 24, i * 45, -2); g.fill(); }
      eyes(g, 18, 4, 6, o); oval(g, 0, 26, 8, 6, INK); mouth(g, 36, o); hat(g, k.hat, -22);
    } else if (kind === 'owl') {
      for (i = -1; i <= 1; i += 2) poly(g, [i * 40, -10, i * 48, -50, i * 14, -32], k.fur);
      oval(g, 0, 2, 46, 43, k.fur); oval(g, -17, 4, 21, 22, k.two); oval(g, 17, 4, 21, 22, k.two);
      eyes(g, 17, 4, 9.5, o, '#ffb400'); poly(g, [-8, 15, 8, 15, 0, 32], '#f08a24');
      if (o.mouth === 'o') oval(g, 0, 36, 5, 5, '#7a1f2b'); hat(g, k.hat, -24);
    } else if (kind === 'bear') {
      for (i = -1; i <= 1; i += 2) { oval(g, i * 38, -24, 15, 15, k.fur); oval(g, i * 38, -24, 8, 8, k.two); }
      oval(g, 0, 4, 45, 42, k.fur); oval(g, 0, 22, 23, 17, k.two); eyes(g, 17, 0, 6, o, o.blink ? '' : '#fff'); oval(g, 0, 15, 9, 6.5, INK); mouth(g, 31, o); hat(g, k.hat, -22);
    } else if (kind === 'loon') {
      oval(g, 0, 4, 42, 42, k.fur);
      g.save(); g.beginPath(); g.ellipse(0, 4, 42, 42, 0, 0, TAU); g.clip(); for (i = -1; i <= 1; i += 2) { oval(g, i * 33, 22, 3, 3, '#fff'); oval(g, i * 27, 32, 3, 3, '#fff'); oval(g, i * 37, 11, 2.4, 2.4, '#fff'); oval(g, i * 19, 39, 2.4, 2.4, '#fff'); } g.restore();
      for (i = -1; i <= 1; i += 2) { if (o.blink) line(g, i * 18 - 8, 0, i * 18 + 8, 0, 4, '#fff'); else { oval(g, i * 18, 0, 10, 10, '#ff3b30'); oval(g, i * 18 + (o.look || 0) * 3, 0, 5, 5, INK); oval(g, i * 18 + 3, -3, 2.4, 2.4, '#fff'); } }
      poly(g, [-10, 10, 10, 10, 0, 40], '#aebac3'); poly(g, [-10, 10, 10, 10, 0, 19], '#dbe3e8'); hat(g, k.hat, -20);
    } else if (kind === 'walleye') {
      for (i = -1; i <= 1; i += 2) { poly(g, [i * 38, 0, i * 62, -14, i * 58, 10, i * 62, 28, i * 36, 20], '#e2b93b'); }
      oval(g, 0, 4, 44, 42, k.fur); oval(g, 0, 28, 34, 18, k.two);
      for (i = -2; i <= 2; i++) oval(g, i * 15, -12 + Math.abs(i) * 3, 3.5, 6, '#6d6a22');
      eyes(g, 20, 2, 9, o, '#fff7d0'); 
      if (o.mouth === 'o') oval(g, 0, 28, 12, 12, '#7a1f2b'); else { g.strokeStyle = INK; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); if (o.mouth === 'sad') g.arc(0, 40, 16, Math.PI * 1.15, Math.PI * 1.85); else g.arc(0, 16, 18, 0.35, Math.PI - 0.35); g.stroke(); }
      hat(g, k.hat, -22);
    } else if (kind === 'raccoon') {
      for (i = -1; i <= 1; i += 2) { oval(g, i * 36, -26, 13, 15, k.fur); oval(g, i * 36, -25, 7, 9, INK); }
      oval(g, 0, 4, 46, 41, k.fur); oval(g, 0, 26, 26, 18, k.two);
      g.save(); g.beginPath(); g.ellipse(0, 4, 46, 41, 0, 0, TAU); g.clip(); for (i = -1; i <= 1; i += 2) { oval(g, i * 24, 7, 25, 13, k.two, i * 0.35); oval(g, i * 23, 5, 21, 12, '#2b343c', i * 0.35); } g.restore();
      eyes(g, 18, 3, 5.5, o, o.blink ? '#fff' : '#fff'); oval(g, 0, 20, 8, 6, INK); mouth(g, 33, o); hat(g, k.hat, -22);
    } else if (kind === 'rabbit') {
      for (i = -1; i <= 1; i += 2) { oval(g, i * 36, -44, 11, 32, k.fur, i * 0.42); oval(g, i * 36, -44, 5.5, 23, k.two, i * 0.42); }
      oval(g, 0, 5, 43, 41, k.fur); oval(g, -27, 18, 8, 6, k.two); oval(g, 27, 18, 8, 6, k.two);
      eyes(g, 17, 3, 6.4, o); oval(g, 0, 17, 6, 4.5, '#e2748c'); if (o.mouth !== 'o') box(g, -6, 28, 12, 11, 2, '#fff'); mouth(g, 26, o); if (o.mouth !== 'o') line(g, 0, 30, 0, 37, 1.6, '#c9bfb4'); hat(g, k.hat, -20);
    } else {
      for (i = -1; i <= 1; i += 2) oval(g, i * 39, -20, 11, 11, k.fur);
      oval(g, 0, 4, 46, 41, k.fur); oval(g, 0, 23, 27, 17, k.two); eyes(g, 18, 0, 6, o, o.blink ? '' : '#fff'); oval(g, 0, 14, 10, 7, INK);
      if (o.mouth === 'o') mouth(g, 28, o); else { box(g, -9, 26, 18, 17, 3, '#fff'); line(g, 0, 28, 0, 41, 1.8, '#c8b8a2'); g.strokeStyle = INK; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-16, 24); g.quadraticCurveTo(0, 31, 16, 24); g.stroke(); }
      hat(g, k.hat, -22);
    }
    g.restore();
  }
  // Whole animal. x,y is where the feet (or the seat) touch. s is the full height.
  // o.pose: 'sit' | 'walk'; o.t walk phase; o.belly 0..1; o.dir -1 | 1; o.hold draws a pancake plate.
  function animal(g, kind, x, y, s, o) {
    o = o || {}; var k = KINDS[kind] || KINDS.fox, u = s / 200, b = o.belly || 0, bob = 0, i;
    g.save(); g.translate(x, y); g.scale(u, u);
    if (o.pose === 'walk') {
      bob = -Math.abs(Math.sin(o.t || 0)) * 7;
      for (i = 0; i < 2; i++) { var a = Math.sin((o.t || 0) + i * Math.PI) * 15; oval(g, a + (i ? 13 : -13), -7 + Math.min(0, -Math.cos((o.t || 0) + i * Math.PI) * 7), 17, 9, i ? k.fur : shade(k.fur, -0.18)); }
      oval(g, 0, -52 + bob, 34 + b * 22, 44 + b * 5, k.fur); oval(g, 6 * (o.dir || 1), -46 + bob, 22 + b * 19, 32 + b * 4, k.two);
      if (o.hold) { var hx = (o.dir || 1) * (44 + b * 14); pancakes(g, hx, -46 + bob, 1, 0.62); oval(g, hx * 0.72, -50 + bob, 13, 9, k.fur); }
      else { oval(g, 30 * (o.dir || 1) + b * 14, -62 + bob, 9, 15, shade(k.fur, -0.12), -0.6 * (o.dir || 1)); }
    } else {
      for (i = -1; i <= 1; i += 2) { box(g, i * 19 - 14, -34, 28, 52, 13, shade(k.fur, -0.1)); oval(g, i * 21, 20, 20, 11, shade(k.fur, -0.24)); }
      oval(g, 0, -58, 42, 48, k.fur); oval(g, 0, -50, 27, 35, k.two);
      for (i = -1; i <= 1; i += 2) oval(g, i * 40, -62 - (o.cheer ? 26 : 0), 10, 24, shade(k.fur, -0.12), i * (o.cheer ? 2.6 : -0.35));
    }
    box(g, -30, -100 + bob, 60, 15, 7, k.hat); box(g, 12 * (o.dir || 1) - 7, -94 + bob, 15, 32, 5, k.hat); 
    g.restore();
    head(g, kind, x, y + (-134 + bob) * u, 112 * u, o);
  }
  function shade(hex, f) {
    var n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); });
    return 'rgb(' + c.join(',') + ')';
  }
  function pancakes(g, x, y, n, s) {
    g.save(); g.translate(x, y); g.scale(s, s); oval(g, 0, 8, 46, 11, '#e8eef0'); oval(g, 0, 6, 36, 8, '#c8d3d7');
    for (var i = 0; i < n; i++) { var yy = -i * 9, dx = Math.sin(i * 2.3) * 3; oval(g, dx, yy + 3, 33, 9, '#a5601f'); oval(g, dx, yy, 33, 9, '#e8a545'); }
    var top = -(n - 1) * 9; oval(g, Math.sin((n - 1) * 2.3) * 3, top - 1, 24, 5.5, '#8a3d10'); box(g, -7, top - 9, 14, 8, 2, '#ffe680');
    g.restore();
  }
  // The davenport. Plaid, cushions, wooden feet.
  function plaid(g, x, y, w, h, r, base) {
    g.save(); rr(g, x, y, w, h, r); g.clip(); g.fillStyle = base; g.fillRect(x, y, w, h);
    var p = 104, i;
    for (i = Math.floor(x / p) * p; i < x + w; i += p) { g.fillStyle = 'rgba(122,28,24,.34)'; g.fillRect(i, y, 34, h); g.fillStyle = 'rgba(255,226,120,.62)'; g.fillRect(i + 62, y, 7, h); }
    for (i = y - (y % p); i < y + h; i += p) { g.fillStyle = 'rgba(122,28,24,.34)'; g.fillRect(x, i, w, 34); g.fillStyle = 'rgba(255,226,120,.62)'; g.fillRect(x, i + 62, w, 7); }
    g.restore();
  }
  function couchBack(g, x, y, w) { plaid(g, x + 40, y, w - 80, 300, 54, '#f0702c'); g.fillStyle = 'rgba(16,36,43,.16)'; rr(g, x + 40, y + 190, w - 80, 110, 0); g.fill(); }
  function couchFront(g, x, y, w, seats) {
    var i, sw = (w - 190) / 3;
    for (i = -1; i <= 1; i += 2) box(g, i < 0 ? x + 70 : x + w - 110, y + 330, 40, 56, 8, '#5a3216');
    plaid(g, x + 60, y + 256, w - 120, 92, 18, '#d95a1c');
    plaid(g, x + 90, y + 204, w - 180, 60, 0, '#d95a1c');
    for (i = 0; i < 3; i++) { plaid(g, x + 95 + i * sw, y + 200, sw - 8, 74, 26, '#f58238'); }
    plaid(g, x, y + 92, 118, 262, 52, '#f0702c'); plaid(g, x + w - 118, y + 92, 118, 262, 52, '#f0702c');
  }
  // A drawing made on a phone: [{c, w, p:[x,y,x,y...]}] in a 600 x 480 box.
  function strokes(g, list, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.rect(0, 0, 600, 480); g.clip(); g.lineCap = 'round'; g.lineJoin = 'round';
    for (var i = 0; i < list.length; i++) {
      var k = list[i], p = k.p; g.strokeStyle = g.fillStyle = k.c; g.lineWidth = k.w;
      if (p.length < 4) { g.beginPath(); g.arc(p[0], p[1], k.w / 2, 0, TAU); g.fill(); continue; }
      g.beginPath(); g.moveTo(p[0], p[1]);
      for (var j = 2; j < p.length - 2; j += 2) g.quadraticCurveTo(p[j], p[j + 1], (p[j] + p[j + 2]) / 2, (p[j + 1] + p[j + 3]) / 2);
      g.lineTo(p[p.length - 2], p[p.length - 1]); g.stroke();
    }
    g.restore();
  }
  function monster(g, parts, x, y, s) { for (var i = 0; i < 3; i++) strokes(g, parts[i] || [], x, y + i * 480 * s, s); }
  function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.46 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  function pine(g, x, y, s, c) { c = c || '#1f5a4b'; box(g, x - s * 0.07, y - s * 0.12, s * 0.14, s * 0.18, 2, '#5a3a22'); for (var i = 0; i < 3; i++) { var w = s * (0.36 - i * 0.08), yy = y - s * (0.1 + i * 0.27); poly(g, [x - w, yy, x + w, yy, x, yy - s * 0.42], i % 2 ? shade(c, 0.06) : c); poly(g, [x - w * 0.42, yy - s * 0.24, x + w * 0.42, yy - s * 0.24, x, yy - s * 0.42], '#fff'); } }

  var Art = { INK: INK, CREAM: CREAM, KINDS: KINDS, ORDER: ORDER, rr: rr, box: box, oval: oval, poly: poly, line: line, font: font, text: text, wrap: wrap, head: head, animal: animal, shade: shade, pancakes: pancakes, plaid: plaid, couchBack: couchBack, couchFront: couchFront, strokes: strokes, monster: monster, star: star, pine: pine };
  if (typeof module !== 'undefined' && module.exports) module.exports = Art; else root.Art = Art;
})(this);
