// Small sounds made on the spot, so there are no audio files. The TV needs one press of anything before a browser allows sound.
(function (root) {
  var ac = null, out = null, on = true;
  function wake() { try { if (!ac) { var H = root; try { if (root.parent.DEMO) H = root.parent; } catch (x) {} var C = H.AudioContext || H.webkitAudioContext; if (!C) return; ac = new C(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); } catch (e) {} }
  ['keydown', 'pointerdown', 'click'].forEach(function (e) { root.addEventListener(e, wake); });
  function ready() { return on && ac && ac.state === 'running'; }
  function tone(f, t, d, type, v, to) {
    if (!ready()) return; var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (t || 0);
    o.type = type || 'triangle'; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d);
    g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(v || 0.3, s + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(g); g.connect(out); o.start(s); o.stop(s + d + 0.05);
  }
  function hiss(t, d, freq, v) {
    if (!ready()) return; var n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0), i; for (i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v || 0.3; s.connect(f); f.connect(g); g.connect(out); s.start(ac.currentTime + (t || 0));
  }
  var S = {
    pop: function () { tone(330, 0, 0.12, 'triangle', 0.35, 620); }, tick: function () { tone(880, 0, 0.05, 'square', 0.08); }, beep: function () { tone(440, 0, 0.16, 'square', 0.16); }, go: function () { tone(880, 0, 0.4, 'square', 0.18); },
    good: function () { tone(523, 0, 0.12); tone(784, 0.1, 0.2); }, bad: function () { tone(220, 0, 0.3, 'sawtooth', 0.2, 90); },
    win: function () { [392, 494, 587, 784, 587, 784].forEach(function (f, i) { tone(f, i * 0.13, i === 5 ? 0.6 : 0.16, 'triangle', 0.32); }); },
    drum: function () { for (var i = 0; i < 14; i++) hiss(i * 0.06, 0.06, 260, 0.35 + i * 0.03); hiss(0.9, 0.5, 5200, 0.4); },
    snore: function () { hiss(0, 1.1, 170, 0.5); tone(95, 0, 1, 'sawtooth', 0.07, 70); }, huh: function () { tone(150, 0, 0.35, 'sawtooth', 0.2, 260); }, bellow: function () { tone(120, 0, 0.9, 'sawtooth', 0.4, 210); tone(126, 0, 0.9, 'square', 0.16, 214); },
    boost: function () { hiss(0, 0.5, 900, 0.4); tone(140, 0, 0.5, 'sawtooth', 0.16, 420); }, crash: function () { hiss(0, 0.35, 420, 0.6); }
  };
  root.Sound = { play: function (n) { try { if (S[n]) S[n](); } catch (e) {} }, wake: wake, awake: function () { return !!ac && ac.state === 'running'; }, set: function (v) { on = v; } };
})(window);
