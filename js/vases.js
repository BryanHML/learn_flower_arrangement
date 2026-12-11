/* Vases. Drawn around x=0 with the base at y=0 and the mouth at y=-h.
   profile: cubic curves down the right side, mirrored for the left. */
(function () {
  'use strict';
  const { light, deep } = Flowers;
  const list = [
    { id: 'bowl', name: 'Fishbowl', glass: true, h: 185, mouth: 66, ry: 11, foot: .9, water: .72, width: 260, profile: [[140, -160, 150, -14, 62, 0]] },
    { id: 'cylinder', name: 'Tall glass', glass: true, h: 250, mouth: 62, ry: 10, foot: .75, water: .7, width: 130, profile: [[62, -170, 58, -80, 58, 0]] },
    { id: 'jug', name: 'Jug', h: 225, mouth: 56, ry: 10, foot: .5, width: 190, colors: ['#f7efe6', '#c3d7ee', '#f8cfc2', '#cbe3d2', '#ddd0f0', '#5f7f96', '#c97b54', '#44584c'], profile: [[44, -190, 48, -170, 72, -130], [98, -84, 88, -20, 56, 0]], handle: true },
    { id: 'bud', name: 'Bud vase', h: 190, mouth: 15, ry: 4, foot: .6, width: 130, colors: ['#c6e0d5', '#f7c9d4', '#fbe8b4', '#cbd8f3', '#f7efe6', '#c4583f', '#34405a'], profile: [[10, -150, 12, -125, 30, -105], [78, -72, 72, -4, 34, 0]] },
    { id: 'compote', name: 'Footed bowl', h: 160, mouth: 122, ry: 17, foot: .2, width: 250, colors: ['#f6ded6', '#d8cdef', '#c8e1d6', '#f7efe6', '#c6d8ef', '#b9664a', '#50665a', '#2f3440'], profile: [[120, -92, 62, -66, 22, -60], [16, -40, 18, -18, 62, 0]] },
    { id: 'tray', name: 'Ikebana dish', h: 52, mouth: 26, pin: 62, rim: 165, ry: 15, foot: .3, width: 330, colors: ['#bcd0e6', '#c8e1d6', '#f6d3cd', '#d8cdef', '#f3ece0', '#39424a', '#8c5a44'], profile: [[162, -22, 150, -4, 120, 0]] },
    { id: 'hand', name: 'Hand-tied', hand: true, h: 250, mouth: 24, ry: 0, foot: 4.2, width: 180, colors: ['#f6bccb', '#d3c5f0', '#c0dfd0', '#c2d6f2', '#fbe6ae', '#f7efe6', '#d9747c', '#6d6ba6'] }
  ];
  const byId = Object.fromEntries(list.map(v => [v.id, v]));
  const rim = v => v.rim || v.mouth;

  function outline(v) {
    const m = rim(v), p = v.profile; let d = `M${-m} ${-v.h}A${m} ${v.ry} 0 0 0 ${m} ${-v.h}`;
    p.forEach(s => d += `C${s[0]} ${s[1]} ${s[2]} ${s[3]} ${s[4]} ${s[5]}`);
    const end = p[p.length - 1]; d += `Q0 ${n(end[4] * .14)} ${-end[4]} 0`;
    for (let i = p.length - 1; i >= 0; i--) { const s = p[i], to = i ? [p[i - 1][4], p[i - 1][5]] : [m, -v.h]; d += `C${-s[2]} ${s[3]} ${-s[0]} ${s[1]} ${-to[0]} ${to[1]}`; }
    return d + 'Z';
  }
  const n = x => +x.toFixed(1);

  function back(v, color) {
    const shadow = `<ellipse cy="4" rx="${n(v.hand ? 120 : Math.max(v.width * .55, 70))}" ry="${v.hand ? 12 : 17}" fill="#1c1a22" opacity=".2"/>`;
    if (v.hand) return shadow;
    const m = rim(v);
    if (v.glass) return shadow + `<ellipse cy="${-v.h}" rx="${m}" ry="${v.ry}" fill="#fff" opacity=".22"/><path d="${outline(v)}" fill="#dfeeee" opacity=".3"/>`;
    let s = '';
    if (v.handle) s = `<path d="M50 -196C134 -206 136 -92 78 -82" fill="none" stroke="${deep(color, .18)}" stroke-width="17" stroke-linecap="round"/><path d="M52 -198C128 -206 130 -96 80 -86" fill="none" stroke="${light(color, .18)}" stroke-width="5" stroke-linecap="round"/>`;
    s += `<ellipse cy="${-v.h}" rx="${m}" ry="${v.ry}" fill="${deep(color, .36)}"/>`;
    if (v.id === 'tray') s += `<ellipse cy="${-v.h + 2}" rx="${m - 7}" ry="${v.ry - 3}" fill="#9fc0c4" opacity=".55"/><ellipse cx="${v.pin}" cy="${-v.h + 3}" rx="33" ry="7" fill="#7d838c"/><ellipse cx="${v.pin}" cy="${-v.h + 1}" rx="31" ry="5.5" fill="#a9afb8"/>`;
    return shadow + s;
  }

  function front(v, color, uid) {
    if (v.hand) {
      const y = -v.h;
      return `<path d="M-27 ${y - 10}Q0 ${y + 2} 27 ${y - 10}L24 ${y + 30}Q0 ${y + 42} -24 ${y + 30}Z" fill="${color}"/><path d="M-27 ${y - 10}Q0 ${y + 2} 27 ${y - 10}L24 ${y + 30}Q0 ${y + 42} -24 ${y + 30}Z" fill="url(#round)"/>`
        + `<path d="M4 ${y + 14}C30 ${y - 14} 62 ${y - 8} 52 ${y + 12}C46 ${y + 26} 20 ${y + 22} 4 ${y + 14}ZM4 ${y + 14}C-18 ${y - 14} -50 ${y - 6} -42 ${y + 14}C-36 ${y + 28} -12 ${y + 22} 4 ${y + 14}Z" fill="${light(color, .16)}" stroke="${deep(color, .3)}" stroke-width="1"/>`
        + `<path d="M0 ${y + 16}C-10 ${y + 50} -26 ${y + 70} -20 ${y + 104}L-8 ${y + 94}C-10 ${y + 66} 2 ${y + 46} 8 ${y + 18}ZM6 ${y + 16}C14 ${y + 44} 34 ${y + 62} 30 ${y + 90}L18 ${y + 84}C18 ${y + 64} 4 ${y + 44} 0 ${y + 18}Z" fill="${deep(color, .08)}" stroke="${deep(color, .3)}" stroke-width="1"/><ellipse cx="4" cy="${y + 14}" rx="9" ry="8" fill="${color}" stroke="${deep(color, .3)}"/>`;
    }
    const d = outline(v), m = rim(v);
    if (v.glass) {
      const wy = -v.h * v.water;
      return `<clipPath id="${uid}"><path d="${d}"/></clipPath><g clip-path="url(#${uid})"><rect x="-160" y="${wy}" width="320" height="${-wy + 10}" fill="#a9ced2" opacity=".3"/><ellipse cy="${wy}" rx="${v.id === 'bowl' ? 122 : m}" ry="9" fill="#e9f6f5" opacity=".5"/></g>`
        + `<path d="${d}" fill="url(#glass)" stroke="#fff" stroke-opacity=".75" stroke-width="2"/><path d="M${-m} ${-v.h}A${m} ${v.ry} 0 0 0 ${m} ${-v.h}" fill="none" stroke="#fff" stroke-width="3" stroke-opacity=".85"/>`;
    }
    return `<path d="${d}" fill="${color}"/><path d="${d}" fill="url(#round)"/><path d="${d}" fill="url(#glow)" opacity=".6"/><path d="M${-m} ${-v.h}A${m} ${v.ry} 0 0 0 ${m} ${-v.h}" fill="none" stroke="${light(color, .4)}" stroke-width="3"/>`;
  }

  const walls = [
    { id: 'sky', name: 'Powder blue', wall: '#d6e5f5', table: '#faeee6' },
    { id: 'lilac', name: 'Lilac', wall: '#e3dcf5', table: '#fbf1ea' },
    { id: 'blush', name: 'Blush', wall: '#fadfe3', table: '#fdf4ec' },
    { id: 'sage', name: 'Mint', wall: '#d5ebe0', table: '#fbf0e6' },
    { id: 'butter', name: 'Butter', wall: '#fcf0cd', table: '#f6ddd3' },
    { id: 'peach', name: 'Peach', wall: '#fce0d0', table: '#fdf5e9' },
    { id: 'plaster', name: 'Cream', wall: '#f6f1ea', table: '#e3d6ea' },
    { id: 'night', name: 'Night', wall: '#26343a', table: '#14191c' }
  ];
  /* One-click pastel mixes. Each flower moves to its own closest shade, so colours stay believable. */
  const mixes = [
    { id: 'sorbet', name: 'Sorbet', colors: ['#f7bfd1', '#f9c9ae', '#fdeebf'], vase: '#f7efe6', wall: 'sky' },
    { id: 'hydrangea', name: 'Hydrangea', colors: ['#b8cdf2', '#d5c5ee', '#f8f1f4'], vase: '#f7efe6', wall: 'blush' },
    { id: 'lemon', name: 'Lemon and lilac', colors: ['#fceaae', '#d9c7ee', '#fbf3e6'], vase: '#d8cdef', wall: 'sage' },
    { id: 'blush', name: 'Blush and cream', colors: ['#f7c1cc', '#fbe1d8', '#fbf3ea'], vase: '#f7c9d4', wall: 'lilac' },
    { id: 'peach', name: 'Peach and mint', colors: ['#fbccaa', '#fbe1d1', '#d3eac9'], vase: '#c8e1d6', wall: 'butter' }
  ];
  window.Vases = { list, byId, back, front, walls, mixes };
})();
