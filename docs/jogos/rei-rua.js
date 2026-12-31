'use strict';
// Travessia: ruas e córregos do bairro, sem fim. Anda um bloco por vez; quem for mais longe ganha. Motor próprio, em blocos inclinados.
// Medidas em blocos: c = coluna (0 a 12), r = fileira (cresce para a frente), z = altura em pontos.
// Diferente das outras provas, o desenho é liso: formas de verdade, no dobro da resolução, guardadas prontas em imagens.
const RUA = {
  E: 2, // pontos da tela para cada ponto do jogo
  COLS: 13, LC: [20, 2.5], LR: [7.5, 14.2], // quanto a tela anda por coluna (direita, desce) e por fileira (direita, sobe)
  tela: (c, r, z = 0) => [c * 20 + r * 7.5, c * 2.5 - r * 14.2 - z],
  tom(q, k) { const n = parseInt(q.slice(1), 16); return '#' + [16, 8, 0].map((b) => Math.max(0, Math.min(255, Math.round((n >> b & 255) * k))).toString(16).padStart(2, '0')).join(''); },
  crisp(v) { return Math.round(v * this.E) / this.E; },
  folha(w, h) { const cv = document.createElement('canvas'); cv.width = Math.ceil(w * this.E); cv.height = Math.ceil(h * this.E); const s = cv.getContext('2d'); s.scale(this.E, this.E); s.lineJoin = s.lineCap = 'round'; return [cv, s]; },
  // ---------- pincéis ----------
  // Face de quatro pontas: [baixo-esquerda, baixo-direita, cima-direita, cima-esquerda]. redondo: quanto arredonda os cantos.
  face(s, f, q, redondo = .8) {
    s.beginPath(); f.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); s.fillStyle = q; s.fill();
    if (redondo) { s.strokeStyle = q; s.lineWidth = redondo; s.stroke(); }
  },
  // Ponto dentro da face: a de 0 a 1 para a direita, b de 0 a 1 para cima.
  em: (f, a, b) => [0, 1].map((k) => (f[0][k] * (1 - a) + f[1][k] * a) * (1 - b) + (f[3][k] * (1 - a) + f[2][k] * a) * b),
  janela(s, f, a0, b0, a1, b1, q, redondo = .7) { this.face(s, [this.em(f, a0, b0), this.em(f, a1, b0), this.em(f, a1, b1), this.em(f, a0, b1)], q, redondo); },
  degrade(s, f, q0, q1) { const [x0, y0] = this.em(f, .5, 1), [x1, y1] = this.em(f, .5, 0), d = s.createLinearGradient(x0, y0, x1, y1); d.addColorStop(0, q0); d.addColorStop(1, q1); return d; },
  bola(s, x, y, rx, ry, q, giro = 0) { s.fillStyle = q; s.beginPath(); s.ellipse(x, y, rx, ry, giro, 0, 6.29); s.fill(); },
  // Caixa em 3D. u, v: canto da frente, à esquerda; w, d: largura e fundo em blocos; fecha: quanto estreita em cima. Devolve as faces.
  caixa(s, u, v, z, w, d, h, q, { fecha = 0, cima, vidro } = {}) {
    const P = (a, b, c) => this.tela(a, b, c), t = fecha, e = fecha * .6, F = {
      frente: [P(u, v, z), P(u + w, v, z), P(u + w - t, v + e, z + h), P(u + t, v + e, z + h)],
      lado: [P(u + w, v, z), P(u + w, v + d, z), P(u + w - t, v + d - e, z + h), P(u + w - t, v + e, z + h)],
      topo: [P(u + t, v + e, z + h), P(u + w - t, v + e, z + h), P(u + w - t, v + d - e, z + h), P(u + t, v + d - e, z + h)] };
    const tom = (k) => this.tom(vidro || q, k);
    this.face(s, F.lado, this.degrade(s, F.lado, tom(.72), tom(.52))); this.face(s, F.frente, this.degrade(s, F.frente, tom(1), tom(.78))); this.face(s, F.topo, this.degrade(s, F.topo, this.tom(cima || q, 1.08), this.tom(cima || q, 1.2)));
    s.strokeStyle = 'rgba(255,255,255,.38)'; s.lineWidth = .7; s.beginPath(); s.moveTo(...F.topo[0]); s.lineTo(...F.topo[1]); s.stroke(); // brilho na quina
    return F;
  },
  roda(s, u, r = 3.4) { const [x, y] = this.tela(u, 0, r - .4); this.bola(s, x, y, r * .96, r, '#17111f', .12); this.bola(s, x, y, r * .5, r * .54, '#b9bfce', .12); this.bola(s, x, y, r * .2, r * .22, '#5b6076'); },
  luzes(s, F, dir, b0 = .42, b1 = .68, a = .055) { this.janela(s, F.frente, dir > 0 ? 1 - a : 0, b0, dir > 0 ? 1 : a, b1, '#fff0a8'); this.janela(s, F.frente, dir > 0 ? 0 : 1 - a, b0, dir > 0 ? a : 1, b1, '#ff4b45'); if (dir > 0) for (const x of [.08, .7]) this.janela(s, F.lado, x, b0, x + .22, b1, '#fff0a8'); else for (const x of [.08, .7]) this.janela(s, F.lado, x, b0, x + .22, b1, '#d8322f'); },
  // ---------- peças: w é a largura em blocos; pinta(s, cor, sentido) ----------
  tipos: {
    moto: { w: 1, cores: ['#ff5a4e', '#2f8fee', '#3fb850'], pinta(R, s, q, d) {
      const X = (a) => d > 0 ? a : 1 - a, em = (a, z) => R.tela(X(a), .2, z), traco = (q2, l, ...p) => { s.strokeStyle = q2; s.lineWidth = l; s.beginPath(); p.forEach((k, i) => i ? s.lineTo(...em(...k)) : s.moveTo(...em(...k))); s.stroke(); };
      R.roda(s, X(.14), 3.5); R.roda(s, X(.86), 3.5); traco('#5b6076', 1.4, [.14, 3], [.4, 5], [.72, 8], [.86, 3]);
      traco(q, 4, [.3, 6.5], [.68, 7]); traco(R.tom(q, 1.25), 1.4, [.3, 7.6], [.66, 8.2]); traco('#2a2438', 2, [.14, 8], [.42, 8]); traco('#2a2438', 1.3, [.72, 8], [.7, 12]);
      const [bx, by] = em(.1, 9); R.caixa(s, X(.13) - .17, .06, 9, .34, .34, 8, '#e0452f'); s.fillStyle = '#ffd23f'; s.fillRect(bx - 1.6, by - 5, 3.6, 1.6);
      traco('#33456e', 3.2, [.42, 9], [.56, 6.5], [.52, 3.5]); traco('#2c3350', 5, [.42, 9.5], [.48, 14]); traco('#2c3350', 2, [.48, 13], [.69, 12]);
      const [x, y] = em(.5, 18); R.bola(s, x, y, 3.7, 3.7, '#ffd23f'); R.bola(s, x + d * 1.5, y + .4, 2.1, 1.7, '#243049'); R.bola(s, x - d * .9, y - 1.8, 1.1, .7, 'rgba(255,255,255,.75)'); R.bola(s, ...em(.92, 8.6), 1.1, 1.2, '#fff0a8'); } },
    carro: { w: 1.5, cores: ['#2f8fee', '#eef1f7', '#3fb850', '#ffc52e', '#8e5be0'], pinta(R, s, q, d) {
      const F = R.caixa(s, 0, 0, 2.2, 1.5, .68, 6.4, q, { fecha: .03 }), x = d > 0 ? .24 : .36, C = R.caixa(s, x, .05, 8.6, .9, .57, 5.4, q, { fecha: .15 });
      for (const [a, b] of [[.1, .47], [.53, .9]]) { R.janela(s, C.frente, a, .14, b, .84, '#2c4767'); R.janela(s, C.frente, a + .05, .5, a + .16, .8, 'rgba(200,232,255,.75)', 0); } R.janela(s, C.lado, .12, .14, .88, .84, '#24384f'); R.janela(s, C.topo, .2, .3, .8, .72, 'rgba(255,255,255,.2)', 0);
      R.janela(s, F.frente, 0, .06, 1, .2, R.tom(q, .55), 0); R.janela(s, F.frente, .5, .24, .505, .96, R.tom(q, .55), .3); for (const a of [.4, .64]) R.janela(s, F.frente, a, .66, a + .055, .73, 'rgba(255,255,255,.75)', .3);
      R.luzes(s, F, d); R.roda(s, .3); R.roda(s, 1.18); } },
    kombi: { w: 1.8, cores: ['#ff8a2b', '#27c2bb', '#e63b5a'], pinta(R, s, q, d) {
      const F = R.caixa(s, 0, 0, 2.2, 1.8, .72, 7.2, q), C = R.caixa(s, 0, 0, 9.4, 1.8, .72, 7.6, '#f7f1e6', { fecha: .05, cima: '#fffaf0' });
      for (let i = 0; i < 4; i++) { R.janela(s, C.frente, .05 + i * .235, .2, .245 + i * .235, .8, '#2c4767'); R.janela(s, C.frente, .075 + i * .235, .48, .125 + i * .235, .76, 'rgba(200,232,255,.75)', 0); }
      R.janela(s, C.lado, .1, .2, .47, .82, '#24384f'); R.janela(s, C.lado, .53, .2, .9, .82, '#24384f'); R.janela(s, F.frente, 0, .84, 1, .98, '#f7f1e6', .2); R.janela(s, F.frente, .5, .1, .505, .82, R.tom(q, .6), .3);
      s.strokeStyle = 'rgba(29,20,48,.22)'; s.lineWidth = .6; for (const b of [.3, .5, .7]) { s.beginPath(); s.moveTo(...R.em(C.topo, .12, b)); s.lineTo(...R.em(C.topo, .88, b)); s.stroke(); }
      R.luzes(s, F, d, .4, .68); R.roda(s, .36); R.roda(s, 1.44); } },
    onibus: { w: 3.2, cores: ['#e63b5a', '#2f74d0', '#2ea866'], pinta(R, s, q, d) {
      const F = R.caixa(s, 0, 0, 2.4, 3.2, .78, 8.4, q), C = R.caixa(s, 0, 0, 10.8, 3.2, .78, 10, '#f1f3f9', { fecha: .03, cima: '#ffffff' }), porta = d > 0 ? .85 : .09;
      R.janela(s, C.frente, .02, .2, .98, .8, '#2c4767'); for (let i = 1; i < 8; i++) R.janela(s, C.frente, .02 + i * .12, .2, .026 + i * .12, .8, '#dfe4ee', .3); for (let i = 0; i < 8; i++) R.janela(s, C.frente, .04 + i * .12, .5, .065 + i * .12, .76, 'rgba(200,232,255,.7)', 0);
      R.janela(s, C.lado, .1, .16, .9, .72, '#24384f'); if (d > 0) R.janela(s, C.lado, .2, .8, .8, .94, '#ffd23f', .2); R.janela(s, F.frente, 0, .78, 1, .92, '#ffd23f', .2);
      R.janela(s, F.frente, porta, .02, porta + .065, .96, '#46536e'); R.janela(s, F.frente, porta + .03, .02, porta + .034, .96, '#aab4c8', .2); for (const a of [.24, .62]) { R.janela(s, C.topo, a, .3, a + .13, .72, '#c9d0de'); R.janela(s, C.topo, a + .02, .42, a + .11, .6, '#a9b2c6', .2); }
      R.luzes(s, F, d, .3, .56, .028); for (const u of [.62, 2.5]) R.roda(s, u, 3.8); } },
    tabua2: { w: 2 }, tabua3: { w: 3 }, tabua4: { w: 4 },
    caixa: { w: .8, pinta(R, s) { // caixa d'água
      const [x, y] = R.tela(.4, .32, 0), lado = s.createLinearGradient(x - 8, 0, x + 8, 0); [['#2a66b8', 0], ['#5aa0ee', .35], ['#2f74cc', .7], ['#1f4f94', 1]].forEach(([q, k]) => lado.addColorStop(k, q));
      s.fillStyle = lado; s.beginPath(); s.moveTo(x - 6.6, y - 1); s.quadraticCurveTo(x, y + 4.2, x + 6.6, y - 1); s.lineTo(x + 8, y - 11); s.lineTo(x - 8, y - 11); s.fill();
      s.strokeStyle = 'rgba(20,46,92,.5)'; s.lineWidth = .8; for (const k of [4, 7.5]) { s.beginPath(); s.moveTo(x - 7 - k * .08, y - k); s.quadraticCurveTo(x, y - k + 4.4, x + 7 + k * .08, y - k); s.stroke(); }
      R.bola(s, x, y - 11, 8.9, 3.8, '#1f4f94'); R.bola(s, x, y - 12.4, 8.9, 3.8, '#3b82dc'); R.bola(s, x, y - 13.4, 6, 2.4, '#5a9df0'); R.bola(s, x, y - 14.2, 2, .9, '#2a66b8'); R.bola(s, x - 3.2, y - 13.8, 1.6, .5, 'rgba(255,255,255,.7)'); } },
    vaso: { w: .8, pinta(R, s) {
      const [x, y] = R.tela(.4, .32, 0), b = s.createLinearGradient(x - 6, 0, x + 6, 0); b.addColorStop(0, '#d07a4c'); b.addColorStop(1, '#94472c'); s.fillStyle = b; s.beginPath(); s.moveTo(x - 4.2, y); s.quadraticCurveTo(x, y + 2.8, x + 4.2, y); s.lineTo(x + 5.8, y - 6); s.lineTo(x - 5.8, y - 6); s.fill(); R.bola(s, x, y - 6.2, 6.4, 2.2, '#dc8a5c');
      for (const [a, c, r, q] of [[0, -11, 7.4, '#2c7a3e'], [-4.2, -9, 4.6, '#358b48'], [4.4, -9.4, 4.4, '#2f8143'], [-2, -13.6, 4.8, '#46a557'], [3, -14, 3.6, '#4fb060'], [-1.6, -15.8, 2.6, '#74cc78']]) R.bola(s, x + a, y + c, r, r * .88, q);
      for (const [a, c, q] of [[-5, -10, '#ff86c3'], [1.4, -9.4, '#ffd23f'], [5, -12, '#ff86c3'], [-1, -13.4, '#fff3df']]) { R.bola(s, x + a, y + c, 1.35, 1.35, q); R.bola(s, x + a, y + c, .5, .5, '#e0702a'); } } },
    tijolos: { w: .8, pinta(R, s) {
      for (const [u, v, z, w, d] of [[0, .06, 0, .8, .56], [.05, .1, 5, .68, .48], [.2, .16, 10, .36, .3]]) {
        const F = R.caixa(s, u, v, z, w, d, 4.8, '#cf6647'); s.strokeStyle = 'rgba(255,226,200,.6)'; s.lineWidth = .7;
        for (const [f, a] of [[F.frente, [.33, .67]], [F.lado, [.5]], [F.topo, [.33, .67]]]) for (const k of a) { s.beginPath(); s.moveTo(...R.em(f, k, .04)); s.lineTo(...R.em(f, k, .96)); s.stroke(); }
      } } },
    // Enfeites de fora do percurso: ninguém chega neles.
    arvore: { w: 1, alto: 1, pinta(R, s) {
      const [x, y] = R.tela(.5, .3, 0); s.strokeStyle = '#7a4b2c'; s.lineWidth = 3.6; s.beginPath(); s.moveTo(x, y); s.lineTo(x + .6, y - 13); s.stroke(); s.strokeStyle = '#9a6640'; s.lineWidth = 1.1; s.beginPath(); s.moveTo(x - .9, y - 1); s.lineTo(x - .3, y - 12); s.stroke();
      for (const [a, c, r, q] of [[1, -20, 11, '#27703a'], [-6, -17, 7.6, '#2c7a3e'], [8, -17.4, 7, '#256a37'], [-3, -24.5, 8, '#3a9450'], [4, -26, 6.4, '#44a159'], [-3, -28, 4.4, '#66bd70']]) R.bola(s, x + a, y + c, r, r * .88, q); } },
    casa: { w: 2, alto: 1, cores: ['#e58a5e', '#5fb8a8', '#e7c052', '#d9708c', '#7d9be0'], pinta(R, s, q) {
      const F = R.caixa(s, 0, .04, 0, 2, .8, 19, q, { cima: '#b9a9a0' }); R.janela(s, F.frente, .1, 0, .3, .56, '#6b4630'); R.bola(s, ...R.em(F.frente, .27, .27), .7, .7, '#ffd23f');
      for (const a of [.42, .72]) { R.janela(s, F.frente, a, .36, a + .19, .7, '#fff3df', 1.4); R.janela(s, F.frente, a, .36, a + .19, .7, '#38506f', .2); R.janela(s, F.frente, a + .02, .52, a + .07, .67, 'rgba(200,232,255,.7)', 0); }
      R.janela(s, F.lado, .3, .36, .7, .7, '#2b3d57'); R.janela(s, F.frente, 0, .92, 1, 1, R.tom(q, .7), .2);
      const [x, y] = R.tela(1.5, .45, 19); R.bola(s, x, y - 1, 5, 2, '#1f4f94'); s.fillStyle = '#3b82dc'; s.fillRect(x - 5, y - 6, 10, 5); R.bola(s, x, y - 6, 5.4, 2.2, '#5a9df0'); } },
  },
  cache: new Map(),
  // Figura pronta, com sombra e contorno fino. (ox, oy) é onde fica o canto da frente, à esquerda.
  figura(tipo, cor = 0, dir = 1) {
    const T = this.tipos[tipo]; cor = T.cores ? cor % T.cores.length : 0; const chave = tipo + '/' + cor + '/' + dir; if (this.cache.has(chave)) return this.cache.get(chave);
    const ox = 14, oy = 46, w = T.w * 20 + 36, h = oy + 20, [cru, s] = this.folha(w, h), [im, t] = this.folha(w, h); s.translate(ox, oy); t.save(); t.translate(ox, oy);
    if (tipo.startsWith('tabua')) {
      t.globalAlpha = .3; for (const [k, q] of [[.14, '#dff3ff'], [.07, '#dff3ff']]) this.face(t, [this.tela(-k, -k, 0), this.tela(T.w - .08 + k, -k, 0), this.tela(T.w - .08 + k, .72 + k, 0), this.tela(-k, .72 + k, 0)], q, 3); t.globalAlpha = 1; // espuma em volta
      for (const [v, q] of [[.5, '#c98842'], [.25, '#d6974f'], [0, '#cf8f48']]) {
        const F = this.caixa(s, 0, v, 0, T.w - .08, .23, 4.4, q); s.strokeStyle = 'rgba(122,74,34,.55)'; s.lineWidth = .6;
        for (let i = 0; i < T.w * 2; i++) { const a = (i * .37 + v * 1.7) % .8 + .03, b = .28 + (i * .31 + v) % .5; s.beginPath(); s.moveTo(...this.em(F.topo, a, b)); s.lineTo(...this.em(F.topo, a + .28 / T.w, b)); s.stroke(); }
      }
      for (const u of [.22, T.w - .46]) { const F = this.caixa(s, u, 0, 4.4, .16, .73, 1.3, '#9c6532'); for (const b of [.17, .5, .84]) this.bola(s, ...this.em(F.topo, .5, b), .7, .6, '#e9e2d0'); }
    } else {
      t.fillStyle = 'rgba(16,10,32,.2)'; // sombra no chão, caindo para a direita
      for (const k of [.12, .04]) this.face(t, [this.tela(-k + .06, -k - .04, 0), this.tela(T.w + k + .14, -k - .04, 0), this.tela(T.w + k + .2, .66 + k, 0), this.tela(-k + .12, .66 + k, 0)], 'rgba(16,10,32,.2)', 0);
      T.pinta(this, s, T.cores ? T.cores[cor] : '', dir);
    }
    t.restore(); const [so, u] = this.folha(w, h); u.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 12; i++) u.drawImage(cru, Math.cos(i * .5236) * 1.5, Math.sin(i * .5236) * 1.5);
    u.globalCompositeOperation = 'source-in'; u.fillStyle = '#231a38'; u.fillRect(0, 0, so.width, so.height);
    t.setTransform(1, 0, 0, 1, 0, 0); t.drawImage(so, 0, 0); t.drawImage(cru, 0, 0);
    const fig = { im, ox, oy, w: T.w, W: im.width / this.E, H: im.height / this.E }; this.cache.set(chave, fig); return fig;
  },
  // Põe uma figura com o meio na coluna c. O: [x, y] da tela onde fica (0, 0).
  poe(g, O, tipo, cor, dir, c, r, z = 0) { const f = this.figura(tipo, cor, dir), [x, y] = this.tela(c - f.w / 2, r + .14, z); g.drawImage(f.im, this.crisp(O[0] + x) - f.ox, this.crisp(O[1] + y) - f.oy, f.W, f.H); },
  // Boneco sem quadradinhos: dobra duas vezes a figura, arredondando os degraus, e reduz para o tamanho da tela.
  lisos: new Map(),
  alisa(im) {
    let w = im.width, h = im.height, a = new Uint32Array(im.getContext('2d').getImageData(0, 0, w, h).data.buffer);
    for (let n = 0; n < 2; n++) {
      const b = new Uint32Array(w * h * 4), px = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : a[y * w + x];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const e = px(x, y), c = px(x, y - 1), f = px(x, y + 1), l = px(x - 1, y), r = px(x + 1, y), i = y * 4 * w + x * 2, ok = c !== f && l !== r;
        b[i] = ok && l === c ? l : e; b[i + 1] = ok && c === r ? r : e; b[i + 2 * w] = ok && l === f ? l : e; b[i + 2 * w + 1] = ok && f === r ? r : e;
      }
      a = b; w *= 2; h *= 2;
    }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(a.buffer), w, h), 0, 0); return cv;
  },
  liso(p, vira, passo, costas) {
    const chave = `${p.fant}/${p.skin}/${vira}/${passo}/${costas}`; if (this.lisos.has(chave)) return this.lisos.get(chave);
    if (this.lisos.size > 400) this.lisos.clear();
    const cv = this.alisa(makeSprite(p.fant, p.skin, vira, passo, costas));
    const o = document.createElement('canvas'); o.width = 31 * this.E; o.height = Math.round(28.2 * this.E); const s = o.getContext('2d'); s.imageSmoothingEnabled = true; s.imageSmoothingQuality = 'high'; s.drawImage(cv, 0, 0, o.width, o.height);
    this.lisos.set(chave, o); return o;
  },
  // Boneco no meio do bloco; alto = altura do pulo. O chão embaixo dele tem um aro na cor do jogador.
  pessoa(g, O, p, c, r, z, alto, costas, passo) {
    const [x, y] = this.tela(c, r + .36, z), X = this.crisp(O[0] + x), Y = this.crisp(O[1] + y), k = 1 - alto * .025, o = this.liso(p, p.fx < 0, passo, costas);
    this.bola(g, X, Y, 8.6 * k, 4 * k, 'rgba(20,14,34,.42)'); g.strokeStyle = COLORS[p.skin].c; g.lineWidth = 1.2; g.beginPath(); g.ellipse(X, Y, 8.6 * k, 4 * k, 0, 0, 6.29); g.stroke();
    g.drawImage(o, X - 15.5, this.crisp(Y - 24.6 - alto), 31, o.height / this.E);
  },
  // Chão de várias fileiras, pronto de uma vez. A área fora das 13 colunas fica mais escura.
  C0: -12, C1: 24,
  chao(linhas, r0, vem, vai) { // vem e vai: a fileira de antes e a de depois, só para acertar as beiradas
    const n = linhas.length, larg = this.C1 - this.C0, oy = n * 14.2 + 12, [cv, s] = this.folha(larg * 20 + n * 7.5 + 10, larg * 2.5 + n * 14.2 + 26), T = (c, i, z) => { const [x, y] = this.tela(c - this.C0, i, z); return [x + 4, y + oy]; };
    const faixa = (c0, c1, i0, i1, z, q, red = 0) => this.face(s, [T(c0, i0, z), T(c1, i0, z), T(c1, i1, z), T(c0, i1, z)], q, red), frente = (c0, c1, i, z0, z1, q) => this.face(s, [T(c0, i, z0), T(c1, i, z0), T(c1, i, z1), T(c0, i, z1)], q, 0), acaso = (a, b) => { const k = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return k - Math.floor(k); };
    for (let i = n - 1; i >= 0; i--) {
      const l = linhas[i], r = r0 + i, C0 = this.C0, C1 = this.C1, t = l.tipo, tras = linhas[i + 1] || vai;
      if (t === 'rio') {
        faixa(C0, C1, i - .02, i + 1.03, -3, '#2f86c9', .5); faixa(C0, C1, i, i + .3, -3, 'rgba(90,184,232,.35)');
        if (tras && tras.tipo !== 'rio') faixa(C0, C1, i + .82, i + 1.02, -3, 'rgba(14,48,92,.4)');
        for (let c = C0; c < C1; c++) { const a = acaso(c, r), [x, y] = T(c + a, i + .15 + a * .6, -3); this.bola(s, x, y, 5 + a * 6, 1, 'rgba(150,216,248,.3)', .12); }
      } else if (t === 'pista') {
        faixa(C0, C1, i - .02, i + 1.03, 0, r % 2 ? '#4b465c' : '#4f4a61', .5); for (let c = C0; c < C1; c += .5) { const a = acaso(c, r), [x, y] = T(c + a * .5, i + acaso(r, c), 0); s.fillStyle = a < .5 ? 'rgba(255,255,255,.07)' : 'rgba(10,6,24,.16)'; s.fillRect(x, y, 1 + a, .8); }
        if (tras && tras.tipo === 'chao') faixa(C0, C1, i + .8, i + 1.02, 0, 'rgba(14,8,30,.3)');
        if (l.risca) for (let c = C0; c < C1; c += 2) faixa(c, c + .95, i - .035, i + .045, 0, '#f3e3b0', .3); else faixa(C0, C1, i + .06, i + .11, 0, 'rgba(243,227,176,.35)');
      } else {
        const g1 = l.grama; faixa(C0, C1, i - .02, i + 1.03, 4, g1 ? '#5fa653' : '#b7a9b8', .5);
        for (let c = C0; c < C1; c++) {
          if (c + r & 1) faixa(c, c + 1, i, i + 1, 4, g1 ? 'rgba(134,204,108,.28)' : 'rgba(255,255,255,.17)');
          if (!g1) { faixa(c, c + .035, i, i + 1, 4, 'rgba(70,54,90,.28)'); continue; }
          for (let k = 0; k < 3; k++) { const a = acaso(c + k * 7, r), [x, y] = T(c + a, i + .1 + acaso(r, c + k) * .8, 4); s.strokeStyle = a < .5 ? '#7cc468' : '#478a42'; s.lineWidth = .8; s.beginPath(); s.moveTo(x - 1.2, y - 2.2); s.lineTo(x, y); s.lineTo(x + 1.3, y - 2.5); s.stroke(); if (a > .86) this.bola(s, x + 3, y - 1, 1.1, .9, a > .93 ? '#fff3df' : '#ffd23f'); }
        }
        if (!g1) faixa(C0, C1, i, i + .035, 4, 'rgba(70,54,90,.28)');
        const antes = linhas[i - 1] || vem; if (!antes || antes.tipo !== 'chao') { frente(C0, C1, i, -3, 4, g1 ? '#8a5f3c' : '#857892'); frente(C0, C1, i, 2.6, 4.1, g1 ? '#74bd60' : '#d9ccd8'); if (!g1) for (let c = C0; c < C1; c += 2) frente(c, c + .05, i, -3, 4, 'rgba(50,36,70,.4)'); }
      }
      for (const [a, b] of [[C0, 0], [this.COLS, C1]]) faixa(a, b, i - .01, i + 1.01, t === 'chao' ? 4 : t === 'rio' ? -3 : 0, 'rgba(24,14,48,.3)');
    }
    return { cv, oy, W: cv.width / this.E, H: cv.height / this.E };
  },
  poeChao(g, O, f, r0) { const [x, y] = this.tela(this.C0, r0); g.drawImage(f.cv, this.crisp(O[0] + x - 4), this.crisp(O[1] + y - f.oy), f.W, f.H); },
};

