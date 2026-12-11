(function () {
  'use strict';
  const { list, byId, use, ROLES, light, deep } = Flowers;
  const $ = id => document.getElementById(id), CX = 450, BASE = 880;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), n = v => +v.toFixed(1);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = $('stage');

  /* ---------- state ---------- */
  const TIPS = ['Click a flower in the picture to change its colour, size or angle.', 'Use Back and Forward to choose which flower sits in front.', 'The rainbow circle lets you pick any colour at all.', 'Press Ctrl+D to copy the flower you have selected.', 'Hold Shift with the arrow keys to move a flower in bigger steps.', 'Save keeps an arrangement in this browser. Save as picture gives you a file to share.'];
  const tip = s => `<p class="tip">${T(s)}</p>`;
  let tips = true, tipNo = 0, movedHint = false;
  let state, selected = null, nextId = 1, history = [], at = -1, showGuides = true, cardType = 'rose', deleting = false;
  const blank = (vase = 'bowl') => ({ vase, vaseColor: (Vases.byId[vase].colors || [null])[0], wall: 'sky', items: [], lesson: null, step: 0 });
  const vase = () => Vases.byId[state.vase];
  const lesson = () => Lessons.find(l => l.id === state.lesson) || null;
  const item = id => state.items.find(i => i.id === id);
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('posy.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('posy.' + k, JSON.stringify(v)); return true; } catch { return false; } }
  };
  function setState(s) { state = JSON.parse(JSON.stringify(s)); nextId = Math.max(0, ...state.items.map(i => i.id)) + 1; if (!item(selected)) selected = null; }
  function commit() {
    const snap = JSON.stringify(state);
    if (history[at] !== snap) { history = history.slice(Math.max(0, at - 80), at + 1); history.push(snap); at = history.length - 1; }
    store.set('current', state); renderAll();
  }
  function travel(d) { if (history[at + d] === undefined) return; at += d; setState(JSON.parse(history[at])); store.set('current', state); renderAll(); }

  /* ---------- geometry ----------
     (x, y) is the centre of a face-on bloom, or the tip of a tall stem. */
  function geom(it, v = vase()) {
    const f = byId[it.type], mouthY = BASE - v.h, hold = CX + (v.pin || 0), dx = it.x - hold, up = mouthY - it.y;
    const off = clamp(dx / 260, -1, 1) * v.mouth * .78, mx = hold + off, dist = Math.hypot(dx, up);
    const straight = Math.atan2(dx, up) * 180 / Math.PI;
    let dir = clamp(straight * 1.12, -165, 165), s = it.scale, ex = it.x, ey = it.y;
    if (!f.face) {
      dir += it.rot; s = Math.min(s, Math.max(.4, dist * .88 / f.len));  // pushed in = cut shorter
      const a = dir * Math.PI / 180; ex = it.x - Math.sin(a) * f.len * s; ey = it.y + Math.cos(a) * f.len * s;
    }
    const a = dir * Math.PI / 180, d = Math.hypot(ex - mx, ey - mouthY), k = d * .38;
    const c1 = [mx + (ex - mx) * .1, mouthY - Math.max(k, up < 40 ? 34 : 0)], c2 = [ex - Math.sin(a) * k, ey + Math.cos(a) * k];
    const r = f.face ? f.r * s : 0, mid = f.face ? 0 : f.len * s / 2;
    return {
      dir, s, off, mx, mouthY, stem: `M${n(mx)} ${mouthY}C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(ex)} ${n(ey)}`, p: [[mx, mouthY], c1, c2, [ex, ey]],
      head: f.face ? `translate(${n(it.x)} ${n(it.y)}) rotate(${n(dir)}) scale(1 ${n(f.id === 'tulip' ? 1 : 1 - .2 * Math.min(1, Math.abs(dir) / 90)) || 1}) rotate(${n(it.rot)}) scale(${n2(s * (it.flip ? -1 : 1))} ${n2(s)})`
        : `translate(${n(ex)} ${n(ey)}) rotate(${n(dir)}) scale(${n2(s * (it.flip ? -1 : 1))} ${n2(s)})`,
      top: it.y - r, cx: it.x - Math.sin(a) * mid
    };
  }
  const n2 = v => +v.toFixed(3);
  const stemColor = it => ({ cherry: '#59443a', eucalyptus: '#90806a', olive: '#85775d', wax: '#8a9a6a' }[it.type] || '#86a876');

  function stemLeaves(it, g) {
    if (!byId[it.type].leaves) return '';
    const B = t => [0, 1].map(i => (1 - t) ** 3 * g.p[0][i] + 3 * (1 - t) ** 2 * t * g.p[1][i] + 3 * (1 - t) * t * t * g.p[2][i] + t ** 3 * g.p[3][i]);
    const L = Math.hypot(g.p[3][0] - g.p[0][0], g.p[3][1] - g.p[0][1]); if (L < 90) return '';
    return [[.52, 58], [.64, -54]].map(([t, a]) => { const [x, y] = B(t); return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(g.dir + a)}) scale(${n2(Math.min(1.1, it.scale))})"><path d="M0 0C-17 -12 -15 -38 0 -54C15 -38 17 -12 0 0Z" fill="#92b683" stroke="#64875a" stroke-width=".8"/><path d="M0 -2V-46" stroke="#c9dfbb" stroke-width="1"/></g>`; }).join('');
  }

  /* ---------- drawing the stage ---------- */
  function renderStage() {
    const v = vase(), w = Vases.walls.find(x => x.id === state.wall) || Vases.walls[0], place = s => `<g transform="translate(${CX} ${BASE})">${s}</g>`;
    $('room').innerHTML = `<rect width="900" height="960" fill="${w.wall}"/><rect width="900" height="960" fill="url(#glow)" opacity=".55"/><rect y="800" width="900" height="160" fill="${w.table}"/><rect y="800" width="900" height="3" fill="${light(w.table, .25)}" opacity=".7"/>`;
    $('vase-back').innerHTML = place(Vases.back(v, state.vaseColor)); $('vase-front').innerHTML = place(Vases.front(v, state.vaseColor, 'vase-clip'));
    let back = '', front = '', heads = '';
    state.items.forEach(it => {
      const g = geom(it, v), c = stemColor(it), wd = byId[it.type].face ? 4.4 : 3.2;
      const inner = v.id === 'tray' ? '' : `<path d="M${n(g.mx)} ${g.mouthY}L${n(CX - g.off * v.foot)} ${BASE - (v.hand ? 2 + Math.abs(g.off) % 9 : 10)}" stroke="${deep(c, .12)}" stroke-width="${wd}" stroke-linecap="${v.hand ? 'butt' : 'round'}" fill="none"/>`;
      const s = `<path d="${g.stem}" stroke="${c}" stroke-width="${wd}" stroke-linecap="round" fill="none"/>${stemLeaves(it, g)}`;
      back += inner; if (it.y > g.mouthY - 8) front += s; else back += s;
      heads += `<g data-id="${it.id}" class="stem-head${it.id === selected ? ' is-selected' : ''}" transform="${g.head}"><use href="#${use(it.type, it.color)}"/></g>`;
    });
    $('stems').innerHTML = back; $('front-stems').innerHTML = front; $('heads').innerHTML = heads;
    renderGuides(); $('empty').hidden = state.items.length > 0 || !!state.lesson;
  }

  /* Which targets already hold a suitable stem? Each stem counts once. */
  function matched(l, i) {
    const st = l.steps[i], used = new Set();
    return st.targets.map(([x, y]) => {
      let best = null, bd = 58;
      state.items.forEach(it => { const d = Math.hypot(it.x - x, it.y - y); if (d < bd && !used.has(it.id) && st.roles.includes(byId[it.type].role)) { bd = d; best = it.id; } });
      if (best !== null) used.add(best); return best !== null;
    });
  }
  const stepDone = (l, i) => matched(l, i).filter(Boolean).length >= l.steps[i].need;
  function renderGuides() {
    const l = lesson(); if (!l || !showGuides) { $('guides').innerHTML = ''; return; }
    const done = state.step < l.steps.length ? matched(l, state.step) : [];
    $('guides').innerHTML = `<path d="${l.outline}" class="guide-line"/>` + (l.steps[state.step]?.targets || []).map(([x, y], i) => done[i] ? '' : `<g class="target" transform="translate(${x} ${y})"><circle r="27"/><path d="M-8 0H8M0 -8V8"/></g>`).join('');
  }

  /* ---------- adding stems ---------- */
  function insert(it) {
    const rank = r => ({ green: 0, line: 0, filler: 1 }[r] ?? 2), k = rank(byId[it.type].role);
    let i = state.items.length; while (i > 0 && rank(byId[state.items[i - 1].type].role) > k) i--;
    state.items.splice(i, 0, it);
  }
  function make(type, x, y, color, scale = 1) { return { id: nextId++, type, color: color || colorFor(type), x, y, rot: 0, scale, flip: false }; }
  let lastColor = {}, tone = store.get('tone', 'soft');
  const colorFor = type => lastColor[type] || byId[type][tone][0] || byId[type].colors[0];
  function freeSpot(role) {
    const l = lesson();
    if (l && state.step < l.steps.length && l.steps[state.step].roles.includes(role)) { const i = matched(l, state.step).indexOf(false); if (i >= 0) return l.steps[state.step].targets[i]; }
    const R = { focal: [70, 210, 60], support: [110, 260, 68], filler: [190, 290, 62], line: [330, 430, 30], green: [215, 290, 78] }[role], my = BASE - vase().h;
    let best = [CX, my - R[0]], bs = -1;
    for (let d = R[0]; d <= R[1]; d += 35) for (let a = -R[2]; a <= R[2]; a += R[2] / 4) {
      const x = CX + Math.sin(a * Math.PI / 180) * d, y = my - Math.cos(a * Math.PI / 180) * d;
      const gap = Math.min(150, ...state.items.filter(i => (byId[i.type].role === 'green') === (role === 'green')).map(i => Math.hypot(i.x - x, i.y - y))) - Math.abs(a) * .15 - d * .05;
      if (gap > bs && y > 30) { bs = gap; best = [Math.round(x), Math.round(y)]; }
    }
    return best;
  }
  function addStem(type) { const [x, y] = freeSpot(byId[type].role), it = make(type, x, y); insert(it); selected = it.id; cardType = type; commit(); }
  function fillStep(l, i) {
    const st = l.steps[i], done = matched(l, i);
    st.targets.forEach(([x, y], j) => { if (!done[j]) { const [t, c, s] = st.ex[j % st.ex.length]; insert(make(t, x, y, byId[t].colors[c], s)); } });
  }
  /* Recolour everything with a pastel mix. A flower only takes shades from its own pastel range. */
  function applyMix(m) {
    const rgb = Flowers.hexToRgb, far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])), turn = {};
    state.items.forEach(it => {
      const f = byId[it.type]; if (f.role === 'green') { it.color = f.soft[0]; return; }
      const rank = f.soft.map(c => [Math.min(...m.colors.map(q => far(c, q))), c]).sort((a, b) => a[0] - b[0]), near = rank.filter(r => r[0] < rank[0][0] + 22).slice(0, 3);
      const i = turn[it.type] = (turn[it.type] ?? -1) + 1; it.color = near[i % near.length][1];
    });
    const cs = vase().colors; if (cs) state.vaseColor = cs.reduce((a, b) => far(b, m.vase) < far(a, m.vase) ? b : a);
    state.wall = m.wall; lastColor = {};
  }
  function startLesson(l, finished) {
    const had = state.items.length, wall = state.wall; state = blank(l.vase); state.wall = wall; state.lesson = l.id; selected = null;
    if (finished) { l.steps.forEach((_, i) => fillStep(l, i)); state.step = l.steps.length; }
    commit(); if (had) toast(T('Your last arrangement is one Undo away.'));
  }

  /* ---------- side panels ---------- */
  function thumb(type, color) {
    const f = byId[type], r = f.r + 8, b = f.face ? `${-r} ${-r} ${2 * r} ${2 * r}` : `${-f.len / 2 - 6} ${-f.len - 6} ${f.len + 12} ${f.len + 12}`;
    return `<svg viewBox="${b}" aria-hidden="true"><use href="#${use(type, color)}"/></svg>`;
  }
  function renderPalette() {
    const l = lesson(), want = l && l.steps[state.step] ? l.steps[state.step].roles : [];
    document.querySelectorAll('#tone button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tone === tone));
    $('palette').innerHTML = Object.entries(ROLES).map(([r, name]) => `<h2 data-role="${r}">${name}${want.includes(r) ? ` <span class="now">${T('this step')}</span>` : ''}</h2><div class="cards">${list.filter(f => f.role === r).map(f => `<button class="card" data-type="${f.id}" title="${T('Click to add, or drag to the arrangement')}">${thumb(f.id, colorFor(f.id))}<span>${f.name}</span></button>`).join('')}</div>`).join('');
  }
  function renderVases() {
    $('vases').innerHTML = Vases.list.map((v, i) => { const c = v.id === state.vase ? state.vaseColor : (v.colors || [null])[0], z = Math.max(v.h, v.width) + 34; return `<button class="card" data-vase="${v.id}" aria-pressed="${v.id === state.vase}"><svg viewBox="${-z / 2} ${-v.h / 2 - z / 2} ${z} ${z}" aria-hidden="true">${Vases.back(v, c)}${v.hand ? `<g stroke="#628552" stroke-width="5">${[-60, -34, -10, 14, 40, 64].map(x => `<path d="M${x} -2L${-x * .3} -250"/>`).join('')}</g>` : ''}${Vases.front(v, c, 'vc' + i)}</svg><span>${v.name}</span></button>`; }).join('');
    const cs = vase().colors; $('vase-colors').innerHTML = cs ? `<h2>${T(vase().hand ? 'Ribbon colour' : 'Vase colour')}</h2><div class="swatches">${cs.map(c => `<button class="swatch" data-vcolor="${c}" style="--c:${c}" aria-label="${T('Colour {0}', c)}" aria-pressed="${c === state.vaseColor}"></button>`).join('')}</div>` : '';
    $('mixes').innerHTML = Vases.mixes.map(m => `<button class="mix" data-mix="${m.id}"><span class="mix-dots">${m.colors.concat(m.vase).map(c => `<i style="--c:${c}"></i>`).join('')}</span>${m.name}</button>`).join('');
    $('walls').innerHTML = Vases.walls.map(w => `<button class="swatch wide" data-wall="${w.id}" style="--c:linear-gradient(${w.wall} 72%, ${w.table} 72%)" aria-label="${w.name}" title="${w.name}" aria-pressed="${w.id === state.wall}"></button>`).join('');
  }
  function renderInspector() {
    const it = item(selected), box = $('inspector'); box.classList.toggle('idle', !it); box.classList.toggle('deleting', deleting);
    if (deleting) { box.innerHTML = `<span>${T('Press any flower or leaf to delete it.')}</span><button data-done>${T('Done')}</button>`; return; }
    if (!it) { box.innerHTML = `<p class="tip">${T(TIPS[tipNo])} <button class="link" data-nexttip>${T('Another tip')}</button></p>`; return; }
    const f = byId[it.type], custom = !f.colors.includes(it.color), lim = f.face ? 180 : 80;
    const sw = c => `<button class="swatch" data-color="${c}" style="--c:${c}" aria-label="${T('Colour {0}', c)}" aria-pressed="${c === it.color}"></button>`;
    box.innerHTML = `<strong>${f.name}</strong><div class="swatches">${f.soft.map(sw).join('')}${f.bright.length ? '<span class="split"></span>' : ''}${f.bright.map(sw).join('')}<label class="swatch custom" title="${T('Any colour')}" style="--c:${custom ? it.color : 'conic-gradient(#e66,#ec5,#6b6,#59c,#a6c,#e66)'}" ${custom ? 'data-on' : ''}><input type="color" id="pick" value="${it.color}" aria-label="${T('Any colour')}"></label></div>
      <label>${T('Size')} <input type="range" id="size" min=".5" max="1.6" step=".02" value="${it.scale}"></label><label>${T('Turn')} <input type="range" id="turn" min="${-lim}" max="${lim}" step="1" value="${it.rot}"></label>
      <div class="acts">${['Back', 'Forward', 'Flip', 'Copy', 'Remove'].map(a => `<button data-act="${a.toLowerCase()}">${T(a)}</button>`).join('')}</div>`;
  }
  const pages = (from, sep) => Object.entries(from.reduce((o, [id, p]) => { (o[id] ||= []).push(p); return o; }, {})).map(([id, ps]) => {
    const s = Sources.list[id], nums = ps.filter(Boolean);
    if (!nums.length) return `<a href="${s.url}" target="_blank" rel="noopener" title="${s.full}">${s.name}</a>`;
    return `${s.name} ${nums.map(p => `<a href="${s.page(p)}" target="_blank" rel="noopener" title="${s.full}">${T('p. {0}', p)}</a>`).join(', ')}`;
  }).join(sep);
  const cite = from => from ? `<p class="from">${T('Source: {0}', pages(from, '; '))}</p>` : '';
  const sourceList = () => `<details class="sources"><summary>${T('Where these lessons come from')}</summary>
    <p>${T('Each step was checked against teaching material for adults: a college floristry textbook, university courses, a floristry school and a certified ikebana teacher. The wording is our own.')}</p>
    <ul>${Object.values(Sources.list).map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.full}</a><span>${s.kind}</span></li>`).join('')}</ul>
    <h4>${T('How it compares with a real course')}</h4><p>${T('The hand-tied and vase lessons cover topics that beginner floristry diplomas also teach, such as {0} and {1}. This app is practice, not a qualification.', ...Sources.courses.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`))}</p>
    <h4>${T('What is less certain')}</h4><p>${T('Design guides are tradition and taste, not lab results. Odd numbers of flowers is a common florist habit that we could not trace to a page we read. The exact spots on the picture, the vase life ranges and the flower tips are guides from general floristry knowledge.')}</p></details>`;
  function renderStyles() {
    const l = lesson(), done = store.get('done', []);
    if (!l) {
      $('styles').innerHTML = `<p class="lead">${T('Pick a style and build it step by step, or just play.')}</p>${tip('New to this? Start with Round.')}` + Lessons.map(x => `<article class="style"><svg viewBox="80 220 740 700" aria-hidden="true"><path d="${x.outline}"/><g transform="translate(450 880)" class="v">${miniVase(x.vase)}</g></svg><div><h3>${x.name}${done.includes(x.id) ? ` <span class="tick">${T('made it')}</span>` : ''}</h3><p>${x.about}</p><div class="row"><button class="primary" data-start="${x.id}">${T('Start')}</button><button data-finished="${x.id}">${T('See one finished')}</button></div></div></article>`).join('') + sourceList(); return;
    }
    const fin = state.step >= l.steps.length;
    $('styles').innerHTML = `<button class="link" id="leave">${T('All styles')}</button><h3 class="big">${l.name}</h3><p>${l.about}</p>${fin ? '' : tip('Put a flower on each + circle. The kinds you need are marked “this step” on the left. Stuck? Press Show me.')}<ol class="steps">${l.steps.map((s, i) => {
      const ok = stepDone(l, i), cur = i === state.step, m = matched(l, i).filter(Boolean).length;
      return `<li class="${cur ? 'current' : ''}${ok ? ' ok' : ''}"><button class="step-title" data-step="${i}" ${cur ? 'aria-current="step"' : ''}>${s.title}</button>${cur ? `<p>${s.text}</p><p class="why"><b>${T('Why it works')}</b> ${s.why}</p>${cite(s.from)}<p class="count">${ok ? T('Looks good.') : T('{0} of {1} in place. Use {2}.', m, s.need, I18n.listOf(s.roles.map(r => ROLES[r].toLowerCase()), true))}</p><div class="row"><button class="${ok ? 'primary' : ''}" id="next">${T(i + 1 < l.steps.length ? 'Next step' : 'Finish')}</button>${m < s.targets.length ? `<button id="show">${T('Show me')}</button>` : ''}</div>` : ''}</li>`;
    }).join('')}</ol>${fin ? `<div class="done"><p><b>${T('That is the basic shape.')}</b> ${T('Now make it yours: swap a colour, move a stem, or take one out. Then see what the coach notices.')}</p><div class="row"><button class="primary" id="to-coach">${T('Ask the coach')}</button><button data-start="${l.id}">${T('Start over')}</button></div></div>` : ''}<label class="check"><input type="checkbox" id="guides-on" ${showGuides ? 'checked' : ''}> ${T('Show the guide lines')}</label>`;
  }
  function miniVase(id) { const v = Vases.byId[id], m = v.hand ? 24 : v.rim || v.mouth; return v.hand ? `<path d="M-24 -250L80 0H-80L24 -250Z"/>` : `<path d="M${-m} ${-v.h}H${m}${v.profile.map(s => `C${s}`).join('')}H${-v.profile.at(-1)[4]}${[...v.profile].reverse().map((s, i, a) => `C${-s[2]} ${s[3]} ${-s[0]} ${s[1]} ${a[i + 1] ? `${-a[i + 1][4]} ${a[i + 1][5]}` : `${-m} ${-v.h}`}`).join('')}Z"/>`; }

  function renderCoach() {
    const r = Coach.look(state, geom, vase(), lesson()), R = 58;
    const wheel = Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180, b = (i + 1.06) * 15 * Math.PI / 180, p = (q, t) => `${n(Math.sin(t) * q)} ${n(-Math.cos(t) * q)}`; return `<path d="M${p(R, a)}A${R} ${R} 0 0 1 ${p(R, b)}L${p(40, b)}A40 40 0 0 0 ${p(40, a)}Z" fill="${wheelColor(i * 15 + 7)}"/>`; }).join('');
    const big = Math.max(1, ...r.colour.dots.map(d => d.w));
    const dots = r.colour.dots.map(d => { const a = d.h * Math.PI / 180; return `<path d="M0 0L${n(Math.sin(a) * 30)} ${n(-Math.cos(a) * 30)}" stroke="currentColor" stroke-opacity=".25"/><circle cx="${n(Math.sin(a) * 30)}" cy="${n(-Math.cos(a) * 30)}" r="${n(4 + 4 * Math.sqrt(d.w / big))}" fill="${d.c}" stroke="#fff" stroke-width="1.5"/>`; }).join('');
    $('coach').innerHTML = `<p class="lead">${T('Rules of thumb, not marks. Break them once you know why.')}</p>${tip('The notes update as you move things. Try a suggestion and watch what changes.')}` + (r.early ? `<p>${T('Add at least three stems and I will have something to say.')}</p>` : `
      <section class="wheel"><svg viewBox="-62 -62 124 124" role="img" aria-label="${T('Colour wheel showing your flower colours')}">${wheel}${dots}</svg><div><h3>${r.colour.name}</h3><p>${r.colour.text}</p>${cite([['osu', 23], ['osu', 24], ['osu', 25], ['osu', 26]])}</div></section>
      <section class="beam"><h3>${T('Left and right')}</h3><svg viewBox="0 0 280 44" role="img" aria-label="${T('Balance')}"><g transform="rotate(${n(clamp(r.balance / 14, -9, 9))} 140 20)"><path d="M30 20H250"/><circle cx="30" cy="20" r="7"/><circle cx="250" cy="20" r="7"/></g><path class="foot" d="M140 22L128 42H152Z"/></svg></section>
      <ul class="notes">${r.notes.map(x => `<li class="${x.state}"><span class="tag">${T({ good: 'Nice', try: 'Try', info: 'Note', danger: 'Warning' }[x.state])}</span><h3>${x.title}</h3><div><p>${x.text}</p>${cite(x.from)}</div></li>`).join('')}</ul>`);
  }
  function wheelColor(h) { const s = [[0, 0], [60, 33], [120, 54], [180, 120], [240, 222], [300, 282], [360, 360]]; let q = h; for (let i = 1; i < s.length; i++) if (h <= s[i][0]) { const [a, b] = s[i - 1], [c, d] = s[i]; q = b + (h - a) / (c - a) * (d - b); break; } return `hsl(${n(q)} 70% 80%)`; }

  function renderFlower() {
    const it = item(selected); if (it) cardType = it.type; const f = byId[cardType], M = 'JFMAMJJASOND';
    $('flower').innerHTML = `${tip('Click any flower in the picture to read about it here.')}<div class="portrait">${thumb(f.id, it ? it.color : colorFor(f.id))}</div><h3 class="big">${f.name}</h3><p class="role">${ROLES[f.role]}</p><p>${f.tip}</p>
      <h4>${T('Season')}</h4><div class="months" aria-hidden="true">${[...M].map((m, i) => `<span class="${f.season.includes(i + 1) ? 'on' : ''}">${I18n.lang === 'zh' ? i + 1 : m}</span>`).join('')}</div><p>${f.seasonText}</p>
      <h4>${T('Lasts in a vase')}</h4><p>${f.life}</p><h4>${T('Looking after it')}</h4><p>${f.care}</p><h4>${T('Pets')}</h4><p class="pets ${f.pets[0]}">${T('{0}.', f.pets[1])}</p><p class="small">${T('Seasons are a guide for Melbourne and vary from year to year. For pet safety, check with your vet.')}</p>`;
  }
  function renderAll() { renderStage(); renderPalette(); renderVases(); renderInspector(); renderStyles(); renderCoach(); renderFlower(); $('undo').disabled = at <= 0; $('redo').disabled = at >= history.length - 1; $('clear').disabled = $('delete-tool').disabled = !state.items.length; }
  function setDeleting(on) {
    deleting = on; $('delete-tool').setAttribute('aria-pressed', on); $('delete-tool').textContent = T(on ? 'Stop deleting' : 'Delete flowers');
    svg.classList.toggle('deleting', on); if (on) { selected = null; renderStage(); } renderInspector();
  }
  function select(id) { if (selected === id) return; selected = id; renderStage(); renderInspector(); renderFlower(); }
  function openTab(group, tab) {
    const bar = document.querySelector(`[data-tabs="${group}"]`);
    bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
    bar.parentElement.querySelectorAll(':scope > .panel').forEach(p => p.hidden = p.dataset.panel !== tab);
  }
  let toastTimer; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200); }

  /* ---------- pointer ---------- */
  function toStage(e) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; }
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    if (e.button) return; const h = e.target.closest('[data-id]');
    if (!h) { select(null); return; }
    if (deleting) {
      const gone = item(+h.dataset.id); state.items = state.items.filter(i => i !== gone); if (!state.items.length) setDeleting(false);
      commit(); toast(T('{0} deleted. Undo brings it back.', byId[gone.type].name)); return;
    }
    const it = item(+h.dataset.id), [x, y] = toStage(e); select(it.id); if (tips && !movedHint) { movedHint = true; toast(T('Drag to move it. Arrow keys nudge it, and the Delete key removes it.')); } drag = { it, dx: it.x - x, dy: it.y - y, moved: false }; svg.setPointerCapture(e.pointerId); svg.focus({ preventScroll: true });
  });
  svg.addEventListener('pointermove', e => { if (!drag) return; const [x, y] = toStage(e); drag.it.x = Math.round(clamp(x + drag.dx, 15, 885)); drag.it.y = Math.round(clamp(y + drag.dy, 15, 900)); drag.moved = true; renderStage(); });
  const endDrag = () => { if (!drag) return; const m = drag.moved; drag = null; if (m) commit(); };
  svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

  let carry = null, skipClick = false;
  $('palette').addEventListener('pointerdown', e => { const c = e.target.closest('[data-type]'); skipClick = false; if (!c || e.button) return; if (deleting) setDeleting(false); carry = { type: c.dataset.type, x: e.clientX, y: e.clientY, it: null, live: false }; if (e.pointerType === 'mouse') e.preventDefault(); });
  window.addEventListener('pointermove', e => {
    if (!carry) return; if (!carry.live && Math.hypot(e.clientX - carry.x, e.clientY - carry.y) < 7) return;
    if (!carry.live) { carry.live = true; skipClick = true; carry.ghost = document.createElement('div'); carry.ghost.className = 'ghost'; carry.ghost.innerHTML = thumb(carry.type, colorFor(carry.type)); document.body.append(carry.ghost); }
    const b = svg.getBoundingClientRect(), over = e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom;
    carry.ghost.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:${over ? 0 : 1}`;
    if (over) {
      const [x, y] = toStage(e);  // a tall stem hangs from its tip
      if (!carry.it) { carry.it = make(carry.type, x, y); insert(carry.it); selected = carry.it.id; }
      carry.it.x = Math.round(clamp(x, 15, 885)); carry.it.y = Math.round(clamp(y, 15, 900)); renderStage();
    } else if (carry.it) { state.items = state.items.filter(i => i !== carry.it); carry.it = null; selected = null; renderStage(); }
  });
  function endCarry() { if (!carry) return; const c = carry; carry = null; c.ghost?.remove(); if (c.it) { cardType = c.type; commit(); } }
  window.addEventListener('pointerup', endCarry);
  window.addEventListener('pointercancel', () => { if (carry?.it) state.items = state.items.filter(i => i !== carry.it); if (carry) carry.it = null; endCarry(); renderStage(); });
  $('palette').addEventListener('click', e => { const c = e.target.closest('[data-type]'); if (c && !skipClick) addStem(c.dataset.type); skipClick = false; });

  /* ---------- buttons ---------- */
  function act(a) {
    const it = item(selected); if (!it) return; const i = state.items.indexOf(it);
    if (a === 'remove') { state.items.splice(i, 1); selected = null; }
    if (a === 'copy') { const c = { ...it, id: nextId++, x: clamp(it.x + 46, 15, 885), y: clamp(it.y + 22, 15, 900) }; state.items.splice(i + 1, 0, c); selected = c.id; }
    if (a === 'flip') it.flip = !it.flip;
    if (a === 'back' || a === 'forward') { const j = clamp(i + (a === 'back' ? -1 : 1), 0, state.items.length - 1); state.items.splice(i, 1); state.items.splice(j, 0, it); }
    commit();
  }
  $('inspector').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if ('nexttip' in b.dataset) { tipNo = (tipNo + 1) % TIPS.length; renderInspector(); $('inspector').querySelector('button').focus(); return; } if ('done' in b.dataset) { setDeleting(false); return; } if (b.dataset.act) act(b.dataset.act); if (b.dataset.color) { const it = item(selected); it.color = lastColor[it.type] = b.dataset.color; commit(); } });
  $('inspector').addEventListener('input', e => { const it = item(selected); if (!it) return; if (e.target.id === 'size') it.scale = +e.target.value; if (e.target.id === 'turn') it.rot = +e.target.value; if (e.target.id !== 'pick') renderStage(); });
  $('inspector').addEventListener('change', e => { const it = item(selected); if (it && e.target.id === 'pick') it.color = lastColor[it.type] = e.target.value; commit(); });
  document.querySelector('.shelf').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.vase && d.vase !== state.vase) { const dy = vase().h - Vases.byId[d.vase].h; state.vase = d.vase; state.vaseColor = (vase().colors || [null])[0]; state.items.forEach(i => { i.y = clamp(i.y + dy, 15, 900); }); if (state.lesson && lesson().vase !== d.vase) state.lesson = null; commit(); }
    if (d.tone) { tone = d.tone; lastColor = {}; store.set('tone', tone); renderPalette(); renderFlower(); }
    if (d.mix) { const m = Vases.mixes.find(x => x.id === d.mix); applyMix(m); commit(); toast(T('Recoloured: {0}.', m.name)); }
    if (d.vcolor) { state.vaseColor = d.vcolor; commit(); } if (d.wall) { state.wall = d.wall; commit(); }
  });
  $('styles').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const l = lesson(), d = b.dataset;
    if (d.start || d.finished) { startLesson(Lessons.find(x => x.id === (d.start || d.finished)), !!d.finished); toRole(); }
    if (b.id === 'leave') { state.lesson = null; state.step = 0; commit(); }
    if (d.step) { state.step = +d.step; commit(); toRole(); }
    if (b.id === 'show') { fillStep(l, state.step); commit(); }
    if (b.id === 'next') { state.step++; if (state.step >= l.steps.length && l.steps.every((_, i) => stepDone(l, i))) store.set('done', [...new Set([...store.get('done', []), l.id])]); commit(); toRole(); }
    if (b.id === 'to-coach') openTab('learn', 'coach');
  });
  $('styles').addEventListener('change', e => { if (e.target.id === 'guides-on') { showGuides = e.target.checked; renderGuides(); } });
  function toRole() { const s = lesson()?.steps[state.step]; if (!s) return; openTab('shelf', 'stems'); const h = document.querySelector(`#palette h2[data-role="${s.roles[0]}"]`), p = h.closest('.panel'); p.scrollTop += h.getBoundingClientRect().top - p.getBoundingClientRect().top; }
  document.querySelectorAll('[data-tabs]').forEach(t => t.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) openTab(t.dataset.tabs, b.dataset.tab); }));
  $('delete-tool').onclick = () => setDeleting(!deleting);
  $('undo').onclick = () => travel(-1); $('redo').onclick = () => travel(1);
  $('clear').onclick = () => { state.items = []; state.step = 0; selected = null; commit(); toast(T('Cleared. Undo brings it back.')); };
  window.addEventListener('keydown', e => {
    if (e.target.closest('input, dialog')) return; const k = e.key.toLowerCase(), it = item(selected);
    if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); } if (k === 'y') { e.preventDefault(); travel(1); } if (k === 'd' && it) { e.preventDefault(); act('copy'); } return; }
    if (k === 'escape' && deleting) { setDeleting(false); return; }
    if (!it) return;
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); act('remove'); } if (k === 'escape') select(null);
    const mv = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (mv && document.activeElement === svg) { e.preventDefault(); const q = e.shiftKey ? 20 : 5; it.x = clamp(it.x + mv[0] * q, 15, 885); it.y = clamp(it.y + mv[1] * q, 15, 900); commit(); }
  });

  /* ---------- pictures and saving ---------- */
  async function picture(scale, type) {
    const c = svg.cloneNode(true); c.querySelector('#guides').innerHTML = ''; c.setAttribute('width', 900 * scale); c.setAttribute('height', 960 * scale);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode();
    const cv = document.createElement('canvas'); cv.width = 900 * scale; cv.height = 960 * scale; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return type === 'blob' ? new Promise(r => cv.toBlob(r, 'image/png')) : cv.toDataURL('image/jpeg', .8);
  }
  $('export').onclick = async () => { try { const a = document.createElement('a'); a.href = URL.createObjectURL(await picture(2, 'blob')); a.download = 'arrangement.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(T('Picture saved to your downloads.')); } catch { toast(T('The picture could not be made. Try again.')); } };
  $('save').onclick = () => { const l = lesson(); $('save-name').value = `${l ? l.name : T('Arrangement')} ${store.get('saved', []).length + 1}`; $('namer').showModal(); $('save-name').select(); };
  $('cancel-save').onclick = () => $('namer').close('cancel');
  $('namer').addEventListener('close', async () => {
    if ($('namer').returnValue !== 'ok') return; $('namer').returnValue = '';
    const entry = { id: Date.now(), name: $('save-name').value.trim() || T('Untitled'), state: JSON.parse(JSON.stringify(state)), thumb: await picture(.3).catch(() => '') };
    toast(store.set('saved', [entry, ...store.get('saved', [])]) ? T('Saved to My arrangements.') : T('Not saved: this browser is out of space. Delete an old one and try again.'));
  });
  function renderSaved() {
    const s = store.get('saved', []);
    $('saved-list').innerHTML = s.length ? s.map(x => `<figure><button data-open="${x.id}"><img src="${esc(x.thumb)}" alt=""></button><figcaption>${esc(x.name)}<button class="link" data-del="${x.id}">${T('Delete')}</button></figcaption></figure>`).join('') : `<p>${T('Nothing here yet. Save an arrangement and it will show up here, in this browser.')}</p>`;
  }
  $('open-saved').onclick = () => { renderSaved(); $('saved').showModal(); }; $('close-saved').onclick = () => $('saved').close();
  $('saved-list').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const s = store.get('saved', []);
    if (b.dataset.open) { selected = null; setState(s.find(x => x.id === +b.dataset.open).state); $('saved').close(); commit(); }
    if (b.dataset.del) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T('Really delete?'); return; } store.set('saved', s.filter(x => x.id !== +b.dataset.del)); renderSaved(); }
  });

  /* ---------- language, tips and the welcome window ---------- */
  const syncSwitches = () => { document.querySelectorAll('.lang').forEach(b => b.setAttribute('aria-checked', I18n.lang === 'zh')); document.querySelectorAll('.tips-switch').forEach(b => b.setAttribute('aria-checked', tips)); document.body.classList.toggle('no-tips', !tips); };
  function setLang(l) { I18n.set(l); store.set('lang', I18n.lang); syncSwitches(); $('toast').classList.remove('on'); setDeleting(deleting); renderAll(); }
  document.querySelectorAll('.lang').forEach(b => b.onclick = () => setLang(I18n.lang === 'zh' ? 'en' : 'zh'));
  document.querySelectorAll('.tips-switch').forEach(b => b.onclick = () => { tips = !tips; store.set('tips', tips); syncSwitches(); toast(T(tips ? 'Tips are on.' : 'Tips are off. Turn them back on at the top.')); });
  document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = thumb(e.dataset.icon, byId[e.dataset.icon].soft[+e.dataset.shade || 0]); });
  const openHelp = () => { $('welcome').showModal(); $('start-arranging').focus(); };
  $('help').onclick = openHelp; $('start-arranging').onclick = () => $('welcome').close();
  tips = store.get('tips', true); I18n.set(store.get('lang', 'en')); syncSwitches();

  /* ---------- start ---------- */
  const last = store.get('current', null);
  if (last && Vases.byId[last.vase] && Array.isArray(last.items) && last.items.every(i => byId[i.type])) setState(last);
  else { state = blank(Lessons[0].vase); Lessons[0].steps.forEach((_, i) => fillStep(Lessons[0], i)); }
  commit();
  // Arrangements made before the pastel update are recoloured once; Undo brings the old colours back.
  if (last && !store.get('pastel', false) && state.items.length) { applyMix(Vases.mixes[0]); commit(); toast(T('Now in pastels. Undo brings your old colours back.')); }
  store.set('pastel', true);
  if (!store.get('welcomed', false)) { openHelp(); store.set('welcomed', true); }
})();
