/* Run with: node test/text.test.js   Every screen text needs a Chinese entry, and every entry needs a use. */
const assert = require('assert'), fs = require('fs'), path = require('path');
global.window = global;
require('../js/zh.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const html = read('index.html'), code = ['app', 'coach', 'lessons'].map(f => read(`js/${f}.js`)).join('\n');
const literals = new Set([...code.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1].replace(/\\(.)/g, '$1')));
const attrs = [...html.matchAll(/<[^>]*data-ta="([^"]+)"[^>]*>/g)].flatMap(([tag, names]) => names.split(' ').map(a => tag.match(new RegExp(` ${a}="([^"]*)"`))[1]));
const needed = new Set([
  ...[...html.matchAll(/<(\w+)(?=[^>]* data-t[ >])[^>]*>([^<]+)</g)].map(m => m[2].trim()), ...attrs,
  ...[...code.matchAll(/\bT\('((?:[^'\\]|\\.)*)'/g)].map(m => m[1].replace(/\\(.)/g, '$1')),
  ...[...code.matchAll(/\badd\((?:'\w+'|[^,]+), (?:\w+ \? )?'([^']+)'/g)].map(m => m[1]),
  ...[...code.matchAll(/\bT\([^()']*\? '([^']+)' : '([^']+)'/g)].flatMap(m => [m[1], m[2]]),
  ...[...code.matchAll(/name: '([^']+)', state: '\w+', text: '([^']+)'/g)].flatMap(m => [m[1], m[2]]),
  ...[...code.matchAll(/\blevel: '([^']+)'/g)].map(m => m[1]), ...[...code.matchAll(/\['([^']+\.)', \d, \d\]/g)].map(m => m[1])
]);
const missing = [...needed].filter(s => !(s in ZH.ui)), unused = Object.keys(ZH.ui).filter(s => !needed.has(s) && !literals.has(s) && !['Back', 'Forward', 'Flip', 'Copy', 'Remove'].includes(s));
assert.deepStrictEqual({ missing, unused }, { missing: [], unused: [] });
const holes = s => (s.match(/\{\d\}/g) || []).sort().join();
Object.entries(ZH.ui).forEach(([en, zh]) => assert.strictEqual(holes(zh), holes(en), en));
console.log('text ok');
