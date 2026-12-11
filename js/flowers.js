/* Flower drawings. Every flower is drawn in code, so any of them can be recoloured.
   Two kinds:
   - "face": a bloom seen from the front, drawn around its centre (0,0), radius r
   - "tall": a spike, spray or branch, drawn from its base (0,0) up to its tip (0,-len) */
(function () {
  'use strict';

  /* ---------- colour helpers ---------- */
  const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const rgbToHex = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function rgbToHsl([r, g, b]) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
    if (!d) return [0, 0, l];
    const s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  function hslToHex(h, s, l) {
    const f = n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
    return rgbToHex([f(0), f(8), f(4)]);
  }
  const mix = (a, b, t) => { const x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x.map((v, i) => v + (y[i] - v) * t)); };
  const light = (c, t) => mix(c, '#ffffff', t);
  function deep(c, t) {
    const [h, s, l] = rgbToHsl(hexToRgb(c)), p = Math.max(0, Math.min(1, (l - .72) / .08));  // pastels get paler, greyer shadows
    return hslToHex(h, Math.min(1, s * (1.05 - .5 * p)), l * (1 - t * (1 - .42 * p)));
  }

  /* ---------- geometry helpers ---------- */
  const n1 = v => +v.toFixed(1);
  function rng(seed) { let s = seed; return () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; }; }
  function smooth(p) {
    let d = `M${n1(p[0][0])} ${n1(p[0][1])}`; const n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
      d += `C${n1(b[0] + (c[0] - a[0]) / 6)} ${n1(b[1] + (c[1] - a[1]) / 6)} ${n1(c[0] - (e[0] - b[0]) / 6)} ${n1(c[1] - (e[1] - b[1]) / 6)} ${n1(c[0])} ${n1(c[1])}`;
    }
    return d + 'Z';
  }
  const broad = (w, l) => `M0 0C${n1(-w * .7)} ${n1(-l * .15)} ${n1(-w * 1.15)} ${n1(-l * .75)} ${n1(-w * .55)} ${n1(-l * .96)}C${n1(-w * .25)} ${n1(-l * 1.04)} ${n1(w * .25)} ${n1(-l * 1.04)} ${n1(w * .55)} ${n1(-l * .96)}C${n1(w * 1.15)} ${n1(-l * .75)} ${n1(w * .7)} ${n1(-l * .15)} 0 0Z`;
  const pointed = (w, l) => `M0 0C${n1(-w * 1.1)} ${n1(-l * .25)} ${n1(-w)} ${n1(-l * .72)} 0 ${n1(-l)}C${n1(w)} ${n1(-l * .72)} ${n1(w * 1.1)} ${n1(-l * .25)} 0 0Z`;
  const slim = (w, l) => `M${n1(-w * .35)} 0C${n1(-w)} ${n1(-l * .4)} ${n1(-w * 1.1)} ${n1(-l * .95)} 0 ${n1(-l)}C${n1(w * 1.1)} ${n1(-l * .95)} ${n1(w)} ${n1(-l * .4)} ${n1(w * .35)} 0Z`;
  function ruffle(w, l, bumps, amp, rand) {
    const pts = [[0, 0]], k = bumps * 2;
    for (let i = 0; i <= k; i++) {
      const t = (-105 + 210 * i / k) * Math.PI / 180, m = 1 + (i % 2 ? -amp : amp) * (.5 + rand());
      pts.push([w * Math.sin(t) * m, -l * .55 - l * .45 * Math.cos(t) * m]);
    }
    return smooth(pts);
  }
  const grad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const softShadow = (r, o = .4, dy = 0) => `<circle cy="${dy}" r="${n1(r)}" fill="url(#shade)" opacity="${o}"/>`;
  const ring = (n, off, fn) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${n1(off + i * 360 / n)})">${fn(i)}</g>`).join('');
  const path = (d, fill, stroke, sw = .8, so = .4) => `<path d="${d}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-opacity="${so}"` : ''}/>`;
  const dot = (x, y, r, f, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}"${extra}/>`;
  const line = (x1, y1, x2, y2, c, w) => `<path d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  const at = (x, y, rot, s, inner) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)}) scale(${+s.toFixed(2)})">${inner}</g>`;
  const GREEN = '#5d8050';

  /* ---------- drawings: each returns {defs, body} ---------- */
  const draw = {
    rose(c, id) {
      const dk = deep(c, .42), rings = [[5, 48, 35], [5, 41, 30], [5, 33, 25], [4, 25, 21], [4, 18, 15], [3, 11, 10]];
      const body = softShadow(58, .5, 3) + rings.map(([n, l, w], i) =>
        (i ? softShadow(l * 1.28, .5) : '') + ring(n, i * 37, () => path(broad(w, l), `url(#${id}a)`, dk, .9, .45))).join('')
        + path('M-5 2C-6 -5 4 -7 5 -1C6 4 -1 6 -2 1', 'none', dk, 1.6, .8);
      return { defs: grad(id + 'a', [[0, deep(c, .5)], [.55, deep(c, .16)], [.86, c], [1, light(c, .34)]]), body };
    },
    peony(c, id) {
      const r = rng(7), dk = deep(c, .35), rings = [[7, 62, 33], [8, 53, 27], [8, 44, 22], [8, 35, 18], [7, 26, 14], [6, 17, 10]];
      const body = softShadow(72, .5, 3) + rings.map(([n, l, w], i) =>
        (i ? softShadow(l * 1.22, .34) : '') + ring(n, i * 29 + 8, () => path(ruffle(w * (.9 + r() * .25), l * (.93 + r() * .12), i < 2 ? 3 : 4, .05 + i * .014, r), `url(#${id}${i > 2 ? 'b' : 'a'})`, dk, .8, .35))).join('')
        + ring(6, 10, () => path(ruffle(6, 10, 3, .12, r), light(c, .25), dk, .7, .4));
      return { defs: grad(id + 'a', [[0, deep(c, .3)], [.5, deep(c, .06)], [1, light(c, .5)]]) + grad(id + 'b', [[0, deep(c, .38)], [.5, deep(c, .08)], [1, light(c, .36)]]), body };
    },
    dahlia(c, id) {
      const dk = deep(c, .45), rings = [[16, 60, 9], [16, 53, 8.5], [15, 45, 8], [14, 37, 7.2], [13, 29, 6.4], [11, 21, 5.4], [8, 13, 4.2]];
      const body = softShadow(70, .5, 3) + rings.map(([n, l, w], i) => (i ? softShadow(l * 1.12, .3) : '') + ring(n, i * 11.3, () => path(pointed(w, l), `url(#${id}a)`, dk, .8, .5))).join('')
        + dot(0, 0, 4, deep(c, .4));
      return { defs: grad(id + 'a', [[0, deep(c, .5)], [.6, deep(c, .1)], [1, light(c, .34)]]), body };
    },
    sunflower(c, id) {
      const dk = deep(c, .4); let seeds = '';
      for (let i = 0; i < 130; i++) { const a = i * 2.39996, q = 27 * Math.sqrt(i / 130); seeds += dot(Math.cos(a) * q, Math.sin(a) * q, 1.25, i < 45 ? '#8a6a35' : i % 3 ? '#6d4222' : '#8d5b2b'); }
      const body = softShadow(76, .5, 3) + ring(17, 10, () => path(pointed(11, 67), `url(#${id}b)`, dk, .8, .5)) + ring(17, 0, i => path(pointed(10.5, i % 2 ? 62 : 59), `url(#${id}a)`, dk, .8, .5) + line(0, -32, 0, -52, dk, .5))
        + softShadow(38, .7) + dot(0, 0, 28, '#40261a') + seeds;
      return { defs: grad(id + 'a', [[0, deep(c, .4)], [.5, c], [1, light(c, .25)]]) + grad(id + 'b', [[0, deep(c, .5)], [1, deep(c, .14)]]), body };
    },
    hydrangea(c) {
      const r = rng(21), N = 58, four = (s) => [0, 90, 180, 270].map(a => `<path transform="rotate(${a})" d="${broad(s * .72, s)}"/>`).join('');
      let body = softShadow(82, .55, 4) + `<circle r="62" fill="${deep(c, .45)}"/>`;
      for (let i = N - 1; i >= 0; i--) {
        const a = i * 2.39996, q = 64 * Math.sqrt(i / N), x = Math.cos(a) * q, y = Math.sin(a) * q;
        const t = (-(x * .5 + y) / 95) + (r() - .5) * .35, f = t > 0 ? light(c, Math.min(.5, t * .6)) : deep(c, Math.min(.3, -t * .35));
        body += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(r() * 90)})" fill="${f}" stroke="${deep(c, .4)}" stroke-width=".6" stroke-opacity=".5">${four(12.5 - q * .03)}<circle r="1.7" fill="${light(c, .7)}"/></g>`;
      }
      return { defs: '', body };
    },
    lily(c, id) {
      const dk = deep(c, .35), r = rng(5), petal = (w, l) => {
        let s = path(pointed(w, l), `url(#${id}a)`, dk, .9, .5) + path(`M0 -8Q-1.6 ${-l * .5} 0 ${-l * .92}Q1.6 ${-l * .5} 0 -8Z`, deep(c, .2), null);
        for (let i = 0; i < 9; i++) s += dot((r() - .5) * w * .9, -14 - r() * l * .36, .95, deep(c, .55), ' opacity=".6"');
        return s;
      };
      const body = softShadow(76, .45, 3) + ring(3, 0, () => petal(19, 73)) + ring(3, 60, () => petal(25, 70)) + `<circle r="10" fill="#9db35c" opacity=".6"/>`
        + ring(6, 25, () => `<path d="M0 0Q5 -16 2 -31" stroke="#b9c98a" stroke-width="1.7" fill="none"/><ellipse cx="2" cy="-32" rx="5.2" ry="2.3" fill="#8b3f1c" transform="rotate(14 2 -32)"/>`)
        + `<path d="M0 0Q-5 -18 4 -36" stroke="#a9bd78" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="4" cy="-36" r="3.2" fill="#8a9a58"/>`;
      return { defs: grad(id + 'a', [[0, mix(c, '#b9c77a', .35)], [.35, deep(c, .04)], [1, light(c, .4)]]), body };
    },
    ranunculus(c, id) {
      const dk = deep(c, .45), rings = [[6, 38, 25], [7, 34, 21], [7, 30, 18], [7, 26, 16], [7, 22, 14], [6, 18, 12], [6, 14, 9.5], [5, 10, 7]];
      const body = softShadow(46, .5, 3) + rings.map(([n, l, w], i) => (i ? softShadow(l * 1.2, .36) : '') + ring(n, i * 23, () => path(broad(w, l), `url(#${id}a)`, dk, .7, .5))).join('')
        + dot(0, 0, 5, '#8fa455') + dot(0, 0, 2.4, '#5d7434');
      return { defs: grad(id + 'a', [[0, deep(c, .45)], [.65, deep(c, .08)], [1, light(c, .36)]]), body };
    },
    tulip(c, id) {
      const dk = deep(c, .42), body = softShadow(40, .35, 3)
        + `<g transform="translate(0 31)">` + `<g transform="rotate(-7)">${path(pointed(20, 66), `url(#${id}b)`, dk)}</g><g transform="rotate(8)">${path(pointed(20, 64), `url(#${id}b)`, dk)}</g>`
        + path('M0 0C-30 0 -34 -30 -19 -62C-6 -46 -1 -20 0 0Z', `url(#${id}a)`, dk) + path('M0 0C30 0 34 -30 19 -62C6 -46 1 -20 0 0Z', `url(#${id}a)`, dk)
        + path('M0 1C-25 -4 -20 -42 0 -60C20 -42 25 -4 0 1Z', `url(#${id}a)`, dk) + line(0, -10, 0, -46, dk, .6) + '</g>';
      return { defs: grad(id + 'a', [[0, mix(c, '#b8c56f', .4)], [.28, deep(c, .12)], [.7, c], [1, light(c, .35)]]) + grad(id + 'b', [[0, deep(c, .45)], [1, deep(c, .16)]]), body };
    },
    carnation(c, id) {
      const r = rng(33), dk = deep(c, .38), rings = [[8, 41, 20], [8, 34, 17], [8, 27, 14], [7, 20, 11], [5, 13, 8]];
      const body = softShadow(49, .5, 3) + rings.map(([n, l, w], i) => (i ? softShadow(l * 1.2, .3) : '') + ring(n, i * 31, () => path(ruffle(w, l * (.93 + r() * .14), 6, .075, r), `url(#${id}a)`, dk, .8, .5))).join('');
      return { defs: grad(id + 'a', [[0, deep(c, .4)], [.6, deep(c, .06)], [1, light(c, .32)]]), body };
    },
    anemone(c, id) {
      const dk = deep(c, .35), body = softShadow(50, .5, 3) + ring(5, 18, () => path(broad(24, 43), `url(#${id}b)`, dk)) + ring(5, 54, () => path(broad(23, 39), `url(#${id}a)`, dk))
        + `<circle r="15" fill="${light(c, .75)}" opacity=".55"/>` + ring(26, 0, i => line(0, -6, 0, i % 2 ? -14 : -17, '#2c2740', .7) + dot(0, i % 2 ? -14 : -17, 1.5, '#1f1b30')) + dot(0, 0, 8, '#1d1a2c') + dot(-2, -2.5, 2.8, '#4a4563');
      return { defs: grad(id + 'a', [[0, deep(c, .3)], [.5, c], [1, light(c, .28)]]) + grad(id + 'b', [[0, deep(c, .4)], [1, deep(c, .06)]]), body };
    },
    gerbera(c, id) {
      const dk = deep(c, .42), body = softShadow(56, .5, 3) + ring(21, 8, () => path(slim(6.2, 51), `url(#${id}b)`, dk, .7, .5)) + ring(21, 0, () => path(slim(6, 47), `url(#${id}a)`, dk, .7, .5))
        + softShadow(25, .5) + ring(22, 4, () => path(slim(2.4, 20), light(c, .3), dk, .4, .5)) + dot(0, 0, 11.5, '#4b3324') + ring(16, 0, () => dot(0, -9, 1.4, '#d9b45f')) + ring(9, 0, () => dot(0, -5, 1.3, '#93a05a'));
      return { defs: grad(id + 'a', [[0, deep(c, .3)], [.5, c], [1, light(c, .24)]]) + grad(id + 'b', [[0, deep(c, .42)], [1, deep(c, .12)]]), body };
    },

    /* sprays */
    gyp(c) {
      const r = rng(12); let st = '', fl = '';
      for (let b = 0; b < 8; b++) {
        const a = (-56 + b * 16) * Math.PI / 180, y0 = -18 - (b % 3) * 9, L = 70 + r() * 26, x = Math.sin(a) * L, y = y0 - Math.cos(a) * L;
        st += line(0, y0, x, y, '#7f9b72', 1);
        for (let k = 0; k < 8; k++) {
          const t = .45 + r() * .55, bx = x * t, by = y0 + (y - y0) * t, ex = bx + (r() - .5) * 34, ey = by - r() * 22;
          st += line(bx, by, ex, ey, '#8ba67e', .7);
          const s = 3 + r() * 2.2;
          fl += ring(5, r() * 72, () => '').length ? `<g transform="translate(${n1(ex)} ${n1(ey)})">${[0, 72, 144, 216, 288].map(q => `<ellipse transform="rotate(${q})" cy="${n1(-s * .6)}" rx="${n1(s * .55)}" ry="${n1(s * .7)}" fill="${k % 3 ? c : light(c, .5)}" stroke="${deep(c, .28)}" stroke-width=".35"/>`).join('')}<circle r="${n1(s * .28)}" fill="${deep(c, .2)}"/></g>` : '';
        }
      }
      return { defs: '', body: line(0, 0, 0, -45, '#7f9b72', 1.6) + st + fl };
    },
    wax(c) {
      const r = rng(9); let st = '', fl = '';
      const stem = '#6f7f4f', flower = (x, y, s) => `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(r() * 72)}) scale(${s.toFixed(2)})">${[0, 72, 144, 216, 288].map(q => `<path transform="rotate(${q})" d="${broad(5.6, 9.5)}" fill="${light(c, r() * .3)}" stroke="${deep(c, .32)}" stroke-width=".6"/>`).join('')}<circle r="3.4" fill="${mix(deep(c, .4), '#a8587a', .5)}"/><circle r="1.4" fill="#efe2b4"/></g>`;
      [[-44, 20, 72], [-22, 34, 84], [0, 48, 80], [24, 30, 82], [46, 16, 70]].forEach(([a, y0, L], i) => {
        const q = a * Math.PI / 180, x = Math.sin(q) * L, y = -y0 - Math.cos(q) * L;
        st += line(0, -y0, x, y, stem, 1.5);
        for (let k = 1; k < 8; k++) { const t = k / 8, bx = x * t, by = -y0 + (y + y0) * t, sd = k % 2 ? 1 : -1; st += line(bx, by, bx + sd * 9, by - 9, '#7d9257', 1.5); }
        [[.7, 13], [.82, -12], [1, 0], [1.08, 13]].forEach(([t, o], j) => { fl += flower(x * t + o, -y0 + (y + y0) * t + (j % 2 ? -4 : 2), .85 + r() * .3); });
      });
      return { defs: '', body: line(0, 0, 0, -52, stem, 2) + st + fl };
    },
    chamomile(c) {
      let st = '', fl = '';
      [[-40, -82, 1], [-20, -112, .9], [4, -128, 1.08], [29, -104, .95], [45, -74, .88], [-4, -86, .95], [20, -70, .8]].forEach(([x, y, s], i) => {
        st += `<path d="M0 ${-10 - i * 4}Q${n1(x * .3)} ${n1(y * .6)} ${x} ${y}" stroke="#7c9960" stroke-width="1.4" fill="none"/>`;
        fl += at(x, y, i * 9, s, ring(14, 0, () => path(slim(3.1, 15), c, deep(c, .3), .5, .6)) + dot(0, 0, 5.8, '#dda21f') + dot(-1.3, -1.5, 3, '#f2c548'));
      });
      for (let k = 0; k < 7; k++) { const sd = k % 2 ? 1 : -1, y = -16 - k * 7; st += line(0, y, sd * 14, y - 9, '#86a36a', 1.1) + line(sd * 7, y - 4, sd * 10, y - 13, '#86a36a', .9) + line(sd * 8, y - 5, sd * 15, y - 2, '#86a36a', .9); }
      return { defs: '', body: line(0, 0, 0, -50, '#7c9960', 1.8) + st + fl };
    },
    hypericum(c, id) {
      let st = '', fl = ''; const leaf = (x, y, a, s) => at(x, y, a, s, path(pointed(9, 34), '#5f7f48', '#36502d', .7, .6) + line(0, -3, 0, -28, '#9ab383', .6));
      st += leaf(0, -34, -62, 1) + leaf(0, -34, 62, 1) + leaf(0, -62, -50, .9) + leaf(0, -62, 50, .9);
      [[-30, -88], [-13, -106], [6, -122], [23, -103], [35, -84], [2, -92], [-21, -72], [20, -76]].forEach(([x, y], i) => {
        st += `<path d="M0 -48Q${n1(x * .3)} ${n1(y * .75)} ${x} ${y}" stroke="#7b8a4c" stroke-width="1.6" fill="none"/>`;
        fl += at(x, y, x * .7, .95 + (i % 3) * .07, `<path d="M-8 3L-11 10L0 7L11 10L8 3Z" fill="#84974f"/><ellipse cy="-3" rx="8.6" ry="10.8" fill="url(#${id}a)" stroke="${deep(c, .45)}" stroke-width=".7"/><ellipse cx="-3" cy="-7" rx="2" ry="3.2" fill="#fff" opacity=".5"/><path d="M0 -13.5v-3.4" stroke="#54452f" stroke-width="1.1"/>`);
      });
      return { defs: grad(id + 'a', [[0, deep(c, .36)], [.6, c], [1, light(c, .28)]]), body: line(0, 0, 0, -60, '#7b8a4c', 2.2) + st + fl };
    },

    /* line flowers */
    delphinium(c) {
      const r = rng(17); let s = line(0, 0, 0, -205, '#6d8f58', 3), f = '';
      for (let i = 0; i < 9; i++) f += dot((i % 2 ? 1 : -1) * (5 - i * .45), -178 - i * 4.6, 4.6 - i * .34, i < 4 ? mix(c, '#7f9a66', .3) : '#8aa473');
      for (let i = 24; i >= 0; i--) {
        const t = i / 24, y = -22 - t * 150, side = [-1, 1, 0][i % 3], x = side * (19 - t * 11), k = 1.12 - t * .55;
        f += at(x, y, r() * 72, k, [0, 72, 144, 216, 288].map((q, j) => `<g transform="rotate(${q})">${path(broad(9.5, 15), j % 2 ? c : light(c, .16), deep(c, .38), .7, .55)}</g>`).join('') + `<circle r="3.8" fill="${light(c, .85)}"/><circle r="1.5" fill="${deep(c, .55)}"/>`);
      }
      return { defs: '', body: s + f };
    },
    snapdragon(c) {
      let f = line(0, 0, 0, -200, '#6f9159', 3);
      for (let i = 0; i < 8; i++) f += `<ellipse cx="${(i % 2 ? 1 : -1) * n1(5.5 - i * .5)}" cy="${-166 - i * 5}" rx="${n1(5 - i * .4)}" ry="${n1(6.5 - i * .45)}" fill="${i < 3 ? mix(c, '#9bb27a', .45) : '#93ad76'}" stroke="#5f7d4b" stroke-width=".5"/>`;
      for (let i = 17; i >= 0; i--) {
        const t = i / 17, y = -18 - t * 142, side = [-1, 1, 0][i % 3], k = 1.1 - t * .45;
        f += at(side * (15 - t * 7), y, side * 24, k, path('M-11 0C-17 -13 -8 -20 0 -15C8 -20 17 -13 11 0Z', light(c, .22), deep(c, .38), .8, .6) + path('M-12 0C-19 9 -9 16 -4 11C-2 16 2 16 4 11C9 16 19 9 12 0C6 -5 -6 -5 -12 0Z', c, deep(c, .38), .8, .6) + `<ellipse cy="1.5" rx="5.5" ry="3.4" fill="${mix(light(c, .55), '#f6d35d', .6)}"/>`);
      }
      return { defs: '', body: f };
    },
    cherry(c) {
      const r = rng(41), bark = '#59443a'; let f = '';
      const bl = (x, y, s) => { f += at(x, y, r() * 72, s, [0, 72, 144, 216, 288].map((q, j) => `<g transform="rotate(${q})">${path(broad(8.5, 13), j % 2 ? c : light(c, .35), deep(c, .28), .6, .6)}</g>`).join('') + `<circle r="3" fill="${mix(deep(c, .3), '#d0708f', .4)}"/>` + [0, 60, 120, 180, 240, 300].map(q => { const a = q * Math.PI / 180; return line(0, 0, Math.cos(a) * 6, Math.sin(a) * 6, '#b54d6a', .5) + dot(Math.cos(a) * 6, Math.sin(a) * 6, .9, '#e9b64a'); }).join('')); };
      const bud = (x, y, a) => { f += at(x, y, a, 1, `<ellipse cy="-5" rx="3.6" ry="5.2" fill="${deep(c, .12)}"/><path d="M-3 -2L0 1L3 -2Z" fill="#7d5347"/>`); };
      const stem = `<path d="M-3.2 0C-5 -50 8 -80 -1 -130C-7 -165 5 -200 0 -240C3 -200 -1 -165 4 -130C13 -80 2 -50 3.2 0Z" fill="${bark}"/><path d="M3 -62Q24 -92 47 -112M-1 -118Q-27 -142 -41 -176M-1 -172Q14 -190 25 -216" stroke="${bark}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      [[3, -48, .9], [12, -74, 1.05], [33, -99, 1], [46, -113, .95], [-2, -118, 1.1], [-20, -138, .95], [-36, -162, 1.05], [4, -150, .85], [-4, -178, 1], [15, -196, .9], [-3, -210, .85]].forEach(a => bl(...a));
      [[24, -90, 40], [52, -120, 45], [-42, -180, -20], [-30, -150, -60], [25, -218, 20], [0, -240, 0], [4, -226, 40], [8, -100, 60]].forEach(a => bud(...a));
      return { defs: '', body: stem + f };
    },

    /* greenery: c is the leaf colour */
    eucalyptus(c, id) {
      let f = `<path d="M0 0Q5 -100 0 -185" stroke="${mix(c, '#8a5f4d', .55)}" stroke-width="2.4" fill="none"/>`;
      for (let i = 0; i < 10; i++) {
        const t = i / 10, y = -16 - t * 168, k = 1.12 - t * .62, x = 2.5 * Math.sin(t * Math.PI);
        [-1, 1].forEach(sd => { f += at(x, y, sd * (66 - t * 22), k, path('M0 0C-17 -5 -20 -30 0 -34C20 -30 17 -5 0 0Z', `url(#${id}${sd > 0 ? 'a' : 'b'})`, deep(c, .4), .8, .5) + line(0, -2, 0, -27, light(c, .45), .8)); });
      }
      return { defs: grad(id + 'a', [[0, deep(c, .22)], [1, light(c, .3)]]) + grad(id + 'b', [[0, deep(c, .32)], [1, light(c, .08)]]), body: f + at(0, -183, 0, .4, path(pointed(13, 30), light(c, .2))) };
    },
    ruscus(c, id) {
      let f = `<path d="M0 0Q-6 -100 0 -190" stroke="${deep(c, .1)}" stroke-width="2.6" fill="none"/>`;
      for (let i = 0; i < 15; i++) {
        const t = i / 15, y = -12 - t * 170, sd = i % 2 ? 1 : -1, k = 1.1 - t * .42;
        f += at(-3 * Math.sin(t * Math.PI), y, sd * (54 - t * 14), k, path(pointed(10.5, 44), `url(#${id}${sd > 0 ? 'a' : 'b'})`, deep(c, .45), .8, .6) + line(0, -3, 0, -38, light(c, .3), .8));
      }
      return { defs: grad(id + 'a', [[0, deep(c, .25)], [1, light(c, .2)]]) + grad(id + 'b', [[0, deep(c, .36)], [1, c]]), body: f + at(0, -184, 0, .62, path(pointed(9, 34), light(c, .12), deep(c, .4))) };
    },
    fern(c) {
      let f = `<path d="M0 0Q4 -90 0 -188" stroke="${deep(c, .3)}" stroke-width="2.2" fill="none"/>`;
      for (let i = 0; i < 20; i++) {
        const t = i / 20, y = -20 - t * 164, L = 62 * Math.sin(Math.PI * (.22 + t * .78)) + 4;
        [-1, 1].forEach(sd => {
          let p = 'M0 0'; const m = 6;
          for (let j = 1; j <= m; j++) p += `Q${n1(-4.4 * (1 - j / m * .7))} ${n1(-L * (j - .45) / m)} ${n1(-1.6)} ${n1(-L * j / m)}`;
          p += `L0 ${n1(-L - 3)}`;
          for (let j = m; j >= 1; j--) p += `L${n1(1.6)} ${n1(-L * j / m)}Q${n1(4.4 * (1 - j / m * .7))} ${n1(-L * (j - .45) / m)} 1 ${n1(-L * (j - 1) / m)}`;
          f += at(1.8 * Math.sin(t * 3.14), y, sd * (70 - t * 26), 1, path(p + 'Z', sd > 0 ? light(c, .08 + t * .12) : deep(c, .1 - t * .06), deep(c, .42), .5, .6));
        });
      }
      return { defs: '', body: f };
    },
    olive(c, id) {
      const r = rng(3); let f = `<path d="M0 0Q7 -90 0 -186" stroke="#85775d" stroke-width="2.4" fill="none"/>`;
      for (let i = 0; i < 17; i++) {
        const t = i / 17, y = -14 - t * 166, k = 1.08 - t * .4;
        [-1, 1].forEach(sd => { f += at(3.5 * Math.sin(t * Math.PI), y, sd * (46 + r() * 18 - t * 12), k, path(pointed(4.6, 40), `url(#${id}${(i + (sd > 0)) % 2 ? 'a' : 'b'})`, deep(c, .45), .6, .5) + line(0, -3, 0, -34, light(c, .5), .6)); });
        if (i === 4 || i === 8) f += `<ellipse cx="${i === 4 ? 12 : -9}" cy="${n1(y + 9)}" rx="4.8" ry="6.6" fill="#59643a" stroke="#3b4527" stroke-width=".6"/>`;
      }
      return { defs: grad(id + 'a', [[0, deep(c, .2)], [1, c]]) + grad(id + 'b', [[0, light(c, .18)], [1, light(c, .42)]]), body: f };
    }
  };

  /* ---------- catalogue ---------- */
  const ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const list = [
    // focal
    { id: 'rose', name: 'Rose', role: 'focal', r: 49, leaves: true, colors: ['#e9a7a5', '#c2263b', '#f3e3cd', '#e98a5b', '#d8577f', '#efc35b'],
      season: ALL, seasonText: 'All year from florists; garden roses early summer to autumn', life: '7–10 days', pets: ['ok', 'Not toxic, but watch the thorns'],
      care: 'Peel off bruised outer "guard" petals. Recut the stems and take off any leaf that would sit under water.', tip: 'Works in almost any style. Vary how open each one is.' },
    { id: 'peony', name: 'Peony', role: 'focal', r: 63, leaves: true, colors: ['#f0a9bd', '#fbeee9', '#d63f74', '#f08a78', '#8f1f3f'],
      season: [4, 5, 6], seasonText: 'Late spring to early summer', life: '5–7 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'Buy them when the bud feels like a soft marshmallow. They open fast in a warm room.', tip: 'Very large once open, so two or three can carry a whole vase.' },
    { id: 'sunflower', name: 'Sunflower', role: 'focal', r: 66, leaves: true, colors: ['#f4b51e', '#e2791c', '#f6dc83', '#9c3a1c'],
      season: [7, 8, 9, 10], seasonText: 'Summer to early autumn', life: '6–10 days', pets: ['ok', 'Not toxic'],
      care: 'Thirsty and heavy. Use a sturdy vase and check the water every day.', tip: 'The dark centre is a strong focal point. Turn some heads sideways so they do not all stare forward.' },
    { id: 'dahlia', name: 'Dahlia', role: 'focal', r: 60, colors: ['#a8234a', '#e8734a', '#f2c9b0', '#f1b93c', '#6b1f3e', '#e58fb4'],
      season: [7, 8, 9, 10], seasonText: 'Midsummer until the first frost', life: '4–6 days', pets: ['bad', 'Mildly toxic to cats and dogs'],
      care: 'Buy them fully open: they hardly open further once cut. Change the water daily.', tip: 'The neat geometry of the petals looks best against loose, airy fillers.' },
    { id: 'hydrangea', name: 'Hydrangea', role: 'focal', r: 73, colors: ['#8fa9dc', '#f0f2e4', '#d59bc6', '#b7cf9b', '#7b6fc0'],
      season: [6, 7, 8, 9, 10], seasonText: 'Summer to autumn', life: '5–12 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'If it wilts, sink the whole head in cool water for half an hour. It drinks through its petals.', tip: 'Fills a lot of space. Place it low, near the rim, and let finer flowers rise out of it.' },
    { id: 'lily', name: 'Lily', role: 'focal', r: 72, colors: ['#fbf4ee', '#ee9fb8', '#f0903c', '#f5d560'],
      season: ALL, seasonText: 'All year from florists; summer in gardens', life: '7–14 days', pets: ['danger', 'Deadly to cats: petals, pollen and even the vase water can cause kidney failure. Not listed as toxic to dogs'],
      care: 'Pinch off the orange anthers as each flower opens, because the pollen stains.', tip: 'A strong star shape. Give each flower space around it.' },
    // supporting
    { id: 'ranunculus', name: 'Ranunculus', role: 'support', r: 39, colors: ['#f2a65e', '#f6d8d2', '#e0567a', '#f6e9c6', '#f1c83f', '#b52a3a'],
      season: [1, 2, 3, 4, 5], seasonText: 'Late winter to spring', life: '5–7 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'Soft, hollow stems: use shallow water and change it often.', tip: 'The stems curve by themselves. Let a few wander above the main group.' },
    { id: 'tulip', name: 'Tulip', role: 'support', r: 36, leaves: true, colors: ['#e2506a', '#f3c23f', '#f5e9e6', '#8d4a9b', '#ef8a4e'],
      season: [1, 2, 3, 4, 5], seasonText: 'Winter to spring', life: '5–7 days', pets: ['bad', 'Toxic to cats and dogs, the bulb most of all'],
      care: 'They keep growing in the vase and lean towards light. Use cold, shallow water.', tip: 'Place them a little lower than you want, because they will stretch.' },
    { id: 'carnation', name: 'Carnation', role: 'support', r: 43, colors: ['#f0a3ad', '#c93245', '#f7efe6', '#e8b58f', '#b088c4'],
      season: ALL, seasonText: 'All year', life: '11–17 days', pets: ['bad', 'Mildly toxic to cats and dogs'],
      care: 'Cut between the bumps on the stem, not through them, so it can drink.', tip: 'Cheap and long-lasting, so ideal for practice. Group three together to look like one big ruffled bloom.' },
    { id: 'anemone', name: 'Anemone', role: 'support', r: 43, colors: ['#f6f1f2', '#5c57b8', '#c92c50', '#d98fc0'],
      season: [10, 11, 12, 1, 2, 3, 4, 5], seasonText: 'Autumn to spring', life: '5–7 days', pets: ['bad', 'A buttercup relative: treat it as toxic to cats and dogs'],
      care: 'They open in light and close at night. Keep them cool, in shallow water.', tip: 'The near-black centre adds contrast. Repeat it in two or three places.' },
    { id: 'gerbera', name: 'Gerbera', role: 'support', r: 50, colors: ['#ee6a4b', '#f2b632', '#ec8fae', '#fbf1e4', '#b81f3f'],
      season: ALL, seasonText: 'All year', life: '7–12 days', pets: ['ok', 'Not toxic'],
      care: 'Hairy stems rot in deep water. Keep only a few centimetres in the vase.', tip: 'Bold and graphic. Clear shapes look good in small numbers.' },
    // filler
    { id: 'gyp', name: "Baby's breath", role: 'filler', len: 125, half: 52, colors: ['#fdfdfb', '#f3cfd8', '#cbd6ee'],
      season: ALL, seasonText: 'All year', life: '7–10 days', pets: ['ok', 'Not toxic (ASPCA), though it can still upset a stomach'],
      care: 'Trim and change the water. It also dries well hung upside down.', tip: 'Use it as a soft cloud between flowers, or on its own in a big mass.' },
    { id: 'wax', name: 'Waxflower', role: 'filler', len: 135, half: 56, colors: ['#f2bccb', '#fbf5f0', '#cf6d98'],
      season: [1, 2, 3, 4, 5], seasonText: 'Winter to spring', life: '10–14 days', pets: ['ask', 'Not listed by the ASPCA, so keep it out of reach'],
      care: 'Keep it away from ripening fruit, which makes the little flowers drop.', tip: 'Adds fine texture and a light citrus scent when the leaves are brushed.' },
    { id: 'chamomile', name: 'Chamomile', role: 'filler', len: 138, half: 48, colors: ['#fffdf5', '#f6e7a8'],
      season: [5, 6, 7, 8, 9], seasonText: 'Late spring to summer', life: '5–8 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'Strip the feathery lower leaves, which foul the water quickly.', tip: 'Gives a just-picked meadow look. Let it stand a little above the main flowers.' },
    { id: 'hypericum', name: 'Hypericum berry', role: 'filler', len: 135, half: 45, colors: ['#c8443a', '#e9a487', '#b9c46a', '#f1e4c9'],
      season: [7, 8, 9, 10, 11], seasonText: 'Natural in late summer and autumn; florists often have it all year', life: '10–18 days', pets: ['bad', 'Related to St John\'s wort, which is toxic to cats and dogs'],
      care: 'Remove leaves that blacken. The berries outlast them.', tip: 'Round, shiny berries are a good contrast to soft petals.' },
    // line
    { id: 'delphinium', name: 'Delphinium', role: 'line', len: 218, half: 32, colors: ['#5d7bd0', '#8a6cc7', '#b9d0ee', '#f4f3f1', '#e6a9c6'],
      season: [5, 6, 7, 8, 9], seasonText: 'Late spring to summer', life: '5–10 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'Hollow stems. Recut, then get them into deep water quickly.', tip: 'Draws the eye up. Set the height with these before adding anything else.' },
    { id: 'snapdragon', name: 'Snapdragon', role: 'line', len: 206, half: 28, colors: ['#f3a08c', '#f4cf57', '#f7efe8', '#c9386b', '#b277b6'],
      season: [4, 5, 6, 7, 8, 9], seasonText: 'Spring to early autumn', life: '6–14 days', pets: ['ok', 'Not toxic'],
      care: 'Keep them upright: the tips bend upwards if the stems lie flat.', tip: 'Place at different heights so the spikes do not form a fence.' },
    { id: 'cherry', name: 'Cherry branch', role: 'line', len: 243, half: 50, colors: ['#f5c3d0', '#fcf3f0', '#e88aa6'],
      season: [2, 3, 4], seasonText: 'Late winter to spring', life: '7–14 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'Cut the woody end at a steep angle and split it a little so it can drink.', tip: 'One good branch can be the whole design. Look for its natural curve first.' },
    // greenery
    { id: 'eucalyptus', name: 'Eucalyptus', role: 'green', len: 200, half: 40, colors: ['#93aea0', '#7c9d86', '#a9b8ad'],
      season: ALL, seasonText: 'All year', life: '14–21 days', pets: ['bad', 'Toxic to cats and dogs'],
      care: 'Strip the lower leaves. It dries nicely in the vase.', tip: 'Silvery leaves calm strong colours and flatter pinks.' },
    { id: 'ruscus', name: 'Ruscus', role: 'green', len: 206, half: 38, colors: ['#5c8a4e', '#44703f', '#86a35c'],
      season: ALL, seasonText: 'All year', life: '14–21 days', pets: ['ask', 'Not listed by the ASPCA, so keep it out of reach'],
      care: 'Very tough. Just recut and keep the water clean.', tip: 'The gentle arch makes a good outline for wide shapes.' },
    { id: 'fern', name: 'Leatherleaf fern', role: 'green', len: 190, half: 58, colors: ['#4f7d46', '#6b9454', '#3b6641'],
      season: ALL, seasonText: 'All year', life: '10–14 days', pets: ['ask', 'Not listed by the ASPCA, so keep it out of reach'],
      care: 'Mist it now and then, because dry air curls the tips.', tip: 'A broad, flat base that hides the rim and stems.' },
    { id: 'olive', name: 'Olive branch', role: 'green', len: 190, half: 38, colors: ['#8a9b78', '#748863', '#a3b096'],
      season: ALL, seasonText: 'All year', life: '7–14 days', pets: ['ask', 'Not listed by the ASPCA, so keep it out of reach'],
      care: 'Split the woody stem ends and use warm water for the first drink.', tip: 'Light and airy. It adds movement without taking over.' }
  ];
  /* Pastels come first, so they are the default. The colours above stay available as "bright". */
  const SOFT = {
    rose: ['#f6c3cd', '#fbe1d1', '#fdeebf', '#f9c9ae', '#d9c7ee'],
    peony: ['#f7bfd1', '#fdebe6', '#fbcfbe', '#e6c8ea'],
    sunflower: ['#fbe59a', '#fbd5a4', '#fdf2d2'],
    dahlia: ['#f5bccd', '#fad0ba', '#fceab6', '#d8c5f0', '#fbe6df'],
    hydrangea: ['#b8cdf2', '#d1c2f0', '#f3c6da', '#c9e4cb', '#f3f4e6'],
    lily: ['#fbcfda', '#fdf3ea', '#fcd9bb', '#fceeb6'],
    ranunculus: ['#fbccaa', '#fbd9da', '#fdeebb', '#f5b4c5', '#fbf3e6'],
    tulip: ['#f8bcc9', '#fceaae', '#dac5ee', '#faccb0', '#fbf1ee'],
    carnation: ['#f7c1cc', '#fbd8c2', '#d5c3ec', '#d3eac9', '#fbf2e8'],
    anemone: ['#c9c1f1', '#f6cadd', '#f8f1f4', '#bacdf1'],
    gerbera: ['#fbc3b1', '#fce6a2', '#f8c3d6', '#fdf3e4'],
    gyp: ['#fdfdfb', '#f7d7df', '#d3dcf2', '#e0d5f4'],
    wax: ['#f8cfda', '#fbf5f0', '#e3d0f1'],
    chamomile: ['#fffdf5', '#fbefb8'],
    hypericum: ['#f3bfad', '#f5cdd4', '#d7e0a4', '#f7ecd6'],
    delphinium: ['#b7cbf3', '#cfc1f0', '#f3cadd', '#f4f3f1', '#cbe2f3'],
    snapdragon: ['#fac4b4', '#fbe6a2', '#f7c1d5', '#d8c3ec', '#fbf4ec'],
    cherry: ['#f8d0db', '#fcf3f0', '#f5b8cb'],
    eucalyptus: ['#b0ccbb', '#c3d5cc', '#a3c2a9'],
    ruscus: ['#9cc08d', '#b3d09c'],
    fern: ['#98c08e', '#b0cf9d'],
    olive: ['#b6c7a4', '#c8d3b7']
  };
  const byId = {}; list.forEach(f => {
    f.face = !!f.r; byId[f.id] = f;
    f.soft = SOFT[f.id]; f.bright = f.colors.filter(c => !f.soft.includes(c)); f.colors = [...f.soft, ...f.bright];
  });

  /* Draws a flower once per colour into <defs>, then reuses it. */
  const made = {};
  function use(type, color) {
    const id = `fl-${type}-${color.slice(1)}`;
    if (!made[id]) {
      const d = draw[type](color, id), f = byId[type];
      const hit = f.face ? '' : `<ellipse cy="${-f.len * .55}" rx="${f.half * .75}" ry="${f.len * .45}" fill="#000" fill-opacity="0"/>`;
      made[id] = true;
      document.getElementById('flower-defs').insertAdjacentHTML('beforeend', `${d.defs}<g id="${id}">${hit}${d.body}</g>`);
    }
    return id;
  }

  window.Flowers = { list, byId, use, mix, light, deep, hexToRgb, rgbToHsl, ROLES: { focal: 'Focal', support: 'Supporting', filler: 'Filler', line: 'Line', green: 'Greenery' }, STEM: GREEN };
})();
