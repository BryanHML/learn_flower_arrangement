(function () {
  'use strict';
  const { list, byId, use, ROLES, deep } = Flowers;
  const $ = id => document.getElementById(id), CX = 450, BASE = 880;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), n = v => +v.toFixed(1);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svg = $('stage');

  /* ---------- state ---------- */
  // Large line on the wall when nothing else is open. Reason and source come from [lesson, step].
  const TIPS = [['One bloom and one branch are enough.', 2, 4], ['Keep the biggest flowers low.', 0, 1], ['Put the greenery in first.', 0, 0], ['Sink some flowers deeper than others.', 0, 2], ['Let flowers get smaller as they reach outwards.', 2, 3]];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const NAMES = Object.fromEntries(list.map(f => [f.id, f.name]));  // English names, read before any language switch
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('posy.' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('posy.' + k, JSON.stringify(v)); return true; } catch { return false; } }
  };
  const rows = k => { const v = store.get(k, []); return Array.isArray(v) ? v : []; };
  const thisMonth = new Date().getMonth();
  let state, selected = null, nextId = 1, history = [], at = -1, deleting = false, cardType = 'peony', lastColor = {};
  let view = 'flowers', tab = null, shelf = null, month = thisMonth;   // what is open; shelf: step | month | year | all
  let peek = null, peekId = null;                                      // a finished example shown instead of the arrangement
  let tipNo = 0, whyOpen = false, warned = false, noteKey = null, allNotes = false, movedHint = false;
  let tips = store.get('tips', true), showGuides = store.get('guides', true), tone = store.get('tone', 'bright') === 'soft' ? 'soft' : 'bright';
  const blank = (vase, scene) => ({ vase, vaseColor: (Vases.byId[vase].colors || [null])[0], scene, items: [], lesson: null, step: 0 });
  const vase = () => Vases.byId[state.vase];
  const lesson = () => Lessons.find(l => l.id === state.lesson) || null;
  const step = () => lesson()?.steps[state.step];
  const item = id => state.items.find(i => i.id === id);
  // Saved data may be old or damaged. Check it before it replaces what is on screen.
  const known = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), hex = c => /^#[0-9a-f]{6}$/i.test(c);
  const valid = s => !!s && known(Vases.byId, s.vase) && (!Vases.byId[s.vase].colors || hex(s.vaseColor)) && Array.isArray(s.items)
    && s.items.every(i => i && known(byId, i.type) && hex(i.color) && [i.id, i.x, i.y, i.scale, i.rot].every(Number.isFinite));
  function setState(s) {
    const { wall, ...rest } = JSON.parse(JSON.stringify(s));  // arrangements saved before scenes existed have a wall instead
    state = { ...rest, scene: Scenes.get(rest.scene || wall).id }; nextId = Math.max(0, ...state.items.map(i => i.id)) + 1; if (!item(selected)) selected = null;
  }
  function commit() {
    peek = peekId = null; const snap = JSON.stringify(state);
    if (history[at] !== snap) { history = history.slice(Math.max(0, at - 80), at + 1); history.push(snap); at = history.length - 1; }
    if (!store.set('current', state) && !warned && !document.querySelector('dialog[open]')) { warned = true; toast(T('This browser is not keeping your work. Use Save as picture to keep a copy.')); }
    renderAll();
  }
  function travel(d) {
    if (drag || carry?.live) return;
    if (peek) { peek = peekId = null; renderAll(); return; }
    if (history[at + d] === undefined) return; at += d; setState(JSON.parse(history[at])); store.set('current', state); renderAll();
  }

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
    const s = peek || state, v = Vases.byId[s.vase], place = g => `<g transform="translate(${CX} ${BASE})">${g}</g>`;
    $('vase-back').innerHTML = place(Vases.back(v, s.vaseColor)); $('vase-front').innerHTML = place(Vases.front(v, s.vaseColor, 'vase-clip'));
    let back = '', front = '', heads = '';
    s.items.forEach(it => {
      const g = geom(it, v), c = stemColor(it), wd = byId[it.type].face ? 4.4 : 3.2;
      const inner = v.id === 'tray' ? '' : `<path d="M${n(g.mx)} ${g.mouthY}L${n(CX - g.off * v.foot)} ${BASE - (v.hand ? 2 + Math.abs(g.off) % 9 : 10)}" stroke="${deep(c, .12)}" stroke-width="${wd}" stroke-linecap="${v.hand ? 'butt' : 'round'}" fill="none"/>`;
      const stem = `<path d="${g.stem}" stroke="${c}" stroke-width="${wd}" stroke-linecap="round" fill="none"/>${stemLeaves(it, g)}`;
      back += inner; if (it.y > g.mouthY - 8) front += stem; else back += stem;
      heads += `<g data-id="${it.id}" class="stem-head" transform="${g.head}"><use href="#${use(it.type, it.color)}"/></g>`;
    });
    $('stems').innerHTML = back; $('front-stems').innerHTML = front; $('heads').innerHTML = heads;
    renderGuides(); svg.classList.toggle('preview', !!peek); $('empty').hidden = !!(s.items.length || s.lesson);
  }
  let drawnScene;
  function renderScene() {
    const s = Scenes.get((peek || state).scene); if (drawnScene === s) return; drawnScene = s;
    $('scene').setAttribute('viewBox', s.view || '0 0 900 590'); $('scene').innerHTML = Scenes.art(s, 'room'); $('ledge').innerHTML = Scenes.ledge(s, 'room', 0, 0, '100%', '100%');
    Object.entries(s.theme).forEach(([k, v]) => document.documentElement.style.setProperty('--' + k, v));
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
    const l = lesson(), it = item(selected); let s = '';
    if (it && !peek) {
      const f = byId[it.type], g = geom(it), [x, y] = f.face ? [it.x, it.y] : [(it.x + g.p[3][0]) / 2, (it.y + g.p[3][1]) / 2];
      s = `<ellipse class="guide" cx="${n(x)}" cy="${n(y)}" rx="${n((f.face ? f.r : f.half) * g.s + 14)}" ry="${n((f.face ? f.r : f.len / 2) * g.s + 14)}" transform="rotate(${n(g.dir)} ${n(x)} ${n(y)})"/>`;
    } else if (l && showGuides && !peek) {
      const done = step() ? matched(l, state.step) : [];
      s = `<path class="guide" d="${l.outline}"/>` + (step()?.targets || []).map(([x, y], i) => done[i] ? '' : `<g class="target" transform="translate(${x} ${y})"><circle r="27"/><path d="M-10 0H10M0 -10V10"/></g>`).join('');
    }
    $('guides').innerHTML = s;
  }

  /* ---------- adding stems ---------- */
  function insert(it) {
    const rank = r => ({ green: 0, line: 0, filler: 1 }[r] ?? 2), k = rank(byId[it.type].role);
    let i = state.items.length; while (i > 0 && rank(byId[state.items[i - 1].type].role) > k) i--;
    state.items.splice(i, 0, it);
  }
  const colorFor = type => lastColor[type] || byId[type][tone][0];
  const make = (type, x, y, color = colorFor(type), scale = 1) => ({ id: nextId++, type, color, x, y, rot: 0, scale, flip: false });
  function freeSpot(role) {
    const l = lesson();
    if (l && state.step < l.steps.length && l.steps[state.step].roles.includes(role)) { const i = matched(l, state.step).indexOf(false); if (i >= 0) return l.steps[state.step].targets[i]; }
    const R = { focal: [70, 210, 60], support: [110, 260, 68], filler: [190, 290, 62], line: [330, 430, 30], green: [215, 290, 78] }[role], my = BASE - vase().h;
    let best = [CX, my - R[0]], bs = -1;
    for (let d = R[0]; d <= R[1]; d += 35) for (let a = -R[2]; a <= R[2]; a += R[2] / 4) {
      const x = CX + Math.sin(a * Math.PI / 180) * d, y = my - Math.cos(a * Math.PI / 180) * d;
      const gap = Math.min(150, ...state.items.filter(i => (byId[i.type].role === 'green') === (role === 'green')).map(i => Math.hypot(i.x - x, i.y - y))) - Math.abs(a) * .15 - d * .05;
      if (gap > bs && y > 105) { bs = gap; best = [Math.round(x), Math.round(y)]; }
    }
    return best;
  }
  function addStem(type) { const [x, y] = freeSpot(byId[type].role); insert(make(type, x, y)); cardType = type; selected = null; commit(); }
  function fillStep(l, i) {
    const st = l.steps[i], done = matched(l, i);
    st.targets.forEach(([x, y], j) => { if (!done[j]) { const [t, c, s, b] = st.ex[j % st.ex.length]; insert(make(t, x, y, tone === 'bright' ? byId[t].bright[b] : byId[t].soft[c], s)); } });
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
    lastColor = {};
  }
  function finished(l) {
    const mine = state, id = nextId; state = { ...blank(l.vase, mine.scene), lesson: l.id }; nextId = 1;
    l.steps.forEach((_, i) => fillStep(l, i)); state.step = l.steps.length;
    const made = state; state = mine; nextId = id; return made;
  }
  function startLesson(l, whole) {
    const had = state.items.length; setState(whole ? finished(l) : { ...blank(l.vase, state.scene), lesson: l.id }); selected = shelf = null; deleting = false; tab = 'learn';
    commit(); if (had) toast(T('Your last arrangement is one Undo away.'));
  }

  /* ---------- the teaching wall ---------- */
  /* Writes a panel only when it changed, and keeps keyboard focus and sideways scrolling where they were. */
  const written = {};
  function paint(id, html) {
    const box = $(id); if (written[id] === html) return; written[id] = html;
    const was = box.contains(document.activeElement) && document.activeElement, left = box.querySelector('.strip')?.scrollLeft, kind = box.querySelector('.strip')?.dataset.kind;
    const key = was && (was.id ? '#' + was.id : Object.entries(was.dataset).map(([k, v]) => `[data-${k}="${v}"]`).join(''));
    box.innerHTML = html;
    const strip = box.querySelector('.strip'); if (strip && strip.dataset.kind === kind) strip.scrollLeft = left;
    else if (strip) { const on = strip.querySelector('[aria-pressed=true]'); if (on) strip.scrollLeft = on.offsetLeft - strip.offsetLeft - 20; }
    if (was) ((key && box.querySelector(key)) || box).focus({ preventScroll: true });
  }
  const pages = (from, sep) => Object.entries(from.reduce((o, [id, p]) => { (o[id] ||= []).push(p); return o; }, {})).map(([id, ps]) => {
    const s = Sources.list[id], nums = ps.filter(Boolean);
    if (!nums.length) return `<a href="${s.url}" target="_blank" rel="noopener" title="${s.full}">${s.name}</a>`;
    return `${s.name} ${nums.map(p => `<a href="${s.page(p)}" target="_blank" rel="noopener" title="${s.full}">${T('p. {0}', p)}</a>`).join(', ')}`;
  }).join(sep);
  const cite = from => from ? `<p class="from">${T('Source: {0}', pages(from, '; '))}</p>` : '';
  function renderWall() {
    const now = selected ? 'flower' : tab;
    document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tab === now));
    const html = { learn: learnHtml, coach: coachHtml, flower: flowerHtml }[now] || tipHtml, where = [now, state.lesson, state.step, peekId, cardType, noteKey].join();
    paint('lesson', html()); if (renderWall.where !== where) { renderWall.where = where; $('lesson').scrollTop = 0; }
  }
  function tipHtml() {
    if (!tips) return ''; const fit = TIPS.slice(state.items.length > 3 ? 1 : 0), [line, l, i] = fit[tipNo % fit.length],  // the first one only suits a small arrangement
      s = Lessons[l].steps[i];
    return `<div class="quiet"><h2>${T(line)}</h2>${whyOpen ? `<p>${s.why}</p>${cite(s.from)}` : ''}<div class="row">${whyOpen ? '' : `<button class="link" data-why>${T('Why it works')}</button>`}<button class="link" data-nexttip>${T('Another tip')}</button></div></div>`;
  }
  function learnHtml() {
    const l = lesson();
    if (!l || peek) {
      const p = Lessons.find(x => x.id === peekId), done = rows('done');
      return `<ul class="styles">${Lessons.map(x => `<li><button data-style="${x.id}" aria-pressed="${x === p}"><span class="name">${x.name}</span><span>${done.includes(x.id) ? T('Made it') : T(x.level)}, ${T('{0} steps', x.steps.length)}</span></button></li>`).join('')}</ul><p>${p ? p.about : T('Pick a style and build it step by step, or just play.')}</p>`
        + (p ? `<div class="row push"><button class="solid" data-start="${p.id}">${T('Start')}</button><button data-keep="${p.id}">${T('Use this one')}</button><button data-unpeek>${T('My flowers')}</button></div>` : '');
    }
    const s = step(), crumbs = `<div class="crumbs"><span>${l.name}</span><div class="steps">${l.steps.map((x, i) => `<button data-step="${i}" aria-label="${T('Step {0}', i + 1)}: ${x.title}"${i === state.step ? ' aria-current="step"' : ''}><span${i === state.step ? ' class="mark"' : ''}>${i + 1}</span></button>`).join('')}</div></div>`;
    if (!s) return `${crumbs}<h2>${T('That is the basic shape.')}</h2><p>${T('Now make it yours: swap a colour, move a stem, or take one out. Then see what the coach notices.')}</p><div class="row push"><button class="solid" data-coach>${T('Ask the coach')}</button><button data-start="${l.id}">${T('Start over')}</button><button data-leave>${T('All styles')}</button></div>`;
    const ok = stepDone(l, state.step), m = matched(l, state.step).filter(Boolean).length, last = state.step + 1 === l.steps.length;
    return `${crumbs}<h2>${s.title}</h2><p>${s.text}</p><p><b class="strong">${T('Why it works')}${T('. ')}</b>${s.why}</p>${cite(s.from)}
      <div class="row push">${ok ? `<button class="solid" data-next>${T(last ? 'Finish' : 'Next step')}</button>` : `<button class="solid" data-show>${T('Show me')}</button>`}<span>${ok ? T('Looks good.') : T('{0} of {1} in place', m, s.need)}</span><button data-leave>${T('All styles')}</button></div>`;
  }

  function coachHtml() {
    const r = Coach.look(state, geom, vase(), lesson());
    if (r.early) return `<h2>${T('Add at least three stems and I will have something to say.')}</h2><p>${T('Rules of thumb, not marks. Break them once you know why.')}</p>`;
    const rank = { danger: 0, try: 1, good: 2, info: 3 }, colour = { state: r.colour.state, title: r.colour.name, text: r.colour.text, from: [['osu', 23], ['osu', 24], ['osu', 25], ['osu', 26]] };
    const all = [...r.notes, colour].sort((a, b) => rank[a.state] - rank[b.state]), top = all.find(x => x.title === noteKey) || all[0], rest = all.filter(x => x !== top), few = allNotes ? rest : rest.slice(0, 3);
    return `<h2>${top.title}</h2><p${top.state === 'danger' ? ' class="warn"' : ''}>${top.text}</p>${cite(top.from)}
      <div class="noticed push"><div><h3>${T('Also noticed')}</h3><ul class="notes">${few.map(x => `<li><button data-note="${x.title}">${x.title}</button></li>`).join('')}${rest.length > few.length ? `<li><button data-allnotes>${T('{0} more notes', rest.length - few.length)}</button></li>` : ''}</ul></div><div>${beam(r.balance)}${wheel(r.colour.dots)}</div></div>`;
  }
  const beam = b => `<svg class="beam" viewBox="0 0 280 60" role="img" aria-label="${T('Left and right balance')}"><g transform="rotate(${n(clamp(b / 14, -9, 9))} 140 26)"><path d="M30 26H250"/><circle cx="30" cy="26" r="8"/><circle cx="250" cy="26" r="8"/></g><path class="foot" d="M140 28L126 50H154Z"/></svg>`;
  function wheel(list) {
    const R = 58, big = Math.max(1, ...list.map(d => d.w));
    const ring = Array.from({ length: 24 }, (_, i) => { const a = i * 15 * Math.PI / 180, b = (i + 1.06) * 15 * Math.PI / 180, p = (q, t) => `${n(Math.sin(t) * q)} ${n(-Math.cos(t) * q)}`; return `<path d="M${p(R, a)}A${R} ${R} 0 0 1 ${p(R, b)}L${p(40, b)}A40 40 0 0 0 ${p(40, a)}Z" fill="hsl(${n(Coach.screenHue(i * 15 + 7))} 70% 80%)"/>`; }).join('');
    const dots = list.map(d => { const a = d.h * Math.PI / 180, x = n(Math.sin(a) * 30), y = n(-Math.cos(a) * 30); return `<path d="M0 0L${x} ${y}" stroke="currentColor" stroke-opacity=".4"/><circle cx="${x}" cy="${y}" r="${n(4 + 4 * Math.sqrt(d.w / big))}" fill="${d.c}" stroke="#fff" stroke-width="1.5"/>`; }).join('');
    return `<svg viewBox="-62 -62 124 124" role="img" aria-label="${T('Colour wheel showing your flower colours')}">${ring}${dots}</svg>`;
  }

  function flowerHtml() {
    const f = byId[cardType];
    return `<h2 class="name">${f.name}</h2><p class="sub">${I18n.lang === 'zh' ? `<span lang="en">${NAMES[f.id]}</span>` : `<span lang="zh-CN">${ZH.flowers[f.id].name}</span>`}</p><p>${f.tip}</p><p>${f.care}</p>
      <dl class="facts-grid push"><dt>${T('Season')}</dt><dd>${f.seasonText}</dd><dt>${T('Lasts')}</dt><dd>${f.life}</dd><dt>${T('Pets')}</dt><dd${f.pets[0] === 'danger' ? ' class="warn"' : ''}>${f.pets[1]}</dd></dl><p class="small">${T('Seasons are a guide for Melbourne and vary from year to year. For pet safety, check with your vet.')}</p>`;
  }

  /* ---------- the bench: year line, flowers and tools ---------- */
  function thumb(type, color) {
    const f = byId[type], r = f.r + 8, b = f.face ? `${-r} ${-r} ${2 * r} ${2 * r}` : `${-f.len / 2 - 6} ${-f.len - 6} ${f.len + 12} ${f.len + 12}`;
    return `<svg viewBox="${b}" aria-hidden="true"><use href="#${use(type, color)}"/></svg>`;
  }
  function renderYear() {
    $('year').hidden = deleting || view !== 'flowers';
    paint('year', `<ol class="year">${MONTHS.map((_, i) => { const m = (thisMonth + i) % 12, name = T(MONTHS[m]), zh = I18n.lang === 'zh'; return `<li${byId[cardType].season.includes(m + 1) ? ' class="in"' : ''}><button data-month="${m}" aria-pressed="${m === month}" aria-label="${name}"><span class="full">${name}</span><span class="short">${zh ? name : name.slice(0, 3)}</span><span class="one">${zh ? m + 1 : name[0]}</span></button></li>`; }).join('')}</ol>`);
  }
  function renderTools() {
    const html = deleting ? deleteHtml : view === 'vase' ? vaseHtml : view === 'scene' ? sceneHtml : selected ? editHtml : flowersHtml;
    document.body.dataset.view = deleting ? 'flowers' : view;
    document.querySelectorAll('nav [data-view]').forEach(b => b.setAttribute('aria-pressed', !deleting && b.dataset.view === view));
    renderYear(); paint('tools', html());
  }
  const deleteHtml = () => `<div class="top row"><p>${T('Press any flower or leaf to delete it.')}</p><button class="solid" data-done>${T('Done')}</button></div>`;
  function flowersHtml() {
    const all = list.filter(f => f.season.length === 12), now = list.filter(f => f.season.length < 12 && f.season.includes(month + 1)), st = !peek && step(), kind = shelf || (st ? 'step' : 'month');
    const shown = { step: () => list.filter(f => st.roles.includes(f.role)), month: () => now, year: () => all, all: () => list }[kind]();
    const card = f => `<button class="stem" data-type="${f.id}"${f.id === cardType ? ' aria-current="true"' : ''} title="${T('Tap to add, or drag into the picture')}">${thumb(f.id, colorFor(f.id))}<span>${f.name}</span></button>`;
    const cards = kind === 'all' ? Object.entries(ROLES).map(([r, name]) => `<span class="group">${name}</span>${shown.filter(f => f.role === r).map(card).join('')}`).join('') : shown.map(card).join('');
    const links = [st && ['step', T('For this step')], ['month', T('In season')], !st && ['year', T('All year, {0} more', all.length)], ['all', T('Show all {0} flowers', list.length)]].filter(x => x && x[0] !== kind && !(st && x[0] === 'month' && kind === 'step'));
    return `<div class="shelf"><div class="strip" data-kind="${kind}${month}${state.step}">${cards}</div><div class="show">${links.map(([k, t]) => `<button class="plain" data-shelf="${k}">${t}</button>`).join('')}</div></div>`;
  }
  const swatches = (cs, attr, on) => cs.map(c => `<button class="swatch" data-${attr}="${c}" style="--c:${c}" aria-label="${T('Colour {0}', c)}" aria-pressed="${c === on}"></button>`).join('');
  function editHtml() {
    const it = item(selected), f = byId[it.type], lim = f.face ? 180 : 80, custom = !f.colors.includes(it.color);
    return `<div class="edit"><div><h2>${T('Colour')}</h2><div class="swatches">${swatches(f.colors, 'color', it.color)}<label class="swatch" title="${T('Any colour')}" style="--c:${custom ? it.color : 'conic-gradient(#e66,#ec5,#6b6,#59c,#a6c,#e66)'}"${custom ? ' data-on' : ''}><input type="color" id="pick" value="${it.color}" aria-label="${T('Any colour')}"></label></div></div>
      <label class="slide"><span>${T('Size')}</span><input type="range" id="size" min=".5" max="1.6" step=".02" value="${it.scale}"></label><label class="slide"><span>${T('Turn')}</span><input type="range" id="turn" min="${-lim}" max="${lim}" step="1" value="${it.rot}"></label>
      <div><h2>${f.name}</h2><div class="acts">${['Back', 'Forward', 'Flip', 'Copy', 'Remove'].map(a => `<button data-act="${a.toLowerCase()}">${T(a)}</button>`).join('')}<button class="strong" data-unselect>${T('Done')}</button></div></div></div>`;
  }
  function vaseHtml() {
    const cs = vase().colors;
    return `<div class="top vases"><div class="grow"><h2>${T('Vase')}</h2><div class="strip tight" data-kind="vase">${Vases.list.map((v, i) => { const c = v.id === state.vase ? state.vaseColor : (v.colors || [null])[0], z = Math.max(v.h, v.width) + 34; return `<button class="pick" data-vase="${v.id}" aria-pressed="${v.id === state.vase}"><svg viewBox="${-z / 2} ${-v.h / 2 - z / 2} ${z} ${z}" aria-hidden="true">${Vases.back(v, c)}${v.hand ? `<g stroke="#628552" stroke-width="5">${[-60, -34, -10, 14, 40, 64].map(x => `<path d="M${x} -2L${-x * .3} -250"/>`).join('')}</g>` : ''}${Vases.front(v, c, 'vc' + i)}</svg><span>${v.name}</span></button>`; }).join('')}</div></div>
      ${cs ? `<div><h2>${T(vase().hand ? 'Ribbon colour' : 'Vase colour')}</h2><div class="swatches">${swatches(cs, 'vcolor', state.vaseColor)}</div></div>` : ''}
      <div><h2>${T('Colour mixes')}</h2><div class="mixes">${Vases.mixes.map(m => `<button class="mix" data-mix="${m.id}"><span>${m.colors.map(c => `<i style="--c:${c}"></i>`).join('')}</span>${m.name}</button>`).join('')}</div></div><button class="strong" data-view="flowers">${T('Done')}</button></div>`;
  }
  function sceneHtml() {
    const on = s => `data-scene="${s.id}" aria-pressed="${s.id === state.scene}"`;
    return `<div class="top"><div class="strip scenes" data-kind="scene">${Scenes.list.filter(s => !s.plain).map(s => `<button class="pick" ${on(s)}><svg viewBox="0 0 900 590" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Scenes.art(s, 'pick-' + s.id)}</svg><span>${s.name}</span></button>`).join('')}</div>
      <div class="row"><span>${T('Or a plain wall')}</span><div class="swatches">${Scenes.list.filter(s => s.plain).map(s => `<button class="swatch" ${on(s)} style="--c:${s.swatch}" aria-label="${s.name}" title="${s.name}"></button>`).join('')}</div><button class="strong" data-view="flowers">${T('Done')}</button></div></div>`;
  }

  function renderAll() {
    svg.classList.toggle('deleting', deleting); renderScene(); renderStage(); renderWall(); renderTools();
    $('undo').disabled = at <= 0 && !peek; $('redo').disabled = at >= history.length - 1; $('clear').disabled = $('delete-tool').disabled = !state.items.length;
  }
  function setDeleting(on) { deleting = on; if (on) { selected = peek = peekId = null; view = 'flowers'; } renderAll(); }
  function setView(v) { view = v; selected = peek = peekId = null; deleting = false; renderAll(); }
  function select(id) { if (selected === id) return; selected = id; if (id) { cardType = item(id).type; view = 'flowers'; } renderAll(); }
  let toastTimer; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200); }

  /* ---------- pointer ---------- */
  // The picture starts at 90. On a phone the menu covers its top, so enough of a flower to grab must stay below the menu.
  function highest(it) {
    if (!matchMedia('(max-width: 780px)').matches) return 105;
    const f = byId[it.type], reach = (f.face ? f.r : f.len * .7) * it.scale;
    return Math.max(105, toStage({ clientX: 0, clientY: document.querySelector('.bar').getBoundingClientRect().bottom + 16 })[1] - reach);
  }
  const EDGE = { x: v => Math.round(clamp(v, 15, 885)), y: (v, it) => Math.round(clamp(v, highest(it), 900)) };
  function toStage(e) { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; }
  let drag = null;
  svg.addEventListener('pointerdown', e => {
    if (e.button || peek || drag) return; const h = e.target.closest('[data-id]');
    if (!h) { select(null); return; }
    if (deleting) {
      const gone = item(+h.dataset.id); state.items = state.items.filter(i => i !== gone); if (!state.items.length) deleting = false;
      commit(); toast(T('{0} deleted. Undo brings it back.', byId[gone.type].name)); return;
    }
    const it = item(+h.dataset.id), [x, y] = toStage(e);
    drag = { it, dx: it.x - x, dy: it.y - y, x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; svg.setPointerCapture(e.pointerId); svg.focus({ preventScroll: true, focusVisible: false });
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id || (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5)) return;
    const [x, y] = toStage(e); drag.it.x = EDGE.x(x + drag.dx); drag.it.y = EDGE.y(y + drag.dy, drag.it); drag.moved = true; renderStage();
  });
  // A drag moves the flower; a tap opens it for changes.
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (d.moved) { commit(); return; } if (e.type === 'pointercancel') return;
    select(d.it.id); if (tips && !movedHint && e.pointerType === 'mouse') { movedHint = true; toast(T('Drag to move it. Arrow keys nudge it, and the Delete key removes it.')); }
  };
  svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

  let carry = null, skipClick = false;
  $('tools').addEventListener('pointerdown', e => { const c = e.target.closest('[data-type]'); skipClick = false; if (c && !e.button && !carry) carry = { type: c.dataset.type, x: e.clientX, y: e.clientY, id: e.pointerId, it: null, live: false }; });
  window.addEventListener('pointermove', e => {
    if (!carry || e.pointerId !== carry.id) return; if (!carry.live && Math.hypot(e.clientX - carry.x, e.clientY - carry.y) < 7) return;
    if (!carry.live) { mine(); carry.live = true; skipClick = true; carry.ghost = document.createElement('div'); carry.ghost.className = 'ghost'; carry.ghost.innerHTML = thumb(carry.type, colorFor(carry.type)); document.body.append(carry.ghost); }
    const b = svg.getBoundingClientRect(), over = e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom;
    carry.ghost.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:${over ? 0 : 1}`;
    if (over) {
      const [x, y] = toStage(e);  // a tall stem hangs from its tip
      if (!carry.it) { carry.it = make(carry.type, x, y); insert(carry.it); }
      carry.it.x = EDGE.x(x); carry.it.y = EDGE.y(y, carry.it); renderStage();
    } else if (carry.it) { state.items = state.items.filter(i => i !== carry.it); carry.it = null; renderStage(); }
  });
  function endCarry(e) {
    if (!carry || e.pointerId !== carry.id) return; const c = carry; carry = null; c.ghost?.remove();
    if (c.it && e.type === 'pointercancel') { state.items = state.items.filter(i => i !== c.it); renderStage(); } else if (c.it) { cardType = c.type; commit(); }
  }
  window.addEventListener('pointerup', endCarry); window.addEventListener('pointercancel', endCarry);

  /* ---------- buttons ---------- */
  function act(a) {
    const it = item(selected); if (!it) return; const i = state.items.indexOf(it);
    if (a === 'remove') { state.items.splice(i, 1); selected = null; }
    if (a === 'copy') { const c = { ...it, id: nextId++, x: EDGE.x(it.x + 46), y: EDGE.y(it.y + 22, it) }; state.items.splice(i + 1, 0, c); selected = c.id; }
    if (a === 'flip') it.flip = !it.flip;
    if (a === 'back' || a === 'forward') { const j = clamp(i + (a === 'back' ? -1 : 1), 0, state.items.length - 1); state.items.splice(i, 1); state.items.splice(j, 0, it); }
    commit();
  }
  document.querySelector('.bench').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.type) { if (!skipClick || !e.detail) addStem(d.type); skipClick = false; }
    if (d.month) { month = +d.month; shelf = 'month'; selected = null; renderAll(); }
    if (d.shelf) { shelf = d.shelf === 'step' ? null : d.shelf; renderTools(); }
    if (d.act) act(d.act);
    if (d.color) { const it = item(selected); it.color = lastColor[it.type] = d.color; commit(); }
    if (d.vase && d.vase !== state.vase) {
      const ys = state.items.map(i => i.y), dy = clamp(vase().h - Vases.byId[d.vase].h, 105 - Math.min(...ys), 900 - Math.max(...ys));  // one shift for all keeps the shape
      state.vase = d.vase; state.vaseColor = (vase().colors || [null])[0]; state.items.forEach(i => { i.y += dy; });
      if (state.lesson && lesson().vase !== d.vase) { state.lesson = null; state.step = 0; toast(T('Back to free play. Undo returns to the lesson.')); } commit();
    }
    if (d.vcolor) { state.vaseColor = d.vcolor; commit(); }
    if (d.mix) { const m = Vases.mixes.find(x => x.id === d.mix); applyMix(m); commit(); toast(T('Recoloured: {0}.', m.name)); }
    if (d.scene) { state.scene = d.scene; commit(); }
    if ('unselect' in d) select(null); if ('done' in d) setDeleting(false); if (d.view) setView(d.view);
  });
  $('tools').addEventListener('input', e => { const it = item(selected); if (!it) return; if (e.target.id === 'size') it.scale = +e.target.value; if (e.target.id === 'turn') it.rot = +e.target.value; if (e.target.id !== 'pick') renderStage(); });
  $('tools').addEventListener('change', e => { const it = item(selected); if (!it) return; if (e.target.id === 'pick') it.color = lastColor[it.type] = e.target.value; commit(); });

  document.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (!b) return; tab = b.dataset.tab === tab && !selected ? null : b.dataset.tab; selected = peek = peekId = noteKey = null; allNotes = false; renderAll(); });
  $('lesson').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const l = lesson(), d = b.dataset, to = i => { state.step = i; selected = shelf = null; commit(); };
    if ('why' in d) { whyOpen = true; renderWall(); } if ('nexttip' in d) { tipNo++; whyOpen = false; renderWall(); }
    if (d.style) { deleting = false; peekId = d.style; peek = finished(Lessons.find(x => x.id === peekId)); renderAll(); }
    if ('unpeek' in d) { peek = peekId = null; renderAll(); }
    if (d.start || d.keep) startLesson(Lessons.find(x => x.id === (d.start || d.keep)), !!d.keep);
    if (d.step) to(+d.step); if ('leave' in d) { state.lesson = null; to(0); }
    if ('show' in d) { fillStep(l, state.step); commit(); }
    if ('next' in d) { if (state.step + 1 === l.steps.length && l.steps.every((_, i) => stepDone(l, i))) store.set('done', [...new Set([...rows('done'), l.id])]); to(state.step + 1); }
    if ('coach' in d) { tab = 'coach'; renderAll(); } if (d.note) { noteKey = d.note; renderWall(); } if ('allnotes' in d) { allNotes = true; renderWall(); }
  });

  document.querySelectorAll('nav [data-view]').forEach(b => b.onclick = () => setView(view === b.dataset.view ? 'flowers' : b.dataset.view));
  $('undo').onclick = () => travel(-1); $('redo').onclick = () => travel(1);
  $('delete-tool').onclick = () => setDeleting(true);
  $('clear').onclick = () => { state.items = []; state.step = 0; selected = null; deleting = false; commit(); toast(T('Cleared. Undo brings it back.')); };
  $('menu').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !b.dataset.switch && b.id !== 'redo') $('menu').hidePopover(); }, true);  // first, so that a dialog hands focus back to More
  if (!('popover' in HTMLElement.prototype)) {  // browsers from before 2024
    const m = $('menu'); m.hidden = true; m.hidePopover = () => { m.hidden = true; }; $('more').onclick = () => { m.hidden = !m.hidden; };
  }
  const menuOpen = () => { try { return $('menu').matches(':popover-open'); } catch { return !$('menu').hidden; } };
  window.addEventListener('keydown', e => {
    if (e.target.closest('dialog')) return; const k = e.key.toLowerCase(), it = item(selected);
    if (e.ctrlKey || e.metaKey) { if (k === 'z') { e.preventDefault(); travel(e.shiftKey ? 1 : -1); } if (k === 'y') { e.preventDefault(); travel(1); } if (k === 'd' && it) { e.preventDefault(); act('copy'); } return; }
    if (k === 'escape') { if (menuOpen()) $('menu').hidePopover(); else if (deleting) setDeleting(false); else if (peek) travel(-1); else if (view !== 'flowers') { const v = view; setView('flowers'); document.querySelector(`nav [data-view=${v}]`).focus(); } else select(null); return; }
    const onStage = document.activeElement === svg && !peek && !deleting;
    if (onStage && k === 'enter' && state.items.length) { e.preventDefault(); select(state.items[(state.items.indexOf(it) + 1) % state.items.length].id); toast(byId[item(selected).type].name); return; }
    if (!it) return;
    if (k === 'delete' || k === 'backspace') { e.preventDefault(); act('remove'); }
    const mv = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
    if (mv && onStage) { e.preventDefault(); const q = e.shiftKey ? 20 : 5; it.x = EDGE.x(it.x + mv[0] * q); it.y = EDGE.y(it.y + mv[1] * q, it); commit(); }
  });

  /* ---------- pictures and saving ---------- */
  async function picture(scale, type) {
    const c = svg.cloneNode(true), s = Scenes.get(state.scene); c.querySelector('#guides').innerHTML = ''; c.setAttribute('viewBox', '0 0 900 960'); c.setAttribute('width', 900 * scale); c.setAttribute('height', 960 * scale);
    c.insertAdjacentHTML('afterbegin', `<svg width="900" height="802" viewBox="${s.view || '0 0 900 590'}" preserveAspectRatio="xMidYMid slice">${Scenes.art(s, 'shot')}</svg>${Scenes.ledge(s, 'shot', 0, 800, 900, 160)}`);
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c)); await img.decode();
    const cv = document.createElement('canvas'); cv.width = 900 * scale; cv.height = 960 * scale; cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    return type === 'blob' ? new Promise((yes, no) => cv.toBlob(b => b ? yes(b) : no(new Error('no picture')), 'image/png')) : cv.toDataURL('image/jpeg', .8);
  }
  const mine = () => { if (peek) { peek = peekId = null; renderAll(); } };  // save and export the arrangement, never the example on show
  $('export').onclick = async () => { mine(); try { const a = document.createElement('a'); a.href = URL.createObjectURL(await picture(2, 'blob')); a.download = 'arrangement.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast(T('Picture saved to your downloads.')); } catch { toast(T('The picture could not be made. Try again.')); } };
  $('save').onclick = () => { mine(); const l = lesson(); $('save-name').value = `${l ? l.name : T('Arrangement')} ${rows('saved').length + 1}`; $('namer').showModal(); $('save-name').select(); };
  $('namer').addEventListener('close', async () => {
    if ($('namer').returnValue !== 'ok') return; $('namer').returnValue = '';
    const entry = { id: Date.now(), name: $('save-name').value.trim() || T('Untitled'), state: JSON.parse(JSON.stringify(state)), thumb: await picture(.3).catch(() => '') };
    toast(store.set('saved', [entry, ...rows('saved')]) ? T('Saved to My arrangements.') : T('Not saved. This browser is full or blocks saving. Delete an old one, or use Save as picture.'));
  });
  function renderSaved() {
    const s = rows('saved');
    $('saved-list').innerHTML = s.length ? `<ul>${s.map(x => `<li><figure><button data-open="${x.id}" aria-label="${T('Open {0}', esc(x.name))}"><img src="${esc(x.thumb)}" alt=""></button><figcaption>${esc(x.name)}<button class="link" data-del="${x.id}">${T('Delete')}</button></figcaption></figure></li>`).join('')}</ul>` : `<p>${T('Nothing here yet. Save an arrangement and it will show up here, in this browser.')}</p>`;
  }
  $('open-saved').onclick = () => { renderSaved(); $('saved').showModal(); };
  $('saved-list').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const s = rows('saved');
    if (b.dataset.open) {
      const was = s.find(x => x.id === +b.dataset.open)?.state; $('saved').close(); if (!valid(was)) { toast(T('This arrangement is damaged and cannot be opened.')); return; }
      selected = shelf = null; deleting = false; setState(was); commit();
    }
    if (b.dataset.del) { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = T('Really delete?'); return; } store.set('saved', s.filter(x => x.id !== +b.dataset.del)); renderSaved(); ($('saved-list').querySelector('button') || $('saved').querySelector('[data-close]')).focus(); }
  });

  /* ---------- language, switches and windows ---------- */
  const SWITCH = { bright: () => tone === 'bright', guides: () => showGuides, tips: () => tips };
  function syncSwitches() {
    document.querySelectorAll('.lang').forEach(b => { b.textContent = I18n.lang === 'zh' ? 'English' : '中文'; b.lang = I18n.lang === 'zh' ? 'en' : 'zh-CN'; });
    document.querySelectorAll('[data-switch]').forEach(b => { const on = SWITCH[b.dataset.switch](); b.setAttribute('aria-pressed', on); b.querySelector('.state').textContent = T(on ? 'On' : 'Off'); });
  }
  function setLang(l) { I18n.set(l); store.set('lang', I18n.lang); syncSwitches(); $('toast').classList.remove('on'); renderAll(); }
  document.querySelectorAll('.lang').forEach(b => b.onclick = () => setLang(I18n.lang === 'zh' ? 'en' : 'zh'));
  document.querySelectorAll('[data-switch]').forEach(b => b.onclick = () => {
    if (b.dataset.switch === 'bright') { tone = tone === 'bright' ? 'soft' : 'bright'; lastColor = {}; store.set('tone', tone); if (peek) peek = finished(Lessons.find(x => x.id === peekId)); }
    if (b.dataset.switch === 'guides') { showGuides = !showGuides; store.set('guides', showGuides); }
    if (b.dataset.switch === 'tips') { tips = !tips; store.set('tips', tips); }
    syncSwitches(); renderAll();
  });
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
  const openHelp = () => { $('welcome').showModal(); $('start-arranging').focus({ preventScroll: true }); };
  $('help').onclick = openHelp; $('start-arranging').onclick = () => $('welcome').close();
  $('open-sources').onclick = () => {
    $('source-list').innerHTML = `<p>${T('Each step was checked against teaching material for adults: a college floristry textbook, university courses, a floristry school and a certified ikebana teacher. The wording is our own.')}</p>
      <ul>${Object.values(Sources.list).map(s => `<li><a href="${s.url}" target="_blank" rel="noopener">${s.full}</a><span>${s.kind}</span></li>`).join('')}</ul>
      <h3>${T('How it compares with a real course')}</h3><p>${T('The hand-tied and vase lessons cover topics that beginner floristry diplomas also teach, such as {0} and {1}. This app is practice, not a qualification.', ...Sources.courses.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t}</a>`))}</p>
      <h3>${T('What is less certain')}</h3><p>${T('Design guides are tradition and taste, not lab results. Odd numbers of flowers is a common florist habit that we could not trace to a page we read. The exact spots on the picture, the vase life ranges and the flower tips are guides from general floristry knowledge.')}</p>`;
    $('sources').showModal();
  };

  /* ---------- start ---------- */
  document.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = thumb(e.dataset.icon, byId[e.dataset.icon][tone][0]); });
  I18n.set(store.get('lang', 'en')); syncSwitches();
  const last = store.get('current', null);
  // Work left open from before scenes existed moves to the default scene. Saved arrangements keep their wall.
  if (valid(last)) setState({ ...last, scene: last.scene || 'matcha' });
  else { state = { ...blank('bud', 'matcha'), vaseColor: '#f7efe6' }; insert(make('olive', 330, 330, '#748863', 1.5)); insert(make('peony', 520, 530, byId.peony.soft[1], 1.05)); }
  if (lesson()) tab = 'learn';
  if (store.get('welcomed', 0) !== 2) { openHelp(); store.set('welcomed', 2); }
  commit();
})();