PROVAS.push({
  id: 'travessia', long: true, larga: true, fina: true, cruz: true, botao: 'FRENTE', name: 'TRAVESSIA', tip: 'Um bloco por vez! Ganha quem for mais longe', maps: [ARENA_RETA], clock: true,
  // ---------- ajustes ----------
  PULO: .13, SEGURA: .26, // duração do pulo / intervalo entre pulos com a seta segurada
  TEMPO: 90, DURO: 90, // duração / em que fileira o trânsito chega no máximo
  CARRO: [1, 3.2], TABUA: [.45, 1.25], // velocidade no começo e no máximo, em blocos por segundo
  VAO: [[5, 8], [2.8, 4.6]], VAORIO: [[1, 1.8], [1.6, 2.6]], // espaço entre um e outro, no começo e no máximo
  EMPURRA: [.25, .95], FRENTE: 8, // a tela anda sozinha (fileiras por segundo) / quantas fileiras o líder abre antes de puxar a tela
  init(J) {
    const n = players.length, R = J.rua = { linhas: [], partes: new Map(), cam: 0, bloco: 0, antes: '' }; J.cam = 0;
    this.gera(R, 34);
    const v = players.map((_, i) => Math.round(6 + (i - (n - 1) / 2) * 2)).sort(() => Math.random() - .5);
    players.forEach((p, i) => Object.assign(p, { c: v[i], r: 0, c0: v[i], r0: 0, pula: 0, longe: 0, quando: 0, fila: null, dir: null, seg: 0, fx: 1, costas: true, note: '0' }));
    this.situa(J);
  },
  // Cria o percurso conforme a turma avança.
  gera(R, ate) {
    const L = R.linhas, sorte = (a, b) => a + Math.random() * (b - a);
    while (L.length < ate) {
      const d = Math.min(1, L.length / this.DURO), mix = ([a, b]) => a + (b - a) * d, k = R.bloco++;
      const nc = k ? 1 + (Math.random() < .45 ? 1 : 0) : 3, grama = k > 0 && Math.random() < .6;
      for (let i = 0; i < nc; i++) {
        const l = { tipo: 'chao', grama, obst: new Map(), objs: [] };
        // Obstáculos nunca lado a lado e só na primeira fileira do canteiro: sempre dá para passar.
        if (k && !i) for (let c = Math.random() * 3 | 0; c < 13; c += 3 + (Math.random() * 5 | 0)) l.obst.set(c, ['caixa', 'vaso', 'tijolos'][Math.random() * 3 | 0]);
        // Casas e árvores só do lado de fora.
        l.deco = []; for (const c of [-9, -6.4, -3.8, 15.4, 18, 20.6]) if (Math.random() < (i ? .3 : .55)) l.deco.push([c, grama ? 'arvore' : Math.random() < .7 ? 'casa' : 'arvore', Math.random() * 9 | 0]);
        L.push(l);
      }
      const rio = k > 1 && R.antes !== 'rio' ? Math.random() < .55 : k > 3 && Math.random() < .25; R.antes = rio ? 'rio' : 'pista';
      const nf = k < 2 ? 1 : L.length < 18 ? 1 + (Math.random() < .5 ? 1 : 0) : 1 + (Math.random() * (rio ? 1.4 + d * 1.6 : 1.8 + d * 2.2) | 0); let lado = Math.random() < .5 ? 1 : -1;
      for (let i = 0; i < nf; i++) {
        const l = { tipo: rio ? 'rio' : 'pista', risca: i > 0, anda: 0, objs: [] }, m = Math.random();
        const que = rio ? '' : m < .2 && L.length > 22 ? 'moto' : m < .4 && L.length > 14 ? 'onibus' : m < .65 ? 'kombi' : 'carro';
        l.v = lado * mix(rio ? this.TABUA : this.CARRO) * sorte(.82, 1.18) * ({ moto: 1.35, onibus: .75 }[que] || 1); lado = rio || Math.random() < .6 ? -lado : lado;
        const [a, b] = (rio ? this.VAORIO : this.VAO), v0 = mix([a[0], b[0]]), v1 = mix([a[1], b[1]]); let c = 0;
        while (c < 38) { const tipo = rio ? 'tabua' + (Math.random() < .5 - d * .3 ? 4 : Math.random() < .75 ? 3 : 2) : que === 'carro' && Math.random() < .25 ? 'kombi' : que, w = RUA.tipos[tipo].w; l.objs.push({ c0: c + w / 2, c: 0, w, tipo, cor: Math.random() * 12 | 0 }); c += w + sorte(v0, v1); }
        l.volta = c; L.push(l);
      }
    }
    for (const l of L) this.rola(l, 0);
  },
  rola(l, dt) { if (l.tipo === 'chao') return; l.anda += l.v * dt; for (const o of l.objs) o.c = ((o.c0 + l.anda) % l.volta + l.volta) % l.volta - 13; },
  // Onde fica (0, 0) na tela agora.
  origem: (R) => [240 - 6 * 20 - (R.cam + 5) * 7.5 + 4, 232 - 6 * 2.5 + R.cam * 14.2],
  altura: (l) => !l || l.tipo === 'chao' ? 4 : l.tipo === 'rio' ? 2 : 0,
  situa(J) { const O = this.origem(J.rua); for (const p of players) { const k = p.pula > 0 ? 1 - p.pula / this.PULO : 1, [x, y] = RUA.tela(p.c0 + (p.c - p.c0) * k, p.r0 + (p.r - p.r0) * k + .36, 4); p.x = O[0] + x; p.y = O[1] + y - 8; } },
  // Lê a seta. Cada toque vale um pulo; segurar repete devagar.
  seta(p) {
    const a = Math.abs(p.ix), b = Math.abs(p.iy), d = Math.max(a, b) < .35 ? null : b >= a ? (p.iy < 0 ? 'u' : 'd') : p.ix < 0 ? 'l' : 'r';
    if (d !== p.dir) { p.dir = d; p.seg = this.SEGURA; if (d) p.fila = d; }
  },
  livre(J, c, r) { const l = J.rua.linhas[r]; return r >= 0 && !!l && !(l.obst && l.obst.has(Math.round(c))) && (l.tipo === 'rio' || (Math.round(c) >= 0 && Math.round(c) < RUA.COLS)); },
  vai(J, p, d) {
    const [dc, dr] = { u: [0, 1], d: [0, -1], l: [-1, 0], r: [1, 0] }[d], l = J.rua.linhas[p.r + dr]; let c = p.c + dc; const r = p.r + dr;
    if (dc) p.fx = dc; p.costas = dr > 0; if (l && l.tipo !== 'rio') c = Math.max(0, Math.min(12, Math.round(c))) === Math.round(c) ? Math.round(c) : c;
    if (!this.livre(J, c, r)) { sfx('tick'); return false; }
    p.c0 = p.c; p.r0 = p.r; p.c = c; p.r = r; p.pula = this.PULO; p.passo1 = !p.passo1; sfx('jump'); return true;
  },
  // Tranco: joga quem está no bloco da frente (ou no mesmo) duas casas adiante.
  tranco(J, p) {
    const dc = p.costas || p.dir === 'd' ? 0 : p.fx, dr = p.costas ? 1 : p.dir === 'd' ? -1 : 0, q = vivos().find((o) => o !== p && o.safe <= 0 && (Math.abs(o.c - p.c - dc) < .6 && o.r === p.r + dr || Math.abs(o.c - p.c) < .6 && o.r === p.r));
    p.cool = q ? 1.3 : .5; sfx('dash'); if (!q) return;
    let c = q.c, r = q.r; for (let i = 0; i < 2; i++) if (this.livre(J, c + dc, r + dr)) { c += dc; r += dr; }
    Object.assign(q, { c0: q.c, r0: q.r, c: J.rua.linhas[r].tipo === 'rio' ? c : Math.round(c), r, pula: this.PULO, stun: .3, fila: null, hitBy: p, hitT: 1.6 });
    shake = 3; sfx('hit'); puff(q.x, q.y, 7, '#ffd23f'); toPhone(q, { t: 'buzz', ms: 90 }); toPhone(p, { t: 'buzz', ms: 30 });
  },
  passo(J, dt) {
    const play = phase === 'play', R = J.rua, L = R.linhas, de = Math.max(0, Math.floor(R.cam) - 6), ate = Math.ceil(R.cam) + 18;
    for (let r = de; r < Math.min(L.length, ate); r++) this.rola(L[r], dt);
    if (phase === 'count') return this.situa(J);
    for (const p of players) {
      if (!p.alive) continue;
      if (!p.online) { J.kill(p, 'saiu de fininho'); continue; }
      for (const k of ['cool', 'stun', 'hitT', 'wantDash', 'jBuf']) p[k] -= dt;
      if (p.bot && play && (p.think -= dt) <= 0) { p.think = .1 + Math.random() * .12; this.robo(J, p); }
      p.pula = Math.max(0, p.pula - dt);
      if (play) {
        this.seta(p); if (p.jBuf > 0) { p.fila = 'u'; p.jBuf = 0; }
        if (p.dir && !p.bot && (p.seg -= dt) <= 0) { p.fila = p.dir; p.seg = this.SEGURA; }
        if (p.pula <= 0 && p.stun <= 0) {
          if (p.wantDash > 0) { p.wantDash = 0; if (p.cool <= 0) this.tranco(J, p); }
          if (p.fila) { this.vai(J, p, p.fila); p.fila = null; }
        }
      }
      const l = L[p.r], chegou = p.pula < this.PULO * .5;
      if (l.tipo === 'rio' && p.pula <= 0) {
        if (l.objs.some((o) => Math.abs(o.c - p.c) < o.w / 2 + .22)) { p.c += l.v * dt; if (play && (p.c < -.8 || p.c > 12.8)) { J.kill(p, 'foi levado pela correnteza'); continue; } }
        else if (play) { puff(p.x, p.y + 4, 14, '#8fd0ff'); J.kill(p, 'caiu no córrego'); continue; }
      } else if (play) {
        const onde = L[chegou ? p.r : p.r0], c = chegou ? p.c : p.c0, o = onde.tipo === 'pista' && onde.objs.find((q) => Math.abs(q.c - c) < q.w / 2 + .2);
        if (o) { J.kill(p, { moto: 'não viu o motoboy', carro: 'foi parar no capô', kombi: 'trombou com a Kombi', onibus: 'pegou o ônibus errado' }[o.tipo]); continue; }
      }
      if (play && p.pula <= 0 && p.r > p.longe) { p.longe = p.r; p.quando = J.t; p.note = String(p.r); }
      if (play && p.r < R.cam - 1.7) J.kill(p, 'ficou para trás');
    }
    if (!play) return this.situa(J);
    const v = vivos();
    if (v.length) {
      const lider = Math.max(...v.map((p) => p.r)), anda = J.t < 3 ? 0 : Math.min(this.EMPURRA[1], this.EMPURRA[0] + J.t * .009);
      R.cam += Math.max(anda * dt, Math.min(6 * dt, (lider - this.FRENTE - R.cam) * 4 * dt)); this.gera(R, Math.ceil(R.cam) + 32);
    }
    this.situa(J); relogio(this.TEMPO - J.t);
    // Morreu, ficou: vale até onde chegou. O último vivo só precisa passar a melhor marca.
    const rank = players.slice().sort((a, b) => b.longe - a.longe || a.quando - b.quando);
    if (!v.length || J.t > this.TEMPO || (v.length === 1 && rank[0] === v[0] && rank[0].longe > rank[1].longe)) J.finish(rank[0]);
  },
  robo(J, p) {
    const L = J.rua.linhas; p.ix = p.iy = 0; if (p.pula > 0) return;
    // Carro passa por esta casa entre t0 e t1? Tábua embaixo daqui a t?
    const vem = (r, c, t0, t1, folga) => { const l = L[r]; return !!l && l.tipo === 'pista' && l.objs.some((o) => { const a = o.c + l.v * t0, b = o.c + l.v * t1; return Math.min(a, b) - o.w / 2 - folga < c && c < Math.max(a, b) + o.w / 2 + folga; }); };
    const pisa = (r, c, folga) => { const l = L[r]; return l.objs.some((o) => Math.abs(o.c + l.v * this.PULO - c) < o.w / 2 - folga); };
    const bom = (dc, dr) => { const r = p.r + dr, c = L[r] && L[r].tipo === 'rio' ? p.c + dc : Math.round(p.c + dc); return this.livre(J, c, r) && (L[r].tipo === 'rio' ? c > .2 && c < 11.8 && pisa(r, c, .3) : !vem(r, c, 0, .62, .35)); };
    const manda = (d) => { p.fila = d; }, aqui = L[p.r], perigo = vem(p.r, p.c, 0, .4, .3);
    if (bom(0, 1) && (perigo || Math.random() < .75)) return manda('u');
    if (perigo) { const op = [['l', -1, 0], ['r', 1, 0], ['d', 0, -1]].filter(([, a, b]) => bom(a, b)); if (op.length) manda(op[Math.random() * op.length | 0][0]); return; }
    if (aqui.tipo === 'rio') { const d = p.c < 2 ? 1 : p.c > 10 ? -1 : 0; if (d && bom(d, 0)) manda(d > 0 ? 'r' : 'l'); else if ((p.c < .3 || p.c > 11.7) && bom(0, -1)) manda('d'); return; }
    if (L[p.r + 1].obst && L[p.r + 1].obst.has(Math.round(p.c))) { const d = p.c < 2 ? 1 : p.c > 10 ? -1 : p.skin % 2 ? 1 : -1; if (bom(d, 0)) manda(d > 0 ? 'r' : 'l'); else if (bom(-d, 0)) manda(d > 0 ? 'l' : 'r'); return; }
    if (p.r < J.rua.cam + .5 && Math.random() < .3 || Math.random() < .004) manda('u'); // ficando para trás: arrisca
    const q = vivos().find((o) => o !== p && o.r === p.r + 1 && Math.abs(o.c - p.c) < .6); if (q && p.cool <= 0 && Math.random() < .05) { p.costas = true; p.wantDash = .1; }
  },
  // TV fraca: se a média de 60 quadros passar de 24 ms, desenha com menos pontos (2, depois 1,5, depois 1).
  mede(J, agora = performance.now()) {
    const d = agora - (this.ultimo || agora); this.ultimo = agora; if (d <= 0 || d > 250) return; // aba parada não conta
    this.soma = (this.soma || 0) + d; this.quadros = (this.quadros || 0) + 1; if (this.quadros < 60) return;
    const media = this.soma / this.quadros; this.soma = this.quadros = 0;
    if (media > 24 && RUA.E > 1) { RUA.E -= .5; RUA.cache.clear(); RUA.lisos.clear(); J.rua.partes.clear(); setCanvas(true); }
  },
  pinta(J) {
    if (phase === 'play') this.mede(J); else this.soma = this.quadros = this.ultimo = 0;
    const R = J.rua, L = R.linhas, O = this.origem(R), N = 6;
    g.save(); g.imageSmoothingEnabled = true; g.fillStyle = '#2b2350'; g.fillRect(0, 0, J.W, J.H); if (shake > 0) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    const r0 = Math.floor(R.cam) - 7, r1 = Math.floor(R.cam) + 21, nada = { tipo: 'chao', grama: false };
    for (const k of R.partes.keys()) if (k * N + N < r0) R.partes.delete(k);
    for (let k = Math.floor(r1 / N); k >= Math.floor(r0 / N); k--) {
      if (!R.partes.has(k)) R.partes.set(k, RUA.chao(Array.from({ length: N }, (_, i) => L[k * N + i] || nada), k * N, L[k * N - 1] || nada, L[k * N + N]));
      RUA.poeChao(g, O, R.partes.get(k), k * N);
    }
    const gente = vivos();
    for (let r = Math.min(L.length - 1, r1); r >= Math.max(0, r0); r--) {
      const l = L[r];
      if (l.tipo === 'rio') { // brilhos que descem com a água
        g.strokeStyle = 'rgba(214,242,255,.55)'; g.lineWidth = 1; g.beginPath();
        for (let i = 0; i < 10; i++) { const c = ((i * 3.7 + r * 1.9 + clock * l.v * .8) % 36 + 36) % 36 - 12, [x, y] = RUA.tela(c, r + .2 + (i % 3) * .25, -3); g.moveTo(O[0] + x, O[1] + y); g.quadraticCurveTo(O[0] + x + 4, O[1] + y - 1.4, O[0] + x + 8, O[1] + y + 1); }
        g.stroke();
      }
      for (const [c, tipo, cor] of l.deco || []) RUA.poe(g, O, tipo, cor, 1, c, r, 4);
      if (l.obst) for (const [c, tipo] of l.obst) RUA.poe(g, O, tipo, 0, 1, c, r, 4);
      for (const o of l.objs) if (o.c > -13 && o.c < 25) RUA.poe(g, O, o.tipo, l.tipo === 'rio' ? 0 : o.cor, l.v < 0 ? -1 : 1, o.c, r, l.tipo === 'rio' ? -3 : 0);
      for (const p of gente) {
        const k = p.pula > 0 ? 1 - p.pula / this.PULO : 1, rr = k < .5 ? Math.min(p.r0, p.r) : p.r; if (rr !== r) continue; // no meio do pulo, na frente das duas fileiras
        const z = this.altura(L[p.r0]) + (this.altura(L[p.r]) - this.altura(L[p.r0])) * k;
        RUA.pessoa(g, O, p, p.c0 + (p.c - p.c0) * k, p.r0 + (p.r - p.r0) * k, k < 1 ? z : this.altura(l), Math.sin(k * Math.PI) * 9, p.costas, k < 1 ? (p.passo1 ? 1 : 2) : 0);
      }
    }
    if (J.theme === 1) { g.fillStyle = 'rgba(14,14,52,.36)'; g.fillRect(0, 0, J.W, J.H); }
    if (J.theme === 0) { g.fillStyle = 'rgba(240,120,60,.1)'; g.fillRect(0, 0, J.W, J.H); }
    if (J.theme === 3) { g.fillStyle = 'rgba(210,228,255,.45)'; for (let i = 0; i < 60; i++) g.fillRect(((i * 53 - clock * 60) % 480 + 480) % 480, (i * 37 + clock * 330) % 276 - 6, .6, 7); }
    g.restore();
  },
});
