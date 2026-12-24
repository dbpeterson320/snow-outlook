// The Big Chair. One person answers about themselves in secret. Everyone else guesses.
(function (root) {
  var A = root.Art, X = '{n}';
  var PICK = [
    ['It is a free snow day. What does {n} do first?', 'Go right back to sleep', 'Get outside', 'Make a big breakfast', 'Find a screen', 'What was your best snow day ever?'],
    ['Which superpower would {n} take?', 'Flying', 'Being invisible', 'Freezing time', 'Talking to animals', 'What is the first thing you would do with it?'],
    ['{n} finds a spider in the bathtub. Now what?', 'Yell for help', 'Rescue it', 'Squish it', 'Shower tomorrow', 'What bug bothers you the most?'],
    ['Which chore would {n} trade away forever?', 'Dishes', 'Laundry', 'Trash', 'Cleaning the bathroom', 'What would you trade for it?'],
    ['What would {n} put on a pizza?', 'Just cheese', 'All the meat', 'Pineapple', 'Anything spicy', 'What is the best pizza you ever had?'],
    ['Which animal would {n} bring home?', 'A baby goat', 'An otter', 'A parrot that talks', 'A tiny horse', 'What would you name it?'],
    ['{n} gets a whole day with no rules. Where to?', 'A water park', 'The woods', 'A giant store', 'Nowhere, stay home', 'Who would you take along?'],
    ['What is {n} most likely to lose this week?', 'A phone', 'One sock', 'Something for school or work', 'A game', 'What is the worst thing you ever lost?'],
    ['Which job would {n} be best at?', 'Zookeeper', 'Race car driver', 'Chef', 'Detective', 'What job sounded best when you were little?'],
    ['Which breakfast makes {n} happiest?', 'Pancakes', 'Eggs and bacon', 'Cereal', 'Leftovers', 'Who makes the best breakfast here?'],
    ['A bear is outside the tent. What does {n} do?', 'Stay perfectly still', 'Bang some pots', 'Hide behind someone', 'Take a picture', 'What is the closest you have been to a wild animal?'],
    ['Which would {n} rather do on a frozen lake?', 'Fish', 'Skate', 'Ride a sled', 'Watch from the truck', 'What is your favorite winter memory?'],
    ['What would {n} do with a hundred dollars today?', 'Save it', 'Food', 'Something fun', 'A present for somebody', 'What did you buy with your first money?'],
    ['Which sound annoys {n} the most?', 'Loud chewing', 'The alarm clock', 'Whining', 'A squeaky door', 'Who here makes the funniest noise?'],
    ['What is {n} most likely to say in the car?', 'Are we there yet?', 'Turn this song up', 'I need a bathroom', 'Who wants a snack?', 'What was the funniest car ride we ever had?'],
    ['Which trip would {n} pick?', 'A beach', 'Mountains', 'A huge city', 'A cabin on a lake', 'What is the first thing you would do there?'],
    ['Which movie night snack is a must for {n}?', 'Popcorn', 'Candy', 'Ice cream', 'Chips', 'Which movie could you watch ten more times?'],
    ['What would {n} do on a stage?', 'Sing', 'Tell jokes', 'Dance', 'Run away', 'When were you the most nervous?'],
    ['Which time of day is best for {n}?', 'Early morning', 'Middle of the day', 'After supper', 'Way too late', 'What makes that the best time?'],
    ['Something in the kitchen is broken. What does {n} do?', 'Fix it right now', 'Blame somebody', 'Look up a video', 'Say nothing', 'What did you break and never tell us about?'],
    ['Which thing would {n} rather build?', 'A tree house', 'A race car', 'A snow fort', 'A robot', 'What would it have inside?'],
    ['What makes {n} laugh the hardest?', 'Somebody falling down', 'Bad jokes', 'Animals', 'Burps', 'When did you last laugh until you cried?'],
    ['How does {n} get into a cold lake?', 'Jump right in', 'One toe at a time', 'Get pushed', 'Stay on the dock', 'What is the coldest you have ever been?'],
    ['Which part of supper does {n} go for first?', 'The meat', 'The bread', 'Whatever is closest', 'Dessert', 'Which supper should we have more often?'],
    ['Which old-time job would {n} pick?', 'Blacksmith', 'Sailor', 'Lumberjack', 'Baker', 'What would be the hardest part?'],
    ['What would {n} want most on a desert island?', 'A good knife', 'A very chatty parrot', 'A pillow', 'A never-ending taco', 'Who here would last the longest?'],
    ['Which weather is {n}?', 'Sunny', 'Windy', 'Thunderstorm', 'Big fluffy snow', 'What weather is each of us?'],
    ['What is {n} doing in the middle of the night?', 'Sleeping like a rock', 'Raiding the fridge', 'Hogging the blankets', 'Worrying about tomorrow', 'What is the strangest dream you remember?'],
    ['Which team job does {n} take?', 'The boss', 'The one with ideas', 'The one who does the work', 'The one who brings snacks', 'Who here makes the best teammate?'],
    ['Which present would {n} open first?', 'The biggest', 'The smallest', 'The heaviest', 'The one that rattles', 'What is the best present you ever gave?'],
    ['A dragon moves in next door. What does {n} do?', 'Bring cookies', 'Ask for a ride', 'Move away', 'Challenge it', 'What would the dragon be called?'],
    ['Which spot on the couch belongs to {n}?', 'The corner', 'The middle', 'The floor in front', 'All of it', 'Who hogs the blanket?'],
    ['What would {n} do as mayor for a day?', 'Free ice cream', 'No more Mondays', 'Fix the roads', 'A giant parade', 'What rule would you make first?'],
    ['Which compliment would {n} like best?', 'You are so funny', 'You are so smart', 'You are so kind', 'You are so tough', 'Everyone say one nice thing about the big chair.'],
    ['What does {n} do with the last cookie?', 'Eat it fast', 'Split it', 'Give it away', 'Hide it for later', 'What food would you never share?'],
    ['Which one scares {n} the most?', 'Heights', 'The dark', 'Snakes', 'Talking to a crowd', 'What used to scare you and does not anymore?']
  ];
  var COUNT = [
    ['How many pancakes could {n} eat in one sitting?', 0, 20, 'pancakes', 'What food could you eat every day?'],
    ['How many minutes could {n} go without talking?', 0, 60, 'minutes', 'Should we test it right now?'],
    ['How many seconds could {n} stand barefoot in the snow?', 0, 120, 'seconds', 'What is the silliest dare you ever took?'],
    ['How many people does {n} think are the perfect number for a party?', 1, 50, 'people', 'What was the best party you ever went to?'],
    ['How many hours would {n} sleep if nobody woke them?', 4, 16, 'hours', 'What is the latest you ever slept?'],
    ['How brave does {n} feel, from 1 to 10?', 1, 10, 'out of 10', 'When were you braver than you thought?'],
    ['How good a dancer is {n}, from 1 to 10?', 1, 10, 'out of 10', 'Show us one move.'],
    ['How many hot dogs could {n} eat at a ball game?', 0, 12, 'hot dogs', 'What is the most you ever ate?'],
    ['How many days could {n} live in a tent?', 0, 30, 'days', 'What would you miss first?'],
    ['How many snowballs could {n} throw in one minute?', 1, 60, 'snowballs', 'Who here would you hit first?'],
    ['How messy is the place {n} sleeps, from 1 to 10?', 1, 10, 'out of 10', 'What is hiding under the bed?'],
    ['How many times did {n} laugh today?', 0, 40, 'times', 'What was the funniest part of today?']
  ];
  root.Questions = { PICK: PICK, COUNT: COUNT };
  root.Games = root.Games || [];
  root.Games.push({
    id: 'chair', name: 'The Big Chair', min: 2, tint: '#8c2f39',
    line: 'How well do you know each other? Somebody is about to find out.',
    how: ['One person sits in the big chair and answers in secret.', 'Everyone else guesses what they said.', 'Then the TV gives them something to tell you about.'],
    icon: function (g, x, y, s) { A.box(g, x - s * 0.4, y - s * 0.86, s * 0.8, s * 0.8, s * 0.2, '#ffcf2e'); A.animal(g, 'owl', x, y - s * 0.2, s * 0.66, { pose: 'sit' }); A.box(g, x - s * 0.48, y - s * 0.45, s * 0.22, s * 0.45, s * 0.1, '#e5a800'); A.box(g, x + s * 0.26, y - s * 0.45, s * 0.22, s * 0.45, s * 0.1, '#e5a800'); A.box(g, x - s * 0.3, y - s * 0.24, s * 0.6, s * 0.24, s * 0.06, '#f5bb14'); },
    make: function (tv, ps) {
      var turns = ps.length <= 4 ? 2 : 1, total = turns * ps.length, round = 0, step = 'ask', now = 0, t0 = 0, ans = {}, pts = {}, seq = tv.shuffle(ps), q, sit;
      var picks = tv.unseen('chair-pick', PICK), counts = tv.unseen('chair-count', COUNT); ps.forEach(function (p) { pts[p.pid] = 0; });
      function deal() { sit = seq[round % seq.length]; var c = round % 3 === 2; var raw = c ? counts() : picks(); q = c ? { count: true, text: raw[0], min: raw[1], max: raw[2], unit: raw[3], more: raw[4] } : { text: raw[0], opts: raw.slice(1, 5), more: raw[5] }; q.text = q.text.split(X).join(sit.name); ans = {}; step = 'ask'; t0 = now; }
      deal();
      function waiting() { return ps.filter(function (p) { return p.online && ans[p.pid] === undefined; }); }
      function reveal() {
        step = 'show'; t0 = now; tv.sound('drum'); var truth = ans[sit.pid], right = [];
        if (truth === undefined) { q.void = true; return; }
        var g = ps.filter(function (p) { return p !== sit && ans[p.pid] !== undefined; });
        if (q.count) { var near = Math.min.apply(null, g.map(function (p) { return Math.abs(ans[p.pid] - truth); })); right = g.filter(function (p) { return Math.abs(ans[p.pid] - truth) === near; }); }
        else right = g.filter(function (p) { return ans[p.pid] === truth; });
        right.forEach(function (p) { pts[p.pid] += 100; }); if (right.length) pts[sit.pid] += 50; q.right = right;
      }
      function next() { if (step === 'ask') return reveal(); round++; if (round >= total) return tv.done(ps.map(function (p) { return { p: p, score: pts[p.pid], label: pts[p.pid] + ' points' }; })); deal(); }
      return {
        pts: pts, q: function () { return q; }, sit: function () { return sit; }, waiting: waiting, step: function () { return step; },
        update: function (dt) { now += dt; if (step === 'ask' && now - t0 > 0.5 && (!waiting().length)) reveal(); },
        input: function (p, m) {
          if (step === 'ask' && ps.indexOf(p) >= 0) { if (m.t === 'pick' && !q.count && q.opts[m.i] !== undefined && m.id === 'q' + round) { ans[p.pid] = +m.i; tv.sound('pop'); } if (m.t === 'num' && q.count && m.id === 'q' + round) { ans[p.pid] = Math.max(q.min, Math.min(q.max, Math.round(+m.v) || 0)); tv.sound('pop'); } }
          if (m.t === 'next' && p.lead) next();
        },
        view: function (p) {
          var me = p === sit, lead = p.lead ? { next: step === 'show' ? (round + 1 >= total ? 'See the scores' : 'Next question') : 'Go on without them' } : {};
          if (step === 'ask') { if (ans[p.pid] !== undefined) return Object.assign({ k: 'wait', id: 'a' + round, title: 'Locked in', sub: 'Waiting for ' + waiting().map(function (x) { return x.name; }).join(', ') + '.' }, lead);
            var tag = me ? 'You are in the big chair. Tell the truth.' : 'What will ' + sit.name + ' say?';
            return q.count ? { k: 'num', id: 'q' + round, tag: tag, title: q.text, min: q.min, max: q.max, unit: q.unit } : { k: 'pick', id: 'q' + round, tag: tag, title: q.text, opts: q.opts }; }
          return Object.assign({ k: 'wait', id: 'b' + round, title: me ? 'Your turn to talk' : 'Ask ' + sit.name, sub: q.more }, lead);
        },
        draw: function (g, t) {
          var a = now - t0, show = step === 'show', open = show && a > 1.3, i; g.fillStyle = '#8c2f39'; g.fillRect(0, 0, 1920, 1080); A.oval(g, 330, 960, 420, 90, '#74232d'); for (i = 0; i < 1920; i += 120) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(i, 0, 60, 1080); }
          // the chair
          A.box(g, 110, 330, 440, 560, 110, '#ffcf2e'); A.box(g, 150, 370, 360, 400, 80, '#f0b90f'); A.animal(g, sit.kind, 330, 800, 430, { pose: 'sit', mouth: show && !open ? 'o' : '', blink: Math.sin(t * 0.9) > 0.985, look: 0.5 }); A.box(g, 60, 610, 125, 330, 50, '#e5a800'); A.box(g, 475, 610, 125, 330, 50, '#e5a800'); A.box(g, 165, 775, 330, 165, 34, '#f5bb14'); A.text(g, sit.name, 330, 880, 60, { a: 'center', c: A.INK, max: 300 });
          A.text(g, 'Question ' + (round + 1) + ' of ' + total, 700, 110, 34, { f: 'M', c: '#ffd9a0' }); var yy = A.wrap(g, q.text, 700, 190, 62, 1120, { lines: 3 }) + 6;
          function guess(p, x, y, s) { A.head(g, p.kind, x, y, s, { mouth: open && q.right && q.right.indexOf(p) < 0 && p !== sit ? 'sad' : '' }); }
          if (q.count) {
            var bx = 740, bw = 1040, by = 640; A.box(g, bx - 20, by - 12, bw + 40, 24, 12, '#5a1a22'); A.text(g, q.min, bx, by + 70, 40, { a: 'center' }); A.text(g, q.max, bx + bw, by + 70, 40, { a: 'center' });
            if (open && !q.void) { var tx = bx + bw * (ans[sit.pid] - q.min) / (q.max - q.min), seen = {}; ps.forEach(function (p) { if (p === sit || ans[p.pid] === undefined) return; var gx = bx + bw * (ans[p.pid] - q.min) / (q.max - q.min), b = Math.round(gx / 90), st = seen[b] = (seen[b] || 0) + 1; A.line(g, gx, by, gx, by - 40, 6, A.KINDS[p.kind].hat); guess(p, gx, by - 20 - st * 82, 92); }); A.poly(g, [tx, by + 14, tx - 30, by + 60, tx + 30, by + 60], '#ffcf2e'); A.box(g, Math.max(700, Math.min(1500, tx - 170)), by + 60, 340, 96, 20, '#ffcf2e'); A.text(g, ans[sit.pid] + ' ' + q.unit, Math.max(870, Math.min(1670, tx)), by + 126, 50, { a: 'center', c: A.INK, max: 310 }); }
          } else q.opts.forEach(function (o, i) { var y = Math.max(yy, 330) + i * 118, yes = open && ans[sit.pid] === i; A.box(g, 700, y, 1120, 102, 20, yes ? '#ffcf2e' : open ? '#74232d' : '#a63f4a'); A.text(g, o, 740, y + 67, 46, { c: yes ? A.INK : open ? '#d9a9ae' : A.CREAM, max: 660 }); if (show) { var here = ps.filter(function (p) { return p !== sit && ans[p.pid] === i; }); here.forEach(function (p, j) { guess(p, 1770 - j * 78, y + 56, 82); }); } });
          if (!show) { var w = waiting(); ps.forEach(function (p, i) { var x = 760 + i * 130, ok = ans[p.pid] !== undefined; g.globalAlpha = ok || !p.online ? 0.4 : 1; A.head(g, p.kind, x, 930, 96, { blink: ok }); g.globalAlpha = 1; A.text(g, ok ? 'in' : p.online ? '...' : 'gone', x, 1015, 30, { a: 'center', c: ok ? '#ffcf2e' : '#ffd9a0' }); }); }
          if (open) { if (q.void) A.text(g, sit.name + ' never answered. On to the next.', 700, 900, 44, { f: 'M', max: 1120 }); else { A.text(g, q.right.length ? q.right.map(function (p) { return p.name; }).join(' and ') + (q.count ? ' got closest. +100' : ' got it. +100') : 'Nobody saw that coming.', 700, 905, 48, { c: '#ffcf2e', max: 1120 }); A.wrap(g, sit.name + ': ' + q.more, 700, 975, 42, 1120, { f: 'M', lines: 2 }); } }
        }
      };
    }
  });
})(window);
