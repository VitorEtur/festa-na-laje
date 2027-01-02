'use strict';
// LABORATÓRIO: só carrega com ?teste=... no endereço da TV. O jogo normal não usa nada daqui.
//   ?teste=liso         cenário liso, no dobro da resolução (liso2: bonecos lisos também)
const TESTE = new Set((new URLSearchParams(location.search).get('teste') || '').split(','));

// Imagens .liso: quantas vezes a imagem é maior que o tamanho em que aparece. Boneco com .fino é trocado pela versão lisa.
{
  const P = CanvasRenderingContext2D.prototype, desenha = P.drawImage;
  P.drawImage = function (im, ...a) {
    const e = im.liso || (im.fino && 4), q = im.fino || im;
    if (!e) return desenha.call(this, im, ...a);
    if (a.length === 2) a.push(q.width / e, q.height / e); else if (a.length === 8) for (let i = 0; i < 4; i++) a[i] *= e;
    const antes = this.imageSmoothingEnabled; this.imageSmoothingEnabled = true; desenha.call(this, q, ...a); this.imageSmoothingEnabled = antes;
  };
}
if (TESTE.has('liso2')) { const faz = CORPO.faz; CORPO.faz = function (...a) { const im = faz.apply(this, a); im.fino = RUA.alisa(im); return im; }; bonecos.clear(); }

