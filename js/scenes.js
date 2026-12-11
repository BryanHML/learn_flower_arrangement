/* Scenes: what is behind the vase, and the page colours that go with it.
   art: flat shapes on a 900 x 590 view. {uid} keeps ids unique when several scenes are on the page.
   view: the part of the art used behind the vase; the pale side of the matcha alcove is the page's own left wall.
   theme.wall/ink/line colour the panels; theme.over is for text placed on top of the art. */
(function () {
  'use strict';
  const rnd = n => { const x = Math.sin(n * 127.1) * 43758.5; return x - Math.floor(x); };
  const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const rect = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
  const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const all = fill => rect(0, 0, 900, 590, fill);
  const theme = (wall, ink, line, over = ink) => ({ wall, ink, line, over });
  const PAPER = '#f4f1ea';

  const trunk = ([x, w]) => path(`M${x} 590C${x + 8} 400 ${x - 10} 200 ${x + 12} 0H${x + 12 + w * .7}C${x + w - 6} 220 ${x + w + 8} 420 ${x + w + 6} 590Z`, '#f1e9dc')
    + path(`M${x + w * .3} 330C${x + w} 220 ${x + w + 60} 160 ${x + w + 80} 0H${x + w + 94}C${x + w + 76} 170 ${x + w + 16} 250 ${x + w * .8} 360Z`, '#f1e9dc');
  const cane = (x, i) => rect(x, 0, 26, 590, '#93b081') + seq(5, j => rect(x - 2, j * 128 + 30 + i * 17, 30, 5, '#7c9a6a'));
  const brick = (r, c) => rect(c * 128 - (r % 2 ? 64 : 0) + 3, r * 50 + 3, 122, 44, ['#7d5043', '#855649', '#76493c', '#8a5c4d'][Math.floor(rnd(r * 9 + c + 3) * 4)]);

  const list = [
    { id: 'matcha', name: 'Matcha alcove', view: '330 0 570 590', ledge: '#8f9883', theme: theme('#b7bfac', '#1f271c', '#8f9883'),
      art: all('#a8b09c') + rect(0, 0, 330, 590, '#b7bfac') },
    { id: 'paper', name: 'Paper screen', ledge: '#b99a74', theme: theme('#e6e3d9', '#2a241c', '#b9a88e'),
      art: all('#eceee8') + rect(300, 0, 300, 590, '#f6f7f3') + seq(7, i => rect(i * 150 - 3, 0, 6, 590, '#b9a88e')) + seq(5, i => rect(0, i * 130 + 10, 900, 4, '#b9a88e')) },
    { id: 'moongate', name: 'Moon gate', ledge: '#8b9794', theme: theme('#d5dcd9', '#1c2826', '#a0adaa'),
      art: all('#e6eae8') + '<circle cx="450" cy="300" r="262" fill="#bfd0cb"/><clipPath id="{uid}-gate"><circle cx="450" cy="300" r="262"/></clipPath><g clip-path="url(#{uid}-gate)">'
        + path('M150 470C280 350 360 400 450 430S660 330 760 420V600H150Z', '#9bb3ab') + path('M150 540C300 470 420 500 520 510S700 470 760 490V600H150Z', '#7c978d')
        + '</g><circle cx="450" cy="300" r="262" fill="none" stroke="#a9b5b1" stroke-width="10"/>' },
    { id: 'rain', name: 'Rainy window', ledge: '#66737b', theme: theme('#c6d0d6', '#1b252b', '#93a3ac'),
      art: all('#a9b8c1') + path('M0 420C120 330 220 400 330 370S560 420 660 350S840 380 900 340V590H0Z', '#93a5af')
        + seq(70, i => `<path d="M${Math.round(rnd(i + 1) * 900)} ${Math.round(rnd(i + 99) * 540)}l-7 ${Math.round(24 + rnd(i + 7) * 34)}" stroke="#dbe4e8" stroke-width="2.5" stroke-linecap="round"/>`)
        + rect(206, 0, 14, 590, '#e3e9ec') + rect(680, 0, 14, 590, '#e3e9ec') },
    { id: 'laneway', name: 'Melbourne laneway', ledge: '#495158', theme: theme('#dccbc2', '#2c1c16', '#b0978b', PAPER),
      art: all('#8a6153') + seq(12, r => seq(8, c => brick(r, c))) },
    { id: 'seaside', name: 'Seaside', ledge: '#d3c3a5', theme: theme('#e9e2d3', '#1d2b33', '#c3b491'),
      art: all('#dbe7ec') + rect(0, 360, 900, 230, '#8db2c2') + rect(0, 360, 900, 5, '#b9d0da') + seq(9, i => rect(Math.round(rnd(i + 4) * 780), 400 + i * 20, 90 + Math.round(rnd(i + 40) * 80), 3, '#b3cdd7')) },
    { id: 'bamboo', name: 'Bamboo grove', ledge: '#76845f', theme: theme('#c5d3ba', '#17200f', '#93a883'),
      art: all('#d3dfcb') + seq(9, i => rect(i * 104 + 30, 0, 16, 590, '#bccfb1')) + [40, 190, 268, 640, 742, 856].map(cane).join('') },
    { id: 'shop', name: 'Flower shop', ledge: '#6f4a36', theme: theme('#d5dfd3', '#173a2d', '#9db3a3', PAPER),
      art: all('#173a2d') + seq(9, r => seq(13, c => rect(c * 70 + 2, r * 70 + 2, 66, 66, '#1f4a3a'))) },
    { id: 'hills', name: 'Misty hills', ledge: '#64717a', theme: theme('#d7dddf', '#1b2429', '#a7b3b9'),
      art: all('#e2e7e9') + path('M0 300C110 190 170 170 250 250S420 330 520 220S700 130 900 280V590H0Z', '#cbd4d8') + path('M0 400C140 300 260 330 360 390S600 330 700 340S840 400 900 360V590H0Z', '#adbac1') + path('M0 500C180 420 300 470 460 480S760 420 900 470V590H0Z', '#8d9ca5') },
    { id: 'moon', name: 'Full moon', ledge: '#1b2236', theme: theme('#232c46', '#ece9dc', '#55628a'),
      art: all('#2c3653') + '<circle cx="270" cy="362" r="66" fill="#ece7d3"/>' + path('M0 470C170 380 330 430 470 460S760 390 900 440V590H0Z', '#232c46') },
    { id: 'gum', name: 'Gum trees', ledge: '#86715c', theme: theme('#ecdac6', '#33261a', '#c2a78b'),
      art: all('#e6c9ae') + path('M0 430C200 380 420 420 600 400S820 410 900 390V590H0Z', '#b5a98a') + [[110, 34], [238, 20], [655, 40], [790, 24]].map(trunk).join('') },
    { id: 'piggy', name: 'Piggy’s room', ledge: '#e6a9b5', gingham: true, theme: theme('#f7e0e4', '#45192a', '#dfa6b2'),
      art: all('#f0c6cd') + seq(8, i => rect(i * 120, 0, 60, 590, '#f4d1d7')) },
    // Plain walls. The ids are older than the scenes, so saved arrangements still open with the right wall.
    ...[
      ['sky', 'Powder blue', '#d6e5f5', '#faeee6', '#e6eff9', '#1e2a38', '#a9bfd6'],
      ['lilac', 'Lilac', '#e3dcf5', '#fbf1ea', '#eee9f9', '#2a2340', '#beb2dc'],
      ['blush', 'Blush', '#fadfe3', '#fdf4ec', '#fcebee', '#421d27', '#e0b1ba'],
      ['sage', 'Mint', '#d5ebe0', '#fbf0e6', '#e4f3eb', '#18302a', '#a5c9b7'],
      ['butter', 'Butter', '#fcf0cd', '#f6ddd3', '#fdf6e0', '#362b12', '#dcc88d'],
      ['peach', 'Peach', '#fce0d0', '#fdf5e9', '#fdece2', '#40231a', '#e2b69f'],
      ['plaster', 'Cream', '#f6f1ea', '#e3d6ea', '#fbf8f4', '#2c2732', '#cdc3bb'],
      ['night', 'Night', '#26343a', '#14191c', '#2e3e45', '#e9efee', '#5f747d']
    ].map(([id, name, wall, ledge, panel, ink, line]) => ({ id, name, plain: true, swatch: wall, ledge, theme: theme(panel, ink, line), art: all(wall) }))
  ];
  const byId = Object.fromEntries(list.map(s => [s.id, s]));

  const art = (s, uid) => s.art.replaceAll('{uid}', uid);
  function ledge(s, uid, x, y, w, h) {
    if (!s.gingham) return rect(x, y, w, h, s.ledge);
    return `<pattern id="${uid}-cloth" x="${x}" y="${y}" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#fff"/><path d="M0 0H10V20H0ZM0 0H20V10H0Z" fill="#cd526a" fill-opacity=".5"/><path d="M0 0H10V10H0Z" fill="#cd526a" fill-opacity=".5"/></pattern>` + rect(x, y, w, h, `url(#${uid}-cloth)`);
  }

  window.Scenes = { list, get: id => byId[id] || byId.matcha, art, ledge };
})();
