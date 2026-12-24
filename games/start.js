// Is this screen the TV or a phone?
(function () {
  var q = location.search, n = navigator, ua = n.userAgent || '';
  var tvName = /SMART-?TV|Tizen|Web0S|webOS|BRAVIA|AFT[A-Z]|GoogleTV|Android TV|CrKey|HbbTV|Roku/i.test(ua);
  var small = Math.min(screen.width, screen.height) < 820 && (n.maxTouchPoints || 0) > 0;
  var phone = !/tv/.test(q) && (location.hash.length > 1 || /phone/.test(q) || (!/tv/.test(q) && small && !tvName));
  if (!phone) document.body.className = 'tv';
  var go = function () { (phone ? Phone : Tv).begin(); };
  // Canvas text needs its fonts first, but never wait long for them.
  var f = document.fonts, done = false, once = function () { if (!done) { done = true; go(); } };
  if (f && f.load) { Promise.all([f.load('400 40px Shrikhand'), f.load('500 40px Lexend'), f.load('800 40px Lexend')]).then(once, once); setTimeout(once, 2500); } else once();
})();
