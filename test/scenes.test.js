/* Run with: node test/scenes.test.js */
const assert = require('assert');
global.window = global;
require('../js/scenes.js'); require('../js/zh.js');

const lum = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const num = (tag, name) => +(tag.match(new RegExp(` ${name}="([^"]+)"`)) || [0, 0])[1];

/* Highest point of a shape. Control points count too, which can only make the check stricter. */
function top(tag) {
  if (tag.startsWith('<rect')) return num(tag, 'y');
  if (tag.startsWith('<circle')) return num(tag, 'cy') - num(tag, 'r') - num(tag, 'stroke-width') / 2;
  const d = tag.match(/ d="([^"]+)"/)[1];
  return Math.min(...[...d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)].flatMap(([, c, s]) => {
    const v = (s.match(/-?[\d.]+/g) || []).map(Number);
    return c === 'H' ? [] : c === 'V' ? v : v.filter((_, i) => i % 2);
  }));
}

const ids = Scenes.list.map(s => s.id);
assert.strictEqual(new Set(ids).size, 20, 'twenty scenes, each with its own id');
assert.deepStrictEqual(Object.keys(ZH.scenes).sort(), [...ids].sort(), 'every scene has a Chinese name');
assert.strictEqual(Scenes.get('gone').id, 'matcha');

for (const s of Scenes.list) {
  const { wall, ink, over } = s.theme, art = Scenes.art(s, 'a');
  assert(contrast(ink, wall) >= 4.5, `${s.id}: ink on wall is ${contrast(ink, wall).toFixed(2)}`);
  const colours = new Set((art.match(/<(rect|circle|path)[^>]*>/g)).filter(t => top(t) < 100).flatMap(t => [...t.matchAll(/(?:fill|stroke)="(#[0-9a-f]{6})"/g)].map(m => m[1])));
  assert(colours.size, `${s.id}: no colours found behind the top bar`);
  colours.forEach(c => assert(contrast(over, c) >= 4.5, `${s.id}: ${over} on ${c} is ${contrast(over, c).toFixed(2)}`));
  const made = u => [...(Scenes.art(s, u) + Scenes.ledge(s, u, 0, 0, 9, 9)).matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  assert(!made('a').some(id => made('b').includes(id)), `${s.id}: ids clash when drawn twice`);
  assert(!/\{uid\}|NaN|undefined/.test(art), `${s.id}: broken markup`);
}
console.log('scenes ok');