// ---------- cenário liso ----------
// Mesmas fases e mesmas medidas, com o dobro de pontos na tela e formas de verdade no lugar dos quadradinhos.
const LISO = {
  E: 2,
  folha(w, h, f) { const cv = document.createElement('canvas'); cv.width = w * this.E; cv.height = h * this.E; cv.liso = this.E; const s = cv.getContext('2d'); s.scale(this.E, this.E); s.lineJoin = s.lineCap = 'round'; f(s); return cv; },
  sorte(v) { return () => (v = (v * 16807) % 2147483647) / 2147483647; },
  grad(s, y0, y1, cores) { const d = s.createLinearGradient(0, y0, 0, y1); cores.forEach((c, i) => d.addColorStop(i / (cores.length - 1), c)); return d; },
  caixa(s, q, x, y, w, h, r = 1.5) { s.fillStyle = q; s.beginPath(); s.roundRect(x, y, w, h, r); s.fill(); },
  bola(s, q, x, y, rx, ry = rx) { s.fillStyle = q; s.beginPath(); s.ellipse(x, y, rx, ry, 0, 0, 6.29); s.fill(); },
  TEMAS: [
    { ceu: ['#3b2160', '#8a3a70', '#e0705a', '#ffb066'], morro: ['#7a3a68', '#54285a'], casas: ['#6e3766', '#7d4070', '#5f2f5e'], perto: ['#46234f', '#522a5a', '#3b1d46'], luz: '#ffcf70', astro: '#ffe2a0' },
    { ceu: ['#0b0d2c', '#171c4c', '#2b3476', '#46509a'], morro: ['#1f2556', '#171b42'], casas: ['#262d62', '#2d3570', '#1f2552'], perto: ['#141838', '#1a1f45', '#10132e'], luz: '#ffd65c', astro: '#f3f5ff' },
    { ceu: ['#4fb0ea', '#8fd2f4', '#c8ecf6', '#eefaf4'], morro: ['#8cc7ae', '#74b299'], casas: ['#dfc3b4', '#e8d0b8', '#d6b8b0'], perto: ['#c3a3a6', '#cfb1aa', '#b6989e'], luz: '#8f7c94', astro: '#fff8d6' },
    { ceu: ['#333b50', '#4b556d', '#68748c', '#8b96a8'], morro: ['#4a5468', '#3d4658'], casas: ['#535c72', '#5c667c', '#4b5468'], perto: ['#353d50', '#3e475b', '#2e3546'], luz: '#ffd98a', astro: null },
  ],
  ceu(W, H, k) {
    const T = this.TEMAS[k]; return this.folha(W, H, (s) => {
      const r = this.sorte(31 + k * 97); s.fillStyle = this.grad(s, 0, H * .72, T.ceu); s.fillRect(0, 0, W, H);
      if (T.astro) { const d = s.createRadialGradient(W * .78, 52, 4, W * .78, 52, 60); d.addColorStop(0, T.astro); d.addColorStop(.22, T.astro + '66'); d.addColorStop(1, T.astro + '00'); s.fillStyle = d; s.fillRect(W * .78 - 60, 0, 120, 120); this.bola(s, T.astro, W * .78, 52, 14); }
      if (k === 1) for (let i = 0; i < 70; i++) this.bola(s, i % 4 ? 'rgba(200,208,255,.55)' : '#ffffff', r() * W, r() * 100, i % 4 ? .5 : .8);
      if (k !== 1) for (let i = 0; i < 5; i++) { const x = r() * W, y = 34 + r() * 46; for (let j = 0; j < 4; j++) this.bola(s, k === 3 ? 'rgba(220,228,240,.10)' : 'rgba(255,255,255,.2)', x + j * 11, y - (j % 2) * 4, 12 - (j % 3) * 2, 5); }
      for (const [q, b, a, f] of [[T.morro[0], 104, 24, 74], [T.morro[1], 122, 16, 48]]) { s.fillStyle = q; s.beginPath(); s.moveTo(0, H); for (let x = 0; x <= W; x += 6) s.lineTo(x, b - Math.sin(x / f + k) * a - Math.sin(x / 26) * 3); s.lineTo(W, H); s.fill(); }
      const casas = (cores, base, passo, t, luz) => { for (let y = base; y < H + 20; y += passo) for (let x = -10 - r() * 10; x < W;) {
        const w = t + r() * t, Y = y - r() * 12, q = cores[r() * 3 | 0]; this.caixa(s, q, x, Y, w, H, 1); s.fillStyle = 'rgba(255,255,255,.10)'; s.fillRect(x, Y, w, 1.2); s.fillStyle = 'rgba(0,0,0,.10)'; s.fillRect(x + w - 3, Y, 3, H);
        for (let i = 4; i < w - 6; i += 8) if (r() < .42) { s.globalAlpha = luz; this.caixa(s, T.luz, x + i, Y + 6, 3.6, 4.6, .7); s.globalAlpha = 1; }
        const e = r(); if (e < .2) { this.caixa(s, '#4d86c4', x + 3, Y - 6, 8, 6, 1.4); this.caixa(s, '#86b8e6', x + 3, Y - 6, 8, 1.6, .8); } else if (e < .32) { s.strokeStyle = 'rgba(20,14,40,.6)'; s.lineWidth = .8; s.beginPath(); s.moveTo(x + w / 2, Y); s.lineTo(x + w / 2, Y - 9); s.moveTo(x + w / 2 - 3, Y - 8); s.lineTo(x + w / 2 + 3, Y - 6.6); s.stroke(); }
        x += w + r() * 4;
      } };
      casas(T.casas, 104, 24, 14, .55); casas(T.perto, 166, 28, 20, .6);
      s.fillStyle = this.grad(s, 0, H, [T.ceu[1] + '00', T.ceu[1] + '88', T.ceu[0] + (k === 2 ? '33' : 'aa')]); s.fillRect(0, 0, W, H);
    });
  },
  // Peças da laje: tijolo com luz em cima, tábua com veio, colchão, caco de vidro e serra.
  pecas() {
    const tijolo = (topo, k) => this.folha(16, 16, (s) => {
      const r = this.sorte(7 + k * 13); s.fillStyle = '#7d3230'; s.fillRect(0, 0, 16, 16); s.save(); s.beginPath(); s.rect(0, 0, 16, 16); s.clip();
      for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? -4 : 0; x < 16; x += 8) { const q = ['#cc6146', '#bf553e', '#d66f50', '#b54b38'][r() * 4 | 0]; this.caixa(s, q, x + .3, y + .3, 7.4, 3.4, .8); s.fillStyle = 'rgba(255,220,190,.22)'; s.fillRect(x + 1, y + .5, 6, .7); }
      s.restore(); if (topo) { s.fillStyle = this.grad(s, 0, 4.4, ['#fff6e6', '#ddcdb4']); s.fillRect(0, 0, 16, 4); s.fillStyle = 'rgba(60,20,30,.32)'; s.fillRect(0, 4, 16, 1.4); } });
    const t = { top: [0, 1, 2].map((k) => tijolo(true, k)), in: [0, 1, 2].map((k) => tijolo(false, k)) };
    t['='] = this.folha(16, 16, (s) => { s.fillStyle = '#1d1430'; s.fillRect(0, 0, 16, 6); s.fillStyle = this.grad(s, 0, 5, ['#ffd48a', '#e0a04a', '#b87630']); s.fillRect(0, 0, 16, 5); s.strokeStyle = 'rgba(120,66,20,.5)'; s.lineWidth = .5; for (const y of [2, 3.4]) { s.beginPath(); s.moveTo(0, y); s.quadraticCurveTo(8, y + (y > 3 ? -.8 : .8), 16, y); s.stroke(); } this.bola(s, '#7a4a20', 2, 2.6, .7); this.bola(s, '#7a4a20', 14, 2.6, .7); });
    t.I = this.folha(16, 16, (s) => { s.fillStyle = this.grad(s, 0, 6, ['#ffffff', '#dce6f4', '#b4c2d8']); s.fillRect(0, 0, 16, 6); const r = this.sorte(5); for (let i = 0; i < 22; i++) this.bola(s, i % 2 ? 'rgba(150,170,200,.35)' : '#ffffff', r() * 16, r() * 6, .7); });
    t['^'] = this.folha(16, 16, (s) => { for (const [x, y, w, i] of [[2, 8, 3, 0], [6, 3, 3.4, 1], [10, 7, 3, 0], [14, 2, 2.6, 1]]) { s.fillStyle = this.grad(s, y, 16, ['#f2fffa', i ? '#7be8bd' : '#b6f5dc', '#2f9c78']); s.beginPath(); s.moveTo(x, y); s.lineTo(x + w * .7, 16); s.lineTo(x - w * .7, 16); s.fill(); s.strokeStyle = 'rgba(255,255,255,.8)'; s.lineWidth = .5; s.beginPath(); s.moveTo(x, y + 1); s.lineTo(x - .6, 14); s.stroke(); } });
    t.B = this.folha(16, 16, (s) => { this.caixa(s, '#1d1430', 0, 0, 16, 16, 2); s.fillStyle = this.grad(s, 1, 8, ['#b8ecff', '#5db8e4']); s.fillRect(1, 1, 14, 6.4); s.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 2; i < 15; i += 4) s.fillRect(i, 1, 1.6, 6.4); s.strokeStyle = '#d5dbe8'; s.lineWidth = 1; for (const x of [4, 11]) { s.beginPath(); for (let y = 0; y <= 7; y += .5) s.lineTo(x + Math.sin(y * 2.7) * 2, 8 + y); s.stroke(); } });
    return t;
  },
  disco(k) { return this.folha(22, 22, (s) => { s.translate(11, 11); s.rotate(k * .31); s.fillStyle = '#1d1430'; const dente = (R) => { s.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .628; s.lineTo(Math.cos(a) * R, Math.sin(a) * R); s.lineTo(Math.cos(a + .35) * (R - 3), Math.sin(a + .35) * (R - 3)); } s.closePath(); s.fill(); }; dente(11); s.fillStyle = '#eef2fa'; dente(9.8); this.bola(s, '#b4bccd', 0, 0, 6); this.bola(s, '#ff5a4e', 0, 0, 2.6); }); },
  // A sala, na mesma medida de sempre (240x135).
};
if (TESTE.has('liso') || TESTE.has('liso2')) {
  LISO.on = true; const arte = REI.art, tela = setCanvas;
  REI.art = function () {
    const feito = this.ceus && this.ceus[this.W]; arte.call(this); if (feito) return;
    this.sky = this.ceus[this.W] = [0, 1, 2, 3].map((k) => LISO.ceu(this.W, this.H, k)); this.tile = LISO.pecas(); this.disc = [0, 1].map((k) => LISO.disco(k));
  };
  REI.camada = function () { // o mapa pronto, no dobro da resolução
    const G = this.grid, treme = this.mode.shaking, L = this.mapaLiso = this.mapaLiso || { cv: null, chave: '' }; this.tremendo.length = 0; let k = this.mode.id + this.cols;
    for (let r = 0; r < G.length; r++) for (let c = 0; c < this.cols; c++) { let ch = G[r][c]; if (treme && ch !== '.' && treme.call(this.mode, this, c, r)) { this.tremendo.push([c, r, ch]); ch = '.'; } k += ch; }
    if (k === L.chave) return L.cv; L.chave = k; const w = this.cols * 16 + 2, h = G.length * 16 + 2, fora = new Set(this.tremendo.map(([c, r]) => r * this.cols + c));
    if (!L.cv || L.cv.width !== w * LISO.E || L.cv.height !== h * LISO.E) L.cv = LISO.folha(w, h, () => {}); const s = L.cv.getContext('2d'); s.setTransform(LISO.E, 0, 0, LISO.E, 0, 0); s.clearRect(0, 0, w, h); s.translate(1, 1);
    for (let r = 0; r < G.length; r++) for (let c = 0; c < this.cols; c++) if (G[r][c] !== '.' && !fora.has(r * this.cols + c)) this.casa(s, c, r, G[r][c]); return L.cv;
  };
  setCanvas = function (playing) {
    if (playing && game.mode.fina) return tela(playing); const w = playing ? game.W : 480, h = w * 9 / 16, k = 2;
    if (cv.width !== w * k) { cv.width = w * k; cv.height = h * k; } g.setTransform(k, 0, 0, k, 0, 0); cv.classList.add('fina'); g.imageSmoothingEnabled = false;
  };
  // Home: o cenário é o de laje-hd.js; aqui só muda a posição dos nomes.
  Object.assign(LAJE, {
    nome(p) { const a = this.gente.get(p); return a && [a.x * 4, a.y * 4 - (a.lugar.faz === 'nada' && !a.anda ? 84 : 132)]; },
  }); LAJE.fundo = null; REI.ceus = {}; setCanvas(false);
}
