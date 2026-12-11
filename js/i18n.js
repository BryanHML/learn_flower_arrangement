/* Two languages. T('English text {0}', value) returns the text in the current language.
   Flower, vase and lesson wording is swapped in place, so the rest of the app just reads it. */
(function () {
  'use strict';
  const missing = new Set(), swaps = [];
  let lang = 'en';
  window.T = (s, ...a) => {
    let r = s;
    if (lang === 'zh') { r = ZH.ui[s]; if (r === undefined) { missing.add(s); r = s; } }
    return r.replace(/\{(\d)\}/g, (_, i) => a[i]);
  };
  const both = (o, zh) => swaps.push([o, Object.fromEntries(Object.keys(zh).map(k => [k, o[k]])), zh]);

  both(Flowers.ROLES, ZH.roles);
  Flowers.list.forEach(f => both(f, { ...ZH.flowers[f.id], pets: [f.pets[0], ZH.flowers[f.id].pets] }));
  Vases.list.forEach(v => both(v, { name: ZH.vases[v.id] }));
  Vases.walls.forEach(w => both(w, { name: ZH.walls[w.id] }));
  Vases.mixes.forEach(m => both(m, { name: ZH.mixes[m.id] }));
  Lessons.forEach(l => { const z = ZH.lessons[l.id]; both(l, { name: z.name, about: z.about }); l.steps.forEach((s, i) => both(s, z.steps[i])); });
  Object.entries(Sources.list).forEach(([id, s]) => both(s, { name: ZH.sources[id][0], kind: ZH.sources[id][1] }));

  // data-t: translate the text. data-ta="title aria-label": translate those attributes.
  const texts = [...document.querySelectorAll('[data-t]')].map(e => [e, e.textContent.trim()]);
  const attrs = [...document.querySelectorAll('[data-ta]')].flatMap(e => e.dataset.ta.split(' ').map(a => [e, a, e.getAttribute(a)]));

  window.I18n = {
    missing, get lang() { return lang; },
    set(l) {
      lang = l === 'zh' ? 'zh' : 'en'; document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
      swaps.forEach(([o, en, zh]) => Object.assign(o, lang === 'zh' ? zh : en));
      texts.forEach(([e, s]) => { e.textContent = T(s); }); attrs.forEach(([e, a, s]) => e.setAttribute(a, T(s)));
    },
    listOf(a, or) {
      if (a.length < 2) return a.join('');
      const last = a[a.length - 1], rest = a.slice(0, -1);
      return lang === 'zh' ? rest.join('、') + (or ? '或' : '和') + last : rest.join(', ') + (or ? ' or ' : ' and ') + last;
    }
  };
})();
