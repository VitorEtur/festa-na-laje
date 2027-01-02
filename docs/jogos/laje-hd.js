'use strict';
// DEMO da sala de espera com cenário detalhado (480x270: quatro vezes mais pixels que a antiga).
// Liga e desliga em "extras" no celular de quem manda. Os bonecos, os lugares e as falas continuam em laje.js.
const LAJEHD = {
  INK: '#1d1430', pronto: {}, fundo: null, chave: '',
  // ---------- pincéis de pixel: nada de borda borrada ----------
  kit(s) {
    const R = (q, x, y, w, h) => { s.fillStyle = q; s.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const O = (q, x, y, rx, ry = rx) => { s.fillStyle = q; for (let i = -ry; i <= ry; i++) { const w = Math.round(rx * Math.sqrt(1 - (i / (ry + .5)) ** 2)); s.fillRect(Math.round(x) - w, Math.round(y) + i, w * 2 + 1, 1); } };
    const F = (q, pts) => { // polígono cheio
      s.fillStyle = q; const ys = pts.map((p) => p[1]), a = Math.floor(Math.min(...ys)), b = Math.ceil(Math.max(...ys));
      for (let y = a; y < b; y++) { const c = y + .5, xs = []; pts.forEach(([x0, y0], i) => { const [x1, y1] = pts[(i + 1) % pts.length]; if ((y0 <= c) !== (y1 <= c)) xs.push(x0 + (c - y0) / (y1 - y0) * (x1 - x0)); }); xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) { const l = Math.round(xs[i]), r = Math.round(xs[i + 1]); if (r > l) s.fillRect(l, y, r - l, 1); } }
    };
    const L = (q, x0, y0, x1, y1, w = 1) => { s.fillStyle = q; const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) s.fillRect(Math.round(x0 + (x1 - x0) * i / n - (w - 1) / 2), Math.round(y0 + (y1 - y0) * i / n - (w - 1) / 2), w, w); };
    return { s, R, O, F, L };
  },
  // Peça pronta com contorno escuro em volta, como os bonecos.
  peca(nome, w, h, f) {
    if (this.pronto[nome]) return this.pronto[nome]; const tela = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, a = tela(), o = tela(), t = o.getContext('2d'); f(this.kit(a.getContext('2d')));
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.drawImage(a, x, y); t.globalCompositeOperation = 'source-in'; t.fillStyle = this.INK; t.fillRect(0, 0, w, h); t.globalCompositeOperation = 'source-over'; t.drawImage(a, 0, 0); return this.pronto[nome] = o;
  },
  // ---------- móveis ----------
  // Cadeira de plástico de bar, com encosto vazado, braço e pé. Desenhada virada para a direita.
  cadeira() { return this.peca('cadeira', 58, 76, ({ R, F, L }) => {
    const A = '#ffd23f', B = '#ffe88a', C = '#e0a021', D = '#b9791a';
    F(D, [[11, 46], [15, 46], [10, 71], [6, 71]]); F(D, [[37, 44], [41, 44], [45, 67], [41, 67]]); // pés de trás
    F(C, [[7, 8], [12, 4], [31, 2], [36, 6], [38, 41], [13, 46]]); F(A, [[9, 9], [13, 6], [30, 4], [34, 7], [36, 40], [14, 44]]); // encosto
    F(B, [[11, 10], [14, 7], [30, 5], [33, 8], [33, 11], [12, 14]]);
    for (let i = 0; i < 4; i++) { const x = 14 + i * 5; F('#1d1430', [[x, 19 - i * .5], [x + 3, 18.6 - i * .5], [x + 4, 37 - i * .6], [x + 1.5, 37.4 - i * .6]]); F(C, [[x + 3, 19 - i * .5], [x + 4, 19 - i * .5], [x + 5, 37 - i * .6], [x + 4, 37 - i * .6]]); } // vãos
    F(C, [[13, 44], [38, 40], [53, 48], [25, 54]]); F(A, [[14, 43], [38, 39], [52, 46], [25, 52]]); F(B, [[18, 43], [37, 40], [43, 43], [22, 47]]); F(D, [[25, 53], [53, 47], [53, 51], [25, 57]]); R(C, 27, 54, 24, 1); // assento
    F(A, [[24, 55], [29, 55], [26, 75], [22, 75]]); F(C, [[28, 55], [30, 55], [27, 75], [26, 75]]); F(A, [[47, 50], [52, 49], [54, 70], [50, 70]]); F(C, [[51, 49], [53, 49], [55, 70], [54, 70]]); // pés da frente
    L(C, 11, 26, 25, 31, 3); L(A, 11, 25, 26, 29, 3); L(B, 12, 24, 26, 28, 1); L(C, 26, 30, 27, 50, 3); L(A, 26, 30, 26, 50, 2); // braço
    R('#d8323f', 16, 8, 15, 6); R('#fff3df', 18, 10, 2, 2); R('#fff3df', 21, 10, 3, 2); R('#fff3df', 25, 9, 4, 2);
  }); },
  // Mesa dobrável de metal com cerveja na camisinha, copos americanos e porção.
  mesa() { return this.peca('mesa', 66, 62, ({ R, O, F, L }) => {
    L('#8e97ab', 17, 30, 45, 59, 2); L('#c6cede', 48, 30, 20, 59, 2); L('#c6cede', 12, 30, 15, 56, 2); L('#8e97ab', 54, 30, 51, 56, 2); R('#8e97ab', 19, 50, 28, 2);
    F('#b9791a', [[4, 27], [62, 27], [60, 34], [6, 34]]); F('#ffd23f', [[10, 19], [56, 19], [63, 27], [3, 27]]); F('#ffe88a', [[12, 20], [54, 20], [56, 22], [10, 22]]); R('#e0a021', 4, 27, 58, 2); R('#d8323f', 24, 29, 18, 4); R('#fff3df', 27, 30, 3, 2); R('#fff3df', 32, 30, 4, 2); R('#fff3df', 38, 30, 2, 2);
    R('#5a3216', 20, 3, 4, 5); R('#ffd23f', 20, 2, 4, 2); F('#7a4520', [[20, 7], [24, 7], [27, 11], [27, 13], [17, 13], [17, 11]]); R('#e9eef8', 16, 12, 12, 12); R('#ff5a4e', 16, 14, 12, 3); R('#3f8fe0', 16, 19, 12, 2); R('#ffffff', 17, 12, 2, 12); R('#aab4ca', 26, 12, 2, 12); // garrafa
    for (const x of [33, 8]) { F('#dff2fb', [[x, 14], [x + 7, 14], [x + 6, 24], [x + 1, 24]]); F('#ffb52e', [[x + 1, 17], [x + 6, 17], [x + 5.6, 23], [x + 1.4, 23]]); R('#ffffff', x + 1, 15, 5, 2); R('#ffdf8a', x + 2, 18, 1, 4); }
    O('#cfd6e6', 49, 23, 8, 2); O('#ffffff', 49, 22, 7, 2); for (const [x, y, q] of [[44, 20, '#c96f2c'], [48, 19, '#e0913f'], [52, 20, '#c96f2c'], [46, 18, '#e0913f'], [50, 17, '#b85d22']]) { R(q, x, y, 4, 3); R('#f2b566', x, y, 2, 1); } R('#58d05a', 54, 18, 2, 2);
  }); },
  // Churrasqueira de alvenaria com chaminé.
  churras() { return this.peca('churras', 84, 118, ({ R, F, O }) => {
    const tij = (x, y, w, h) => { R('#7a3540', x, y, w, h); for (let l = 0; l * 5 < h; l++) for (let a = -(l % 2) * 5; a < w; a += 10) { const u = Math.max(0, a), v = Math.min(w, a + 9); if (v > u) { const q = ['#c05a44', '#b24d3c', '#cb6a4e', '#a84838'][(l * 7 + a * 3 + 60) % 4]; R(q, x + u, y + l * 5, v - u, Math.min(4, h - l * 5)); R('rgba(255,255,255,.13)', x + u, y + l * 5, v - u, 1); } } };
    tij(27, 2, 28, 32); R('#d8cbb8', 24, 1, 34, 4); R('#b3a593', 24, 4, 34, 2); F('#7a3540', [[27, 33], [55, 33], [74, 50], [8, 50]]); for (let i = 0; i < 4; i++) F(i % 2 ? '#b24d3c' : '#c05a44', [[26 - i * 4.6, 34 + i * 4], [56 + i * 4.6, 34 + i * 4], [60 + i * 4.6, 37 + i * 4], [22 - i * 4.6, 37 + i * 4]]);
    tij(6, 50, 70, 65); R('#d8cbb8', 2, 77, 78, 6); R('#efe4d4', 2, 77, 78, 2); R('#a69885', 2, 82, 78, 2);
    R('#1a1022', 13, 53, 56, 24); R('#2b1a2c', 15, 53, 52, 4); R('#1a1022', 20, 90, 42, 25); R('#2b1a2c', 22, 90, 38, 3); // fornalha e vão da lenha
    for (let i = 0; i < 4; i++) { O('#7d5230', 27 + i * 9, 110, 4, 4); O('#c08a52', 27 + i * 9, 110, 2, 2); } for (let i = 0; i < 3; i++) { O('#6d4528', 31 + i * 9, 103, 4, 4); O('#b07c48', 31 + i * 9, 103, 2, 2); }
  }); },
  // Isopor de gelo com latinhas.
  isopor() { return this.peca('isopor', 42, 36, ({ R, F }) => {
    for (const [x, q, k] of [[9, '#ff5a4e', '#b52b3a'], [17, '#58d05a', '#2f8a44'], [26, '#4fb4ff', '#2b6fb5']]) { R(q, x, 4, 6, 9); R(k, x + 4, 4, 2, 9); R('#dfe5f0', x, 3, 6, 2); } for (let i = 0; i < 7; i++) R(i % 2 ? '#e6f7ff' : '#b8e4f7', 5 + i * 4, 10 - i % 2, 4, 4);
    R('#f4f7fb', 3, 13, 34, 20); R('#ffffff', 3, 13, 34, 3); R('#cbd5e4', 3, 29, 34, 4); R('#cbd5e4', 33, 13, 4, 20); R('#3f8fe0', 3, 20, 30, 4); R('#8cc6ff', 3, 20, 30, 1); for (const [x, y] of [[8, 18], [20, 27], [27, 17], [13, 26]]) R('#dde5ef', x, y, 1, 1);
  }); },
  caixaDagua() { return this.peca('agua', 66, 70, ({ R, F, O }) => {
    for (const x of [8, 50]) { R('#8a8296', x, 44, 7, 25); R('#a79fb3', x, 44, 2, 25); } R('#bdb4c6', 3, 40, 60, 5); R('#8a8296', 3, 44, 60, 2);
    F('#2b6fc4', [[9, 14], [57, 14], [52, 40], [14, 40]]); F('#3f8fe8', [[9, 14], [48, 14], [44, 40], [14, 40]]); F('#6fb2f7', [[12, 15], [20, 15], [22, 39], [16, 39]]); for (const y of [20, 27, 34]) R('#2b6fc4', 12, y, 42, 1); R('#1f56a0', 6, 11, 54, 4); R('#4f9df0', 6, 10, 54, 2); O('#3f8fe8', 33, 8, 22, 3); O('#6fb2f7', 31, 6, 14, 2); R('#fff3df', 26, 23, 14, 7); R('#2b6fc4', 28, 25, 10, 1); R('#2b6fc4', 28, 27, 7, 1); R('#e8ecf5', 59, 22, 2, 47); R('#aab4ca', 54, 21, 7, 2);
  }); },
  vaso() { return this.peca('vaso', 34, 44, ({ R, F, L }) => {
    for (const [a, b, c, d] of [[16, 28, 3, 12], [16, 28, 9, 4], [17, 28, 17, 1], [18, 28, 25, 5], [18, 28, 31, 13], [16, 28, 5, 21], [18, 28, 29, 21]]) { L('#2f8a44', a, b, c, d, 3); L('#58c05a', a, b - 1, c, d - 1, 1); } for (const [x, y] of [[8, 4], [25, 6], [17, 2]]) { R('#ff6fa8', x - 1, y - 1, 4, 4); R('#ffd23f', x, y, 2, 2); }
    F('#e9e2d2', [[8, 27], [26, 27], [25, 43], [9, 43]]); R('#c4baa4', 21, 27, 4, 16); R('#4fa8d8', 9, 32, 16, 6); R('#2f7fae', 21, 32, 4, 6); R('#aab4ca', 7, 26, 20, 2); // lata de tinta virou vaso
  }); },
  // Caixa de som grande: o alto-falante pulsa por cima, em "som".
  paredao() { return this.peca('paredao', 64, 78, ({ R, O, L }) => {
    R('#2c2344', 2, 2, 60, 74); R('#3b3060', 2, 2, 56, 72); R('#54478a', 2, 2, 56, 2); R('#241b3a', 58, 2, 4, 74); for (let y = 8; y < 74; y += 3) R('rgba(0,0,0,.16)', 4, y, 52, 1); for (const [x, y] of [[4, 6], [54, 6], [4, 70], [54, 70]]) { R('#9aa2ba', x, y, 2, 2); } R('#1a1228', 8, 6, 44, 8);
  }); },
  flamingo() { return this.peca('flamingo', 44, 46, ({ O, L, R }) => { O('#e0568c', 22, 36, 18, 7); O('#ff7fb0', 21, 34, 17, 7); O('#ffa9cb', 17, 31, 9, 2); O('#4fc3f0', 22, 33, 8, 2); L('#ff7fb0', 34, 32, 36, 18, 5); L('#ff7fb0', 36, 18, 31, 9, 5); L('#ffa9cb', 33, 30, 35, 18, 1); O('#ff7fb0', 29, 9, 5, 4); R('#fff3df', 21, 9, 4, 3); R('#1d1430', 19, 11, 4, 3); R('#1d1430', 28, 7, 2, 2); }); },

  // ---------- fundo fixo ----------
  monta() {
    const { hora, favela, muro } = LAJE.cena, c = this.fundo = document.createElement('canvas'); c.width = 480; c.height = 270; const k = this.kit(c.getContext('2d')), { s, R, O, F, L } = k; let v = 91 + hora * 7 + muro; const rnd = () => (v = (v * 16807) % 2147483647) / 2147483647; rnd();
    // Céu em faixas pontilhadas: entardecer, noite e manhã.
    const ceu = [['#33205c', '#5a2c68', '#8f3d68', '#c9505c', '#ec7a4c', '#ffb25a'], ['#0b0d28', '#101536', '#171d48', '#20295c', '#2b366f', '#38467f'], ['#3f9ade', '#5eb0e6', '#82c6ee', '#a6d9f2', '#c9e9f4', '#e6f4ee']][hora];
    ceu.forEach((q, i) => { R(q, 0, i * 26, 480, 200); if (i) for (let y = 0; y < 8; y++) for (let x = (y % 2) * 2; x < 480; x += y < 4 ? 8 : 4) R(q, x + (y & 2 ? 2 : 0), i * 26 - 8 + y, y < 4 ? 1 : 2, 1); });
    if (hora === 1) { for (let i = 0; i < 110; i++) { const x = rnd() * 480 | 0, y = rnd() * 110 | 0; R(i % 5 ? '#7f8ad0' : '#ffffff', x, y, 1, 1); if (i % 19 === 0) { R('#c9d2ff', x - 1, y, 3, 1); R('#c9d2ff', x, y - 1, 1, 3); } } O('rgba(232,236,255,.10)', 262, 46, 24); O('#e8ecff', 262, 46, 14); O('#cbd2ee', 258, 42, 3); O('#cbd2ee', 268, 50, 4, 3); O('#cbd2ee', 257, 53, 2); }
    else { const [x, y, q, h] = hora ? [262, 38, '#fff6c8', 'rgba(255,246,200,.25)'] : [254, 92, '#ffe3a0', 'rgba(255,214,130,.22)']; O(h, x, y, 30); O(h, x, y, 23); O(q, x, y, 16); }
    for (let i = 0; i < 6; i++) { const x = rnd() * 480, y = 14 + rnd() * 62, w = 16 + rnd() * 26, [a, b] = [['#d9667a', '#f59a78'], ['#1c2450', '#27316a'], ['#dcf0fa', '#ffffff']][hora]; for (const [dx, dy, r] of [[-w * .55, 3, .34], [0, 0, .5], [w * .5, 2, .38]]) { O(a, x + dx, y + dy + 2, w * r, w * r * .42); O(b, x + dx, y + dy, w * r, w * r * .38); } R(a, x - w * .9, y + 5, w * 1.7, 2); }
    // Morros: o de trás com pedra e mato.
    const m1 = ['#7a3a6a', '#1a2050', '#7fb6a8'][hora], m2 = ['#5d2c5c', '#141a42', '#5b9c84'][hora]; for (let x = 0; x < 480; x++) { const a = 104 - 46 * Math.exp(-(((x - 300) / 34) ** 2)) - 34 * Math.exp(-(((x - 352) / 46) ** 2)) - 20 * Math.exp(-(((x - 70) / 80) ** 2)); R(m1, x, a, 1, 80); if (x % 3 === 0) R('rgba(255,255,255,.10)', x, a, 2, 1); const b = 122 - Math.sin(x / 60 + 1) * 12 - Math.sin(x / 19) * 3; R(m2, x, b, 1, 60); }
    if (favela) this.casas(k, rnd, hora); else this.predios(k, rnd, hora);
    R(['rgba(70,30,80,.20)', 'rgba(12,12,42,.26)', 'rgba(210,232,240,.24)'][hora], 0, 0, 480, 148);
    this.muro(k, rnd, hora, muro); this.chao(k, rnd, hora);
  },
  casas({ R, L, F }, rnd, hora) {
    const cor = [['#b5585c', '#d37a58', '#96496c', '#e39a62', '#6a6198', '#c9a06a'], ['#3d3a70', '#4b3f74', '#32406f', '#5a4470', '#38356a', '#5c5060'], ['#ec936c', '#f4c552', '#70bccf', '#ea8492', '#9dc87e', '#eee2c8']][hora], luz = ['#ffd98a', '#ffdf6b', '#7fb0c8'][hora], tij = ['#a9523f', '#54324c', '#c8694c'][hora];
    for (let f = 0; f < 6; f++) for (let x = -10 - rnd() * 16; x < 480;) {
      const w = 30 + rnd() * 22 | 0, X = x | 0, morro = Math.abs(X + w / 2 - 262) / 262, y = 70 + f * 17 - morro * 42 + (1 - morro) * 18 + rnd() * 9 | 0; x += w + rnd() * 3; if (y > 142) continue;
      const cru = rnd() < .28, q = cru ? tij : cor[rnd() * cor.length | 0], h = 150 - y; R('#1d1430', X - 1, y - 1, w + 2, h); R(q, X, y, w, h); if (cru) for (let b = 3; b < 34; b += 4) { R('rgba(29,20,48,.20)', X, y + b, w, 1); for (let a = b % 8 ? 2 : 6; a < w; a += 8) R('rgba(29,20,48,.20)', X + a, y + b - 3, 1, 3); }
      R('rgba(20,10,40,.24)', X + w - 6, y, 6, h); R('#d9cfc4', X - 1, y - 1, w + 2, 2); R('rgba(29,20,48,.3)', X, y + 1, w, 1);
      for (let l = 0; l < 2; l++) for (let i = 5; i < w - 10; i += 12) { const wy = y + 6 + l * 17, r = rnd(); if (r < .14) continue; const on = rnd() < .55; R('#1d1430', X + i - 1, wy - 1, 9, 10); R(r > .86 ? '#6b4430' : on ? luz : '#2b2350', X + i, wy, 7, r > .86 ? 12 : 8); if (r <= .86) { R('#e8dccb', X + i - 1, wy + 8, 9, 1); R('#1d1430', X + i + 3, wy, 1, 8); if (on) R('rgba(255,255,255,.5)', X + i, wy, 2, 2); if (rnd() < .25) { R('#cfd6e6', X + i, wy + 10, 7, 4); R('#8e97ab', X + i + 1, wy + 11, 4, 2); } } }
      const e = rnd(); // o que tem em cima de cada laje
      if (e < .24) { R('#1d1430', X + 4, y - 13, 15, 12); R('#3f8fe0', X + 5, y - 11, 13, 10); R('#8cc6ff', X + 5, y - 11, 3, 10); R('#2b6fb5', X + 4, y - 13, 15, 2); }
      else if (e < .4) { const a = X + (w >> 1); R('#1d1430', a, y - 15, 1, 14); R('#cfd6e6', a - 5, y - 13, 5, 6); R('#8e97ab', a - 4, y - 12, 2, 4); R('#1d1430', a - 4, y - 16, 9, 1); R('#1d1430', a - 2, y - 18, 6, 1); }
      else if (e < .6) { R('#6b4a4a', X + 2, y - 14, 1, 13); R('#6b4a4a', X + w - 3, y - 14, 1, 13); R('#e8e0ee', X + 2, y - 13, w - 4, 1); for (let i = 5; i < w - 9; i += 8) { const r = ['#ff5a4e', '#fff3df', '#58d05a', '#ffd23f', '#4fb4ff'][rnd() * 5 | 0]; R(r, X + i, y - 12, 6, 7); R('rgba(0,0,0,.18)', X + i + 4, y - 12, 2, 7); if (r === '#ffd23f') R('#2f8a44', X + i, y - 12, 6, 1); } }
      else if (e < .76) for (const a of [2, w >> 1, w - 4]) { R('#7d5a50', X + a, y - 9, 1, 8); R('#7d5a50', X + a + 2, y - 7, 1, 6); }
      else if (e < .86) { R('#1d1430', X + 2, y - 11, w - 4, 2); R('#a7a0b4', X + 2, y - 10, w - 4, 1); R('#7d5a50', X + 3, y - 9, 1, 8); R('#7d5a50', X + w - 4, y - 9, 1, 8); }
    }
    for (let i = 0; i < 4; i++) { const y = 62 + i * 11; for (let x = 0; x < 480; x++) if (x % 1 === 0) R('rgba(20,12,36,.55)', x, y + Math.sin((x + i * 60) / 76 * Math.PI) ** 2 * 7, 1, 1); } // gato de luz
  },
  predios({ R, O }, rnd, hora) {
    const a = [['#6a3566', '#7a3c68', '#8a4468'], ['#1b2150', '#20275c', '#171c46'], ['#8fb4c8', '#9cc0cf', '#84a8c0']][hora], b = [['#4a2350', '#552858', '#401f4a'], ['#10143a', '#141a44', '#0d1030'], ['#6d93ac', '#7aa0b6', '#64899f']][hora], luz = ['#ffc65c', '#ffd23f', '#d9eef6'][hora];
    for (const [cs, base, al] of [[a, 84, 40], [b, 106, 30]]) for (let x = -6; x < 480;) { const w = 16 + rnd() * 20 | 0, y = base - rnd() * al | 0, q = cs[rnd() * 3 | 0]; R(q, x, y, w, 150 - y); R('rgba(255,255,255,.12)', x, y, 2, 150 - y); R('rgba(0,0,0,.16)', x + w - 4, y, 4, 150 - y); for (let j = y + 5; j < 144; j += 6) for (let i = 4; i < w - 5; i += 5) if (rnd() < .42) R(luz, x + i, j, 2, 3); if (rnd() < .3) { R(q, x + (w >> 1), y - 9, 1, 9); R('#ff5a4e', x + (w >> 1), y - 10, 1, 1); } x += w + rnd() * 3; }
    for (let i = 0; i < 26; i++) O(['#4b2a50', '#123040', '#3f8a5e'][hora], rnd() * 480, 142 + rnd() * 6, 8 + rnd() * 8, 6);
  },
  muro({ R, F, O, L }, rnd, hora, tipo) {
    const T = 148, B = 172; R('#1d1430', 0, T - 9, 480, 1); R('#efe4d4', 0, T - 8, 480, 4); R('#cdbfae', 0, T - 4, 480, 3); R('#9a8c84', 0, T - 1, 480, 1); for (let x = 9; x < 480; x += 64) R('rgba(29,20,48,.25)', x, T - 8, 1, 7);
    const tijolo = (x0, y0, w, h) => { for (let y = 0, l = 0; y < h; y += 6, l++) for (let x = -(l % 2) * 7; x < w; x += 14) { const a = Math.max(0, x), b = Math.min(w, x + 13); if (b > a) { R(['#b9533f', '#a94737', '#c4624a', '#b04c3a'][rnd() * 4 | 0], x0 + a, y0 + y, b - a, Math.min(5, h - y)); R('rgba(255,255,255,.14)', x0 + a, y0 + y, b - a, 1); } } };
    R('#7a3540', 0, T, 480, B - T + 3);
    if (tipo === 0) { tijolo(0, T, 480, B - T + 2); for (const [x, w] of [[120, 46], [330, 62]]) { F('#d8cbb8', [[x, T], [x + w, T], [x + w - 7, T + 9], [x + w - 16, T + 8], [x + w - 22, T + 17], [x + 12, T + 14], [x + 5, T + 9]]); F('#c4b6a2', [[x + 12, T + 12], [x + w - 22, T + 15], [x + w - 22, T + 17], [x + 12, T + 14]]); } }
    else if (tipo === 1) {
      R('#2f9aa0', 0, T, 480, 26); R('#3fb0b4', 0, T, 480, 2); R('#26808a', 0, B - 5, 480, 7); for (let i = 0; i < 60; i++) R('rgba(255,255,255,.10)', rnd() * 480, T + 3 + rnd() * 18, 2 + rnd() * 6, 1); for (let x = 12; x < 480; x += 84) { const w = 18 + rnd() * 14 | 0; tijolo(x, T + 5, w, 11); R('#26808a', x - 1, T + 4, w + 2, 1); R('#1f6c76', x + w, T + 5, 1, 11); }
      const letra = { L: ['x..', 'x..', 'x..', 'x..', 'xxx'], A: ['.x.', 'x.x', 'xxx', 'x.x', 'x.x'], J: ['..x', '..x', '..x', 'x.x', '.x.'], E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'] };
      for (const e of [2, 1, 0]) [...'LAJE'].forEach((l, i) => letra[l].forEach((f, y) => [...f].forEach((p, x) => { if (p === 'x') { const X = 364 + i * 20 + x * 5, Y = T + 1 + y * 4; if (e) R(e === 2 ? '#1d1430' : '#fff3df', X - e, Y - e, 5 + e * 2, 4 + e * 2); else { R(['#ffd23f', '#ff86c3', '#7dff8a', '#4fb4ff'][i], X, Y, 5, 4); if (y < 2) R('rgba(255,255,255,.35)', X, Y, 5, 1); } } }))); // pichação
    } else for (let y = T, l = 0; y < B; y += 12, l++) for (let x = 0; x < 480; x += 12) { R('#a9bccb', x, y, 12, 12); R('#f2f8fc', x, y, 11, 11); R('#3f7fd6', x + 5, y + 1, 1, 9); R('#3f7fd6', x + 1, y + 5, 9, 1); O('#3f7fd6', x + 5, y + 5, 2, 2); R('#ffd23f', x + 5, y + 5, 1, 1); for (const [a, b] of [[1, 1], [9, 1], [1, 9], [9, 9]]) R('#7fb0e8', x + a, y + b, 1, 1); if (rnd() < .07) { R('#c9c2b6', x, y, 11, 11); R('#b3aa9c', x + 2, y + 3, 6, 4); } }
    if (hora === 1) R('rgba(14,14,46,.34)', 0, T - 8, 480, 34);
  },
  chao({ R, O, F, L }, rnd, hora) {
    const [A, B, C, D] = [['#8a7088', '#7c637b', '#9b8096', '#5f4b64'], ['#504a70', '#474166', '#5d5780', '#332e50'], ['#b3a2a4', '#a69598', '#c4b4b3', '#847478']][hora], Y = 172; R(A, 0, Y, 480, 98);
    // Cerâmica em perspectiva.
    const ys = [0, 7, 16, 27, 40, 56, 76, 99]; for (let l = 0; l < 7; l++) { const y0 = Y + ys[l], y1 = Y + ys[l + 1], px = (i, y) => 240 + (i - 9) * 40 * (1 + (y - Y) / 96); for (let i = -4; i < 22; i++) { const r = rnd(); if (r < .5) F(r < .3 ? B : C, [[px(i, y0), y0], [px(i + 1, y0), y0], [px(i + 1, y1), y1], [px(i, y1), y1]]); L(D, px(i, y0), y0, px(i, y1), y1 - 1, 1); } R(D, 0, y0, 480, 1); R('rgba(255,255,255,.09)', 0, y0 + 1, 480, 1); }
    for (let i = 0; i < 90; i++) R(rnd() < .5 ? 'rgba(29,20,48,.14)' : 'rgba(255,255,255,.10)', rnd() * 480, Y + 4 + rnd() * 92, 1 + rnd() * 3, 1);
    for (const [x, y] of [[206, 196], [300, 246], [118, 262]]) { let a = x, b = y; for (let i = 0; i < 9; i++) { const c = a + 2 + rnd() * 5, d = b + (rnd() - .5) * 6; L('rgba(29,20,48,.35)', a, b, c, d); a = c; b = d; } } // trincas
    R('rgba(20,12,36,.42)', 0, Y, 480, 4); R('rgba(20,12,36,.18)', 0, Y + 4, 480, 4);
    O('rgba(120,200,235,.35)', 330, 244, 26, 5); O('rgba(200,238,250,.4)', 324, 242, 12, 1); O('rgba(120,200,235,.35)', 470, 258, 16, 4); // respingo da piscina
    O('#1d1430', 240, 256, 9, 3); O('#8e97ab', 240, 256, 7, 2); for (let i = -4; i < 5; i += 3) R('#1d1430', 240 + i, 254, 1, 5); // ralo
    for (const [x, y] of [[92, 250], [214, 262], [20, 262]]) { R('#1d1430', x - 1, y - 1, 5, 4); R(x === 92 ? '#ffd23f' : '#d8323f', x, y, 3, 2); } // tampinhas
  },

  // ---------- o que se mexe ----------
  sombra(x, y, rx, ry) { LAJE.oval('rgba(20,12,36,.34)', x, y, rx, ry); },
  poe(im, x, y, vira = false) { x = Math.round(x - im.width / 2); y = Math.round(y - im.height + 1); if (!vira) return g.drawImage(im, x, y); g.save(); g.translate(x + im.width, y); g.scale(-1, 1); g.drawImage(im, 0, 0); g.restore(); },
  fogo(x, y) { // churrasqueira acesa
    const R = LAJE.R, t = clock; this.sombra(x + 2, y, 42, 5); this.poe(this.churras(), x, y); const X = x - 29, Y = y - 64; // dentro da fornalha
    for (let i = 0; i < 18; i++) { const k = Math.floor(t * 6 + i * 2.7) % 4; R(['#ff5a2e', '#ff8a2e', '#c93a24', '#ffd23f'][k], X + i * 3, Y + 18 + i % 2, 3, 3); } for (let i = 0; i < 9; i++) { const h = 4 + Math.round(Math.abs(Math.sin(t * 7 + i * 1.9)) * 6); R('#ff8a2e', X + 2 + i * 6, Y + 18 - h, 3, h); R('#ffe27a', X + 3 + i * 6, Y + 19 - (h >> 1), 1, h >> 1); }
    R('#8e97ab', X - 1, Y + 8, 56, 1); R('#dfe5f0', X - 1, Y + 7, 56, 1);
    for (let i = 0; i < 4; i++) { const a = X + 3 + i * 9; R('#1d1430', a - 1, Y + 1, 8, 7); R(['#a8452c', '#8f3b22', '#c25a34', '#a8452c'][i], a, Y + 2, 6, 5); R('#e08a5a', a, Y + 2, 6, 1); R('#5a2416', a + 1, Y + 4, 1, 3); R('#5a2416', a + 4, Y + 4, 1, 3); } for (let i = 0; i < 2; i++) { R('#1d1430', X + 38, Y + 1 + i * 4, 15, 4); R('#c8502f', X + 39, Y + 2 + i * 4, 13, 2); R('#f09a6a', X + 40, Y + 2 + i * 4, 5, 1); } // carne e linguiça
    for (let i = 0; i < 3; i++) { const a = x + 16 + i * 8; R('#d8c08a', a, y - 53, 1, 17); for (let j = 0; j < 3; j++) { R('#1d1430', a - 3, y - 54 + j * 5, 7, 5); R(['#b5502b', '#58a04a', '#a8452c'][(i + j) % 3], a - 2, y - 53 + j * 5, 5, 3); } } // espetos no balcão
    for (let i = 0; i < 9; i++) { const q = (t * .28 + i / 9) % 1, r = 3 + q * 9 | 0; g.globalAlpha = .34 * (1 - q); LAJE.oval('#efe6ee', x - 2 + Math.sin(q * 7 + i) * 5 + q * 20, y - 120 - q * 62, r, r * .7 | 0); } g.globalAlpha = 1;
    if (LAJE.cena.hora < 2) { g.globalAlpha = .13 + Math.sin(t * 9) * .02; LAJE.oval('#ff9a3e', x, y - 20, 58, 30); g.globalAlpha = 1; }
  },
  som(x, y) {
    const R = LAJE.R, O = LAJE.oval, k = 1 - clock % LAJE.BATIDA / LAJE.BATIDA, b = k > .7 ? 2 : k > .45 ? 1 : 0; this.sombra(x, y, 34, 4); this.poe(this.paredao(), x, y); const X = x - 32, Y = y - 77;
    for (let i = 0; i < 11; i++) { const h = 1 + Math.round(Math.abs(Math.sin(clock * 5 + i * 1.3)) * 5); R(h > 4 ? '#ff5a4e' : h > 2 ? '#ffd23f' : '#58d05a', X + 10 + i * 4, Y + 13 - h, 2, h); } // luzinhas
    for (const [a, h, r] of [[18, 29, 10], [42, 29, 10], [30, 56, 15]]) { O('#120c20', X + a, Y + h, r + 1, r + 1); O('#8b7fb8', X + a, Y + h, r, r); O('#2a2142', X + a, Y + h, r - 2, r - 2); O('#54478a', X + a, Y + h, r - 4 + b, r - 4 + b); O('#3b3060', X + a, Y + h, r - 6 + b, r - 6 + b); O('#ffd23f', X + a, Y + h, (r > 12 ? 4 : 2) + (b > 1), (r > 12 ? 4 : 2) + (b > 1)); R('#fff3df', X + a - 1, Y + h - 2, 2, 1); }
    if (b) for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { g.globalAlpha = .5 - i * .2; for (let j = -7; j < 8; j++) R('#fff3df', x + d * (38 + i * 6 - Math.abs(j) * .4), y - 40 + j, 1, 1); } g.globalAlpha = 1;
  },
  // Piscina redonda de plástico, com desenho de peixinho na borda.
  agua(frente) {
    const x = 406, y = 218, rx = 62, ry = 24, O = LAJE.oval, R = LAJE.R, t = clock;
    if (!frente) {
      this.sombra(x + 3, y + 14, 74, 29); O('#1d1430', x, y + 9, 74, 34); O('#2b6fc4', x, y + 8, 73, 33); O('#1d1430', x, y, 74, 34); O('#e0a021', x, y + 1, 73, 33); O('#ffe27a', x, y - 1, 73, 32); O('#fff6cf', x, y - 3, 70, 29); O('#ffd76a', x, y - 1, 68, 29); O('#1f86b8', x, y, rx, ry); O('#39aede', x, y + 2, rx - 2, ry - 2); O('#57c8f2', x, y + 5, rx - 8, ry - 7);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, q = Math.sqrt((i + .5) / 26) * .9, px = x + Math.cos(a) * rx * q + Math.sin(t * 1.3 + i) * 3, py = y + 1 + Math.sin(a) * ry * q; R(i % 3 ? '#9fe3fb' : '#e4f9ff', px, py, 4 + i % 4 * 2, 1); if (i % 4 === 0) R('#9fe3fb', px + 3, py + 1, 4, 1); } // luz na água
      const fx = x + 30 + Math.sin(t * .5) * 5, fy = y + 2 + Math.round(Math.sin(t * 1.6)); this.poe(this.flamingo(), fx, fy);
      const dx = x - 34 + Math.sin(t * .4) * 9, dy = y - 9 + Math.round(Math.sin(t * 2)); O('#1d1430', dx, dy, 7, 5); O('#ffd23f', dx, dy, 6, 4); O('#1d1430', dx + 5, dy - 6, 5, 5); O('#ffe27a', dx + 5, dy - 6, 4, 4); R('#ff8a2e', dx + 9, dy - 6, 4, 2); R('#1d1430', dx + 6, dy - 8, 1, 2); O('#e0a021', dx - 1, dy + 1, 3, 1); return; // patinho
    }
    for (let i = 5; i <= 41; i++) { // borda da frente, por cima de quem nada
      const fora = Math.round(73 * Math.sqrt(Math.max(0, 1 - ((i < 33 ? Math.max(0, i - 8) : i - 8) / 33.5) ** 2))), dentro = i <= ry ? Math.round(rx * Math.sqrt(1 - (i / (ry + .5)) ** 2)) : 0, borda = i <= 31 ? Math.round(73 * Math.sqrt(1 - ((i + 1) / 32.5) ** 2)) : 0, q = i > 20 ? '#2f7fd6' : '#3f8fe0';
      for (const [a, b, c] of [[borda, fora, q], [dentro, borda, i < 28 ? '#ffe27a' : '#f2c04a']]) if (b > a) { R(c, x - b, y + i, b - a + (a ? 0 : b), 1); if (a) R(c, x + a, y + i, b - a + 1, 1); }
      if (fora) { R('#1d1430', x - fora - 1, y + i, 1, 1); R('#1d1430', x + fora + 1, y + i, 1, 1); }
    }
    O('#1d1430', x, y + 42, 22, 0); for (const [a, b, c] of [[-46, 28, '#ff6fa8'], [-24, 34, '#ffd23f'], [0, 36, '#ff5a4e'], [24, 34, '#7dff8a'], [46, 28, '#fff3df']]) { O(c, x + a, y + b, 4, 2); R(c, x + a + 4, y + b - 2, 2, 5); R('#1d1430', x + a - 2, y + b - 1, 1, 1); } // peixinhos
  },
  varal() { // roupa no varal, no canto
    const R = LAJE.R, x0 = 120, x1 = 232, Y = (x) => 112 + Math.round(((x - x0) * (x1 - x)) / 600); for (const x of [x0, x1]) { R('#1d1430', x - 2, 102, 4, 40); R('#8a6a58', x - 1, 103, 2, 38); } for (let x = x0; x < x1; x++) R('#f2eef6', x, Y(x), 1, 1);
    for (const [x, q, e, k] of [[134, '#ffd23f', '#2f9a4a', 0], [196, '#4fb4ff', '#2b6fb5', 1]]) { const y = Y(x + 9), v = Math.round(Math.sin(clock * 2 + x) * 1.2); R('#1d1430', x - 1, y, 20, 19); R(q, x, y + 1, 18, 5); R(q, x + 4 , y + 6, 11, 11); R(e, x + 7, y + 1, 5, 2); R('rgba(0,0,0,.16)', x + 12 + v, y + 6, 2, 11); R(k ? '#fff3df' : '#2f9a4a', x + 8, y + 8, 3, 5); R('#1d1430', x - 1, y + 6, 4, 13); R('#1d1430', x + 15, y + 6, 4, 13); R('#c98a4a', x + 2, y - 2, 1, 4); R('#c98a4a', x + 15, y - 2, 1, 4); }
  },
  gambiarra() { // cordão de lâmpadas
    const R = LAJE.R; for (let s = 0; s < 4; s++) { const a = s * 120, f = (x) => 130 - 12 + Math.round(Math.sin((x - a) / 120 * Math.PI) * 13); for (let x = a; x < a + 120; x++) R('#1d1430', x, f(x), 1, 2); for (let i = 0; i < 6; i++) { const x = a + 10 + i * 20, y = f(x) + 2, on = Math.floor(clock * 2 + i + s) % 4, c = COLORS[(i + s * 2) % 8]; R('#1d1430', x - 1, y - 1, 4, 3); if (on) { g.globalAlpha = .25; LAJE.oval(c.c, x + 1, y + 4, 7, 7); g.globalAlpha = 1; } R('#1d1430', x - 2, y + 2, 7, 6); R(on ? c.c : c.d, x - 1, y + 2, 5, 5); R(on ? '#ffffff' : c.c, x, y + 3, 2, 2); } }
  },
  draw() {
    const c = LAJE.cena, chave = [c.hora, c.favela, c.muro].join(); if (this.chave !== chave || !this.fundo) { this.chave = chave; this.monta(); }
    const dobro = (f) => { g.save(); g.scale(2, 2); f(); g.restore(); };
    g.drawImage(this.fundo, 0, 0); this.poe(this.caixaDagua(), 342, 148); if (!c.favela) this.varal(); this.gambiarra(); dobro(() => { LAJE.pipas(); LAJE.bichano(); });
    const f = [[176, () => this.som(266, 184)], [202, () => this.fogo(54, 206)], [180, () => this.agua(false)], [226, () => this.agua(true)], [238, () => { this.sombra(132, 242, 25, 4); this.poe(this.cadeira(), 130, 245); }], [238, () => { this.sombra(198, 242, 25, 4); this.poe(this.cadeira(), 198, 245, true); }], [250, () => { this.sombra(164, 250, 26, 4); this.poe(this.mesa(), 164, 252); }], [177, () => { this.sombra(464, 180, 14, 3); this.poe(this.vaso(), 462, 182); }], [178, () => { this.sombra(120, 184, 20, 3); this.poe(this.isopor(), 120, 185); }], [252, () => dobro(() => LAJE.cachorro())]];
    for (const [p, a] of LAJE.gente) f.push([a.y * 2 + .4, () => dobro(() => LAJE.pessoa(p, a))]);
    f.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
  },
};
