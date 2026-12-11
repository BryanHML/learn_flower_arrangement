/* Reads the arrangement and gives gentle notes. Rules of thumb, not marks. */
(function () {
  'use strict';
  const { byId, hexToRgb, rgbToHsl } = Flowers;
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  // Screen hue to painter's hue (red, yellow and blue evenly spaced), so "opposites" match a florist's wheel.
  const MAP = [[0, 0], [28, 60], [50, 120], [120, 180], [222, 240], [275, 300], [360, 360]];
  function convert(h, from, to) {
    for (let i = 1; i < MAP.length; i++) if (h <= MAP[i][from]) { const p = MAP[i - 1], q = MAP[i]; return p[to] + (h - p[from]) / (q[from] - p[from]) * (q[to] - p[to]); }
    return h;
  }
  const painterHue = h => convert(h, 0, 1), screenHue = h => convert(h, 1, 0);
  const isNeutral = c => { const r = hexToRgb(c); return (Math.max(...r) - Math.min(...r)) / 255 < .085; };
  const gapOf = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
  const hueName = h => T(['red and pink', 'orange', 'yellow', 'green', 'blue', 'violet'][Math.round(h / 60) % 6]);
  const area = it => { const f = byId[it.type], k = it.scale * it.scale; return (f.face ? f.r * f.r * 3 : f.len * f.half * (f.role === 'line' ? 1 : .55)) * k; };

  function colour(blooms) {
    const hues = [], weights = [];
    const tinted = blooms.filter(b => !isNeutral(b.color)); tinted.forEach(it => { hues.push(painterHue(rgbToHsl(hexToRgb(it.color))[0])); weights.push(area(it)); });
    const out = { dots: hues.map((h, i) => ({ h, w: weights[i], c: tinted[i].color })) };
    if (!hues.length) return { ...out, name: 'Neutral colours', state: 'good', text: 'Calm and classic. With no strong colour, shape and texture do the work.' };
    const s = [...hues].sort((a, b) => a - b), groups = [];
    s.forEach(h => { const g = groups[groups.length - 1]; if (g && h - g[g.length - 1] <= 26) g.push(h); else groups.push([h]); });
    if (groups.length > 1 && groups[0][0] + 360 - s[s.length - 1] <= 26) { const last = groups.pop(); groups[0] = last.map(h => h - 360).concat(groups[0]); }
    const mid = groups.map(g => ((g[0] + g[g.length - 1]) / 2 + 360) % 360);
    let biggest = 0; s.forEach((h, i) => { biggest = Math.max(biggest, i + 1 < s.length ? s[i + 1] - h : s[0] + 360 - h); });
    const span = s.length > 1 ? 360 - biggest : 0, share = mid.map(() => 0), total = weights.reduce((a, b) => a + b, 0);
    hues.forEach((h, i) => { share[mid.indexOf(mid.reduce((a, b) => gapOf(h, b) < gapOf(h, a) ? b : a))] += weights[i] / total; });
    const lead = Math.max(...share), soft = blooms.every(b => { const [, , l] = rgbToHsl(hexToRgb(b.color)); return l > .78; });
    if (span <= 36) return { ...out, name: 'One colour family', state: 'good', text: 'Shades of {0}. Books call this monochromatic. The more the shades vary, from pale to deep, the more interesting it gets.', args: [hueName(mid[0])] };
    if (span <= 100) return { ...out, name: 'Neighbouring colours', state: 'good', text: 'Books call this analogous: they sit side by side on the wheel and nearly always please. Let one of them lead.' };
    if (groups.length === 2 && gapOf(mid[0], mid[1]) >= 135) return { ...out, name: 'Opposite colours', state: 'good', text: '{0} against {1} is a lively contrast, called complementary. {2}', args: [cap(hueName(mid[0])), hueName(mid[1]), T(lead < .6 ? 'You have about the same amount of each, which is hard to make work. Use clearly more of one.' : 'One of them clearly leads, which is just right.')] };
    if (groups.length === 3 && [0, 1, 2].every(i => gapOf(mid[i], mid[(i + 1) % 3]) >= 80)) return { ...out, name: 'Three-way contrast', state: 'good', text: 'Three colours spread around the wheel, called a triad. It works best when one leads and the others are accents.' };
    if (groups.length >= 3 && span > 180 && soft) return { ...out, name: 'Many soft colours', state: 'good', text: 'Several colours together can get confusing, but muted ones blend. Yours are all pale, so it can work. Still let one lead.' };
    if (groups.length >= 3 && span > 180) return { ...out, name: 'Many colours', state: 'try', text: 'Many strong colours compete with each other. One or two leading colours is safer. Try changing a few stems so one colour leads.' };
    if (soft) return { ...out, name: 'Soft mix', state: 'good', text: 'Strong versions of these colours might clash. Pale and muted ones combine more safely, so this works. Let one of them lead.' };
    return { ...out, name: 'Uneasy mix', state: 'try', text: 'These colours are neither neighbours nor opposites. White or soft green between them helps, or move one closer to the other.' };
  }
  const cap = s => s[0].toUpperCase() + s.slice(1);

  function look(state, geom, vase, lesson) {
    const items = state.items, notes = [], blooms = items.filter(i => byId[i.type].role !== 'green');
    const add = (st, title, text, from, ...args) => notes.push({ state: st, title: T(title, ...args), text: T(text, ...args), from });
    const c = colour(blooms), res = { notes, colour: { ...c, name: T(c.name), text: T(c.text, ...(c.args || [])) }, balance: 0 };

    if (items.length < 3) return { ...res, early: true };

    /* height */
    const g = items.map(it => geom(it)), top = Math.min(...g.map(x => x.top)), mouthY = 880 - vase.h;
    const low = vase.width > vase.h * 1.5, base = vase.id === 'tray' ? 352 : low ? vase.width : vase.h;
    const ratio = (mouthY - top) / base, thing = T(vase.id === 'tray' ? 'the dish width plus height' : low ? 'the width of the vase' : 'the height of the vase'), x = Math.max(0, ratio).toFixed(1);
    if (!vase.hand) {  // no source gives a ratio for a hand-tied bunch
      if (ratio < 1.45) add('try', 'A bit short', 'The flowers rise {0} times {1}. The usual guide is at least one and a half, so pull a few stems higher.', [['osu', 41], ['neb']], x, thing);
      else if (ratio > 3) add('try', 'Very tall', 'The flowers rise {0} times {1}. Lower a few, or choose a larger vase.', [['neb']], x, thing);
      else if (ratio > 2.2) add('info', 'Tall and stately', 'The flowers rise {0} times {1}. Taller than the usual one and a half to two is fine, as long as the weight stays low.', [['osu', 41], ['neb']], x, thing);
      else add('good', 'Good height', 'The flowers rise about {0} times {1}. The usual guide is one and a half to two.', [['osu', 41], ['neb']], x, thing);
    }

    /* balance */
    let m = 0, w = 0;
    items.forEach((it, i) => { const a = area(it) * (byId[it.type].role === 'green' ? .5 : 1) * (1.5 - rgbToHsl(hexToRgb(it.color))[2] * .7); m += a * (g[i].cx - 450 - (vase.pin || 0)); w += a; });
    const lean = m / w; res.balance = lean; const toLeft = lean < 0;
    const free = lesson && (lesson.id === 'asym' || lesson.id === 'ikebana');
    if (Math.abs(lean) < 22) add('good', 'Balanced', free ? 'The weight is close to the centre even though the outline is uneven. That is just what this style wants.' : 'The weight sits evenly over the vase.', [['osu', 37], ['iowa']]);
    else if (Math.abs(lean) < (free ? 110 : 48)) add('good', toLeft ? 'Leans gently left' : 'Leans gently right', 'There is some movement, but it still looks steady.', [['osu', 37]]);
    else add('try', toLeft ? 'Heavy on the left' : 'Heavy on the right', 'Try one large or dark bloom on the {0}, or move a big one closer to the middle. Big, dark and solid flowers look heavier than small, pale, airy ones.', [['osu', 35], ['osu', 37]], T(toLeft ? 'right' : 'left'));

    /* stability: heavy and dark things low */
    const faces = blooms.filter(i => byId[i.type].face);
    if (faces.length >= 4 && !vase.hand && !lesson?.ikebana) {  // a hand-tied bunch starts with its best bloom up in the centre
      const order = [...faces].sort((a, b) => a.y - b.y), half = Math.floor(order.length / 2), up = order.slice(0, half), down = order.slice(-half);
      const avg = (l, f) => l.reduce((t, i) => t + f(i), 0) / l.length, pale = i => rgbToHsl(hexToRgb(i.color))[2], spread = order[order.length - 1].y - order[0].y;
      if (spread > 120 && avg(up, area) > avg(down, area) * 1.5) add('try', 'Big flowers up high', 'This can look top-heavy. Move the largest blooms down towards the rim and let the small ones go to the top and edges.', [['osu', 39], ['ark', 12]]);
      else if (spread > 120 && avg(up, pale) < avg(down, pale) - .12) add('try', 'Dark colours up high', 'Deeper shades look heavier. Put them lower and a little deeper in, with the palest flowers above.', [['osu', 27]]);
    }

    /* number and mix */
    const focal = items.filter(i => byId[i.type].role === 'focal').length, has = r => items.some(i => byId[i.type].role === r);
    if (!focal && items.length > 4 && !lesson?.ikebana) add('try', 'No star yet', 'Add a few large focal flowers, low and near the middle, so the eye has a place to land.', [['ark', 14]]);
    else if (focal && focal % 2 === 0 && focal < 8 && !(lesson && lesson.ikebana)) add('try', '{0} focal flowers', 'Florists often prefer odd numbers in small groups. It is a habit more than a rule, so trust your eye.', null, focal);
    else if (focal > 1 && focal % 2 && focal < 8) add('good', '{0} focal flowers', 'An odd number, the way florists usually like small groups.', null, focal);
    if (!(lesson && lesson.ikebana) && items.length > 5) {
      if (!has('green')) add('try', 'No greenery', 'Greens normally go in first. They set the shape and hide what holds the stems.', [['iowa']]);
      else if (!has('filler') && !has('line')) add('try', 'Similar shapes', 'Everything is round or leafy. A spike or a light spray would add contrast.', [['ark', 15], ['ark', 10]]);
      else if (new Set(items.map(i => byId[i.type].role)).size >= 4) add('good', 'Good mix of shapes', 'Large, small, tall and leafy parts each have a job.', [['ark', 10]]);
    }
    const hs = blooms.filter(i => byId[i.type].face).map(i => i.y);
    if (hs.length >= 4 && Math.max(...hs) - Math.min(...hs) < 60) add('try', 'Flowers in a row', 'Most blooms sit at the same height. Raise one or two and sink another deeper.', [['osu', 39], ['iowa']]);

    /* real life */
    const types = [...new Set(items.map(i => i.type))], common = MONTHS.map((_, i) => i + 1).filter(mo => types.every(t => byId[t].season.includes(mo)));
    // Warm seasons run past December, so start the list where the season starts.
    const start = common.findIndex(m => !common.includes((m + 10) % 12 + 1)), run = [...common.slice(start), ...common.slice(0, start)];
    if (common.length === 12) add('info', 'In season', 'You can find all of these all year.');
    else if (common.length) add('info', 'In season together', 'In Melbourne, you could buy all of these fresh in {0}.', null, I18n.listOf(run.map(x => T(MONTHS[x - 1]))));
    else add('info', 'Different seasons', 'These do not naturally flower at the same time. It is fine here, but hard to copy with fresh flowers.', [['ark', 12]]);
    const bad = types.filter(t => byId[t].pets[0] === 'bad');
    if (types.includes('lily')) { add('danger', 'Lilies are deadly to cats', 'Never bring real ones into a home with a cat. Pollen and vase water are dangerous too.'); notes.unshift(notes.pop()); }
    if (bad.length) add('info', 'If you have pets', 'Keep the real version away from cats and dogs: {0}.', null, I18n.listOf(bad.map(t => byId[t].name.toLowerCase())));
    return res;
  }

  window.Coach = { look, screenHue };
})();
