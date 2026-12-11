/* Run with: node test/app.test.js   Opens the real page in headless Chrome and repeats steps that once broke it.
   Set CHROME to the browser's path if it is not in the usual place on a Mac. */
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), { spawnSync } = require('child_process');
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
if (!fs.existsSync(chrome)) { console.log('app skipped: Chrome not found'); process.exit(0); }

function steps() {
  const out = [], $ = s => document.querySelector(s), click = s => $(s).click(), stored = () => JSON.parse(localStorage.getItem('posy.current')), onStage = () => document.querySelectorAll('#heads > g').length;
  const key = (el, k, more) => el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more }));
  const pointer = (el, type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true }));
  const check = (name, ok) => { if (!ok) out.push(name); };
  window.onerror = m => { out.push('error: ' + m); };

  click('[data-tab=learn]'); click('[data-style=round]'); check('the example is shown', onStage() === 17 && stored().items.length === 2);
  pointer($('[data-type=dahlia]'), 'pointerdown', 300, 800); pointer(window, 'pointermove', 340, 810); pointer(window, 'pointerup', 340, 810);
  check('dragging a flower puts the example away', onStage() === 2);

  click('[data-style=round]'); click('[data-start]'); click('[data-shelf=all]'); click('[data-shelf=step]'); click('#undo'); check('undo leaves the lesson', onStage() === 2 && $('[data-type]'));
  click('[data-style=round]'); click('[data-start]'); while ($('[data-show], [data-next]')) { $('[data-show]')?.click(); click('[data-next]'); }
  check('the lesson is finished', stored().items.length === 17 && localStorage.getItem('posy.done') === '["round"]');

  key($('#stage'), 'Tab'); $('#stage').focus(); key($('#stage'), 'Enter'); const size = $('#size'); size.focus(); size.value = 1.5; size.dispatchEvent(new Event('input', { bubbles: true })); size.dispatchEvent(new Event('change', { bubbles: true }));
  check('size is changed', stored().items.some(i => i.scale === 1.5)); key(document.activeElement, 'z', { ctrlKey: true }); check('undo works from the slider', !stored().items.some(i => i.scale === 1.5));

  click('#delete-tool'); click('#clear'); check('clearing ends delete mode', !$('[data-done]') && onStage() === 0);
  click('#undo'); check('undo brings the flowers back', onStage() === 17);
  localStorage.setItem('posy.saved', JSON.stringify([{ id: 1, name: '<i>x</i>', thumb: '', state: { vase: 'bowl', vaseColor: null, wall: 'night', items: [], lesson: null, step: 0 } }, { id: 2, name: 'bad', thumb: '', state: { vase: 'bowl', items: [{ id: 1, type: 'rose' }] } }]));
  click('#open-saved'); check('names are shown as text', !$('#saved-list i')); click('[data-open="2"]'); check('a damaged save changes nothing', onStage() === 17);
  click('#open-saved'); click('[data-open="1"]'); check('an old save keeps its wall', stored().scene === 'night');
  const heights = () => stored().items.map(i => i.y), gaps = a => a.map(y => y - a[0]).join();
  click('[data-style=ikebana]'); click('[data-keep]'); const before = gaps(heights()); click('nav [data-view=vase]'); click('[data-vase=cylinder]');
  check('a taller vase keeps the shape', stored().vase === 'cylinder' && gaps(heights()) === before && Math.min(...heights()) >= 105);
  key(document.body, 'Escape'); check('Escape closes the vase panel', !$('[data-vase]') && document.activeElement === $('nav [data-view=vase]'));
  click('#delete-tool'); click('[data-style=round]'); check('an example ends delete mode', !$('[data-done]')); click('[data-unpeek]');
  click('.lang'); ['learn', 'coach', 'flower'].forEach(t => click(`[data-tab=${t}]`)); ['vase', 'scene'].forEach(v => click(`nav [data-view=${v}]`)); check('Chinese is complete: ' + [...I18n.missing], !I18n.missing.size);
  document.title = 'RESULT' + JSON.stringify(out);
}

const root = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flowers-'));
try {
  for (const f of ['styles.css', 'js', 'fonts']) fs.cpSync(path.join(root, f), path.join(tmp, f), { recursive: true });
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), start = `<script>localStorage.clear(); localStorage.setItem('posy.welcomed', '2');</script>`;
  fs.writeFileSync(path.join(tmp, 'index.html'), html.replace('<script src="js/flowers.js">', start + '$&').replace('</body>', () => `<script>(${steps})()</script></body>`));
  const run = spawnSync(chrome, ['--headless=new', `--user-data-dir=${path.join(tmp, 'profile')}`, '--window-size=1440,900', '--virtual-time-budget=4000', '--dump-dom', `file://${tmp}/index.html`], { encoding: 'utf8', timeout: 60000 });
  const found = run.stdout.match(/<title[^>]*>RESULT(.*?)<\/title>/); assert(found, 'the page stopped before the end');
  assert.deepStrictEqual(JSON.parse(found[1]), []);
  console.log('app ok');
} finally { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); }
