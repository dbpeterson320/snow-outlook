// The wire between the TV and the phones. Two ways to do it, same four events.
// TV:    Net.tv(code, {ready, join(id), msg(id,data), leave(id), fail(why)}) -> {send(id,data), kick(id), code}
// Phone: Net.phone(code, {open, msg(data), close(why)}) -> {send(data), stop}
(function (root) {
  var PRE = 'davenport-v1-', LETTERS = 'BCDFGHJKLMNPQRSTVWXZ', QUIET = 9000, BEAT = 2000;
  // DAVENPORT.peer can name another pairing server: {host, port, path}.
  function opts() { return Object.assign({ debug: 0 }, root.DAVENPORT.peer); }
  function newCode() { var s = '', i, b = new Uint32Array(5); root.crypto.getRandomValues(b); for (i = 0; i < 5; i++) s += LETTERS[b[i] % LETTERS.length]; return s; }
  function clean(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); }

  // ---- straight across the Wi-Fi ----
  function tvPeer(code, on, keep) {
    var conns = {}, n = 0, peer, dead = false, ready = false, tries = 0, held = keep ? 5 : 0;
    function start() {
      peer = new root.Peer(PRE + code, opts());
      peer.on('open', function () { tries = 0; if (!ready) { ready = true; on.ready(code); } });
      peer.on('connection', function (c) {
        var id = 'c' + (++n), rec = { c: c, last: Date.now(), open: false }; conns[id] = rec;
        c.on('open', function () { rec.open = true; rec.last = Date.now(); on.join(id); });
        c.on('data', function (d) { rec.last = Date.now(); if (d && d.t !== 'beat') on.msg(id, d); });
        c.on('close', function () { drop(id); });
        c.on('error', function () { drop(id); });
      });
      // Losing the pairing service doesn't hurt phones already playing. Go back so new ones can join.
      peer.on('disconnected', function () { if (!dead) setTimeout(function () { if (!dead && !peer.destroyed) try { peer.reconnect(); } catch (e) {} }, 1500 + 1500 * Math.min(8, tries++)); });
      peer.on('error', function (e) {
        if (e.type === 'unavailable-id' && !ready) { try { peer.destroy(); } catch (x) {} if (held-- > 0) setTimeout(start, 1500); else { code = newCode(); start(); } }
        else if (e.type === 'browser-incompatible') on.fail('browser');
        else if (!ready) { on.fail('network'); try { peer.destroy(); } catch (x) {} setTimeout(function () { if (!dead) start(); }, 3000); }
      });
    }
    function drop(id) { var r = conns[id]; if (!r) return; delete conns[id]; try { r.c.close(); } catch (e) {} if (r.open) on.leave(id); }
    setInterval(function () { var t = Date.now(); Object.keys(conns).forEach(function (id) { if (t - conns[id].last > QUIET) drop(id); else send(id, { t: 'beat' }); }); }, BEAT);
    function send(id, d) { var r = conns[id]; if (r && r.open) try { r.c.send(d); } catch (e) {} }
    start();
    return { send: send, kick: drop };
  }
  function phonePeer(code, on) {
    var peer, c, last = 0, stopped = false, opened = false, done = false;
    function end(why) { if (done) return; done = true; clearInterval(iv); try { peer.destroy(); } catch (e) {} if (!stopped) on.close(why); }
    var iv = setInterval(function () { var t = Date.now(); if (opened) { if (t - last > QUIET) return end('lost'); try { c.send({ t: 'beat' }); } catch (e) {} } else if (t - born > 15000) end('slow'); }, BEAT), born = Date.now();
    peer = new root.Peer(opts());
    peer.on('open', function () {
      c = peer.connect(PRE + code, { reliable: true });
      c.on('open', function () { opened = true; last = Date.now(); on.open(); });
      c.on('data', function (d) { last = Date.now(); if (d && d.t !== 'beat') on.msg(d); });
      c.on('close', function () { end('lost'); }); c.on('error', function () { end('lost'); });
    });
    peer.on('error', function (e) { if (e.type === 'peer-unavailable') end('nocode'); else if (e.type === 'browser-incompatible') end('browser'); else if (!opened) end('network'); });
    return { send: function (d) { if (opened && !done) try { c.send(d); } catch (e) {} }, stop: function () { stopped = true; end(); } };
  }

  // ---- through this site's own server ----
  function wsUrl(q) { return root.location.origin.replace(/^http/, 'ws') + '/relay/' + q; }
  function tvRelay(code, on) {
    var ws, ready = false, key = newCode() + newCode(), wait = 500;
    function start() {
      ws = new root.WebSocket(wsUrl(code + '?role=tv&key=' + key));
      ws.onmessage = function (e) {
        var m = JSON.parse(e.data);
        if (m.ok) { wait = 500; if (!ready) { ready = true; on.ready(code); } }
        else if (m.taken) { code = newCode(); ws.onclose = null; ws.close(); setTimeout(start, 50); }
        else if (m.join) on.join(m.join); else if (m.leave) on.leave(m.leave); else if (m.from && m.d && m.d.t !== 'beat') on.msg(m.from, m.d);
      };
      ws.onclose = function () { if (!ready) on.fail('network'); setTimeout(start, wait); wait = Math.min(8000, wait * 2); };
    }
    setInterval(function () { if (ws.readyState === 1) ws.send('{"beat":1}'); }, 20000);
    start();
    function out(o) { if (ws.readyState === 1) ws.send(JSON.stringify(o)); }
    return { send: function (id, d) { out({ to: id, d: d }); }, kick: function (id) { out({ kick: id }); on.leave(id); } };
  }
  function phoneRelay(code, on) {
    var ws = new root.WebSocket(wsUrl(code + '?role=phone')), stopped = false, opened = false, done = false;
    function end(why) { if (done) return; done = true; clearInterval(iv); try { ws.close(); } catch (e) {} if (!stopped) on.close(why); }
    var iv = setInterval(function () { if (ws.readyState === 1) ws.send('{"t":"beat"}'); }, 20000);
    ws.onmessage = function (e) { var m = JSON.parse(e.data); if (m.none) end('nocode'); else if (m.gone) end('lost'); else if (m.ok) { opened = true; on.open(); } else on.msg(m); };
    ws.onclose = function () { end(opened ? 'lost' : 'network'); };
    return { send: function (d) { if (ws.readyState === 1) ws.send(JSON.stringify(d)); }, stop: function () { stopped = true; end(); } };
  }
  // ---- the one-phone demo: both screens sit in one page (demo.html), so messages just hop across it ----
  function hop(m) { return JSON.parse(JSON.stringify(m)); }
  function tvDemo(code, on) { var hub = root.parent.DEMO; hub.tv = on; root.setTimeout(function () { on.ready('DEMOS'); hub.ready(); }, 0); return { send: function (id, d) { var p = hub.phones[id]; if (p) root.setTimeout(function () { p.msg(hop(d)); }, 0); }, kick: function (id) { var p = hub.phones[id]; delete hub.phones[id]; on.leave(id); if (p) p.close('lost'); } }; }
  function phoneDemo(code, on) { var hub = root.parent.DEMO, id = 'you' + (++hub.n); hub.phones[id] = on; root.setTimeout(function () { if (hub.tv) { hub.tv.join(id); on.open(); } else on.close('network'); }, 60); return { send: function (d) { d = hop(d); root.setTimeout(function () { if (hub.phones[id]) hub.tv.msg(id, d); }, 0); }, stop: function () { if (hub.phones[id]) { delete hub.phones[id]; hub.tv.leave(id); } } }; }
  function demo() { try { return /demo/.test(root.location.search) && !!root.parent.DEMO; } catch (e) { return false; } }
  function relay() { return root.DAVENPORT && root.DAVENPORT.link === 'relay'; }
  root.Net = { demo: demo, newCode: newCode, clean: clean, tv: function (c, on, keep) { return (demo() ? tvDemo : relay() ? tvRelay : tvPeer)(c, on, keep); }, phone: function (c, on) { return (demo() ? phoneDemo : relay() ? phoneRelay : phonePeer)(c, on); } };
})(window);
