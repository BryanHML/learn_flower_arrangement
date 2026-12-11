/* Run with: node test/lessons.test.js   Finishes every lesson and checks that the coach is happy with the result. */
const assert = require('assert'), fs = require('fs'), path = require('path');
global.window = global;
global.T = (s, ...a) => s.replace(/\{(\d)\}/g, (_, i) => a[i]);
global.I18n = { listOf: a => a.join(', ') };
['flowers', 'vases', 'lessons', 'coach'].forEach(f => require(`../js/${f}.js`));
const { byId, list } = Flowers;

// app.js needs a page, so take just its geometry, which the coach is given.
const app = fs.readFileSync(path.join(__dirname, '../js/app.js'), 'utf8'), from = app.indexOf('  function geom(it'), to = app.indexOf('  const stemColor', from);
assert(from > 0 && to > from, 'geometry not found in app.js');
const geomFor = v => new Function('byId', 'vase', 'CX', 'BASE', 'clamp', 'n', app.slice(from, to) + 'return geom;')(byId, () => v, 450, 880, (x, a, b) => Math.max(a, Math.min(b, x)), x => +x.toFixed(1));
const look = (vase, items, lesson) => Coach.look({ items }, geomFor(vase), vase, lesson);
const stem = (type, color, x, y, scale = 1) => ({ type, color, x, y, scale, rot: 0, flip: false });

for (const l of Lessons) for (const tone of ['bright', 'soft']) {
  const items = l.steps.flatMap(s => {
    assert(s.need <= s.targets.length, `${l.id}: "${s.title}" cannot be finished`);
    return s.targets.map(([x, y], j) => {
      const [type, c, scale, b] = s.ex[j % s.ex.length], f = byId[type], color = tone === 'bright' ? f.bright[b] : f.soft[c];
      assert(color, `${l.id}: ${type} has no such ${tone} colour`); assert(s.roles.includes(f.role), `${l.id}: ${type} does not fit "${s.title}"`); assert(x > 15 && x < 885 && y > 15 && y < 900, `${l.id}: target off the stage`);
      return stem(type, color, x, y, scale);
    });
  });
  const r = look(Vases.byId[l.vase], items, l), bad = r.notes.filter(n => n.state === 'try' || n.title === 'Different seasons').map(n => n.title);
  assert.deepStrictEqual(bad, [], `${l.id}, ${tone}`);
  assert.strictEqual(r.colour.state, 'good', `${l.id}, ${tone}: ${r.colour.name}`);
}

const jug = Vases.byId.jug, trio = (type, ...cs) => cs.map((c, i) => stem(type, c, 400 + i * 50, 400 + i * 40));
assert.match(look(jug, trio('tulip', '#f3c23f', '#f3c23f', '#f3c23f')).colour.text, /yellow/, 'yellow is called yellow');
assert.strictEqual(look(jug, [...trio('sunflower', '#f4b51e', '#f4b51e'), stem('anemone', '#8d4a9b', 500, 480)]).colour.name, 'Opposite colours');
assert(look(jug, [...trio('lily', '#fbcfda', '#fbcfda'), stem('tulip', '#f8bcc9', 500, 480)]).notes.some(n => n.title === 'If you have pets'), 'a lily must not hide the other pet warnings');
assert.strictEqual(look(jug, []).early, true);
for (let m = 1; m <= 12; m++) assert(list.some(f => f.season.length < 12 && f.season.includes(m)), `month ${m} has no seasonal flower`);
for (const v of Vases.list) for (const f of list) look(v, [300, 450, 600].map(x => stem(f.id, f.colors[0], x, 300)));
console.log('lessons ok');
