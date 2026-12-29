'use strict';
// Sala de espera: a turma na laje, com churrasco, som, cadeira e piscininha de plástico.
// Desenhada em 240x135 e ampliada 2x. x e y de cada um são os pés.
const LAJE = {
  gente: new Map(), convidados: [], fundo: null, cao: { x: 100, alvo: 60, t: 3 },
  PISCINA: { x: 203, y: 109, rx: 31, ry: 12 }, BATIDA: 60 / 122, // no ritmo da música da sala
  lugares: [
    { x: 49, y: 106, faz: 'churrasco', esq: true }, { x: 16, y: 121, faz: 'come' }, { x: 66, y: 120, faz: 'senta' }, { x: 98, y: 120, faz: 'senta', esq: true },
    { x: 113, y: 104, faz: 'danca' }, { x: 153, y: 103, faz: 'danca' }, { x: 128, y: 119, faz: 'danca' }, { x: 158, y: 121, faz: 'danca' },
    { x: 191, y: 109, faz: 'nada' }, { x: 214, y: 111, faz: 'nada', esq: true },
  ],
  falas: { churrasco: ['Sai a primeira!', 'Tá no ponto', 'Cadê o carvão?'], come: ['Que delícia', 'Tem farofa?'], senta: ['kkkkk', 'Aí eu falei...', 'Hoje eu ganho'], danca: ['Solta o som!', 'Olha o passinho', 'Eita!'], nada: ['Tá geladinha', 'Vem pra água!'] },

  livre() { const uso = [...this.gente.values()].map((a) => a.lugar), v = this.lugares.filter((l) => !uso.includes(l)); return v[Math.random() * v.length | 0]; },
  step(dt) {
    // Enquanto falta gente, uns convidados (sem nome) animam a laje. Eles saem quando a turma chega.
    const faltam = Math.max(0, 4 - players.length);
    while (this.convidados.length > faltam) this.convidados.pop();
    while (this.convidados.length < faltam) { const uso = this.convidados.map((q) => q.fant % ELA); let f; do f = Math.random() * FANTASIAS.length | 0; while (uso.includes(f)); this.convidados.push({ fant: f + (Math.random() < .5 ? ELA : 0), skin: 0, convidado: true }); }
    const cores = new Set(players.map((p) => p.skin)); for (const q of this.convidados) { if (cores.has(q.skin)) q.skin = COLORS.findIndex((_, i) => !cores.has(i)); cores.add(q.skin); }
    const todos = [...players, ...this.convidados];
    for (const p of this.gente.keys()) if (!todos.includes(p)) this.gente.delete(p);
    for (const p of todos) {
      let a = this.gente.get(p);
      if (!a) { const lugar = this.livre(); a = { x: -14, y: 116, lugar, fica: 9 + Math.random() * 9, jeito: Math.random() * 3 | 0, fala: 2 + Math.random() * 8 }; if (p.convidado) { a.x = lugar.x; a.y = lugar.y; } this.gente.set(p, a); }
      const dx = a.lugar.x - a.x, dy = a.lugar.y - a.y, d = Math.hypot(dx, dy); a.anda = d > 1;
      if (a.anda) { const k = Math.min(1, 46 * dt / d); a.x += dx * k; a.y += dy * k; a.esq = dx < 0; continue; }
      a.esq = !!a.lugar.esq;
      if ((a.fica -= dt) < 0) { const l = this.livre(); if (l) a.lugar = l; a.fica = 9 + Math.random() * 10; a.jeito = Math.random() * 3 | 0; }
      if ((a.fala -= dt) < -2.4) a.fala = 7 + Math.random() * 12; else if (a.fala < 0 && a.fala + dt >= 0) { const f = this.falas[a.lugar.faz]; a.txt = f[Math.random() * f.length | 0]; }
    }
    const c = this.cao; if (Math.abs(c.alvo - c.x) > 1) { c.x += Math.sign(c.alvo - c.x) * 20 * dt; c.esq = c.alvo < c.x; } else if ((c.t -= dt) < 0) { c.t = 3 + Math.random() * 6; c.alvo = 34 + Math.random() * 130; }
  },

  R(q, x, y, w, h) { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), w, h); },
  oval(q, x, y, rx, ry) { g.fillStyle = q; for (let i = -ry; i <= ry; i++) { const w = Math.round(rx * Math.sqrt(1 - (i / (ry + .5)) ** 2)); g.fillRect(x - w, y + i, w * 2, 1); } },
  cenario() {
    REI.art(); const cv = this.fundo = document.createElement('canvas'); cv.width = 240; cv.height = 135; const s = cv.getContext('2d'), R = (q, x, y, w, h) => { s.fillStyle = q; s.fillRect(x, y, w, h); };
    s.drawImage(REI.sky[0], 100, 44, 240, 135, 0, 0, 240, 135);
    // Piso de cimento, mureta de tijolo e caixa d'água.
    R('#77627f', 0, 84, 240, 51); for (let y = 0; y < 5; y++) { R('#69556f', 0, 88 + y * y * 2 + y * 4, 240, 1); } for (let x = -80; x < 320; x += 26) for (let y = 84; y < 135; y++) R('#69556f', Math.round(120 + (x - 120) * (1 + (y - 84) / 110)), y, 1, 1);
    for (let x = 0; x < 240; x += 8) for (let y = 0; y < 3; y++) { R('#7a3540', x, 74 + y * 4, 8, 4); R(['#b9533f', '#a94737', '#c05a44'][(x / 8 + y) % 3], x + (y % 2 ? 0 : 0), 74 + y * 4, 7, 3); } R('#1d1430', 0, 70, 240, 1); R('#e8dccb', 0, 71, 240, 3); R('rgba(29,20,48,.35)', 0, 86, 240, 2);
  },
  caixa(x, y) { // paredão de som
    const R = this.R, k = 1 - clock % this.BATIDA / this.BATIDA, b = k > .6 ? 1 : 0; R('#1d1430', x - 15, y - 34, 30, 35); R('#3a3158', x - 14, y - 33, 28, 33); R('#ffd23f', x - 14, y - 33, 28, 1);
    for (const [a, h, r] of [[-7, -9, 5], [7, -9, 5], [-7, -23, 5], [7, -23, 5]]) { this.oval('#1d1430', x + a, y + h, r + b, r + b); this.oval('#6d5a94', x + a, y + h, r - 2 + b, r - 2 + b); this.oval('#ffd23f', x + a, y + h, 1, 1); }
  },
  churrasqueira(x, y) {
    const R = this.R, f = Math.floor(clock * 8); R('#1d1430', x - 13, y - 21, 26, 22); R('#c0573f', x - 12, y - 14, 24, 14); for (let i = 0; i < 3; i++) R('#8a3b34', x - 12, y - 10 + i * 4, 24, 1);
    R('#2a2340', x - 12, y - 20, 24, 6); for (let i = 0; i < 7; i++) R((i + f) % 3 ? '#ff5a2e' : '#ffd23f', x - 10 + i * 3, y - 16, 2, 2); R('#aab2c5', x - 13, y - 21, 26, 1);
    for (let i = 0; i < 4; i++) { R('#e8d5a8', x - 9 + i * 6, y - 25, 1, 8); R(i % 2 ? '#8f3b22' : '#b5502b', x - 10 + i * 6, y - 23, 3, 4); }
    for (let i = 0; i < 5; i++) { const t = (clock * .45 + i / 5) % 1; g.globalAlpha = .45 * (1 - t); R('#e8dce8', x - 4 + Math.sin(t * 6 + i) * 5 + t * 8, y - 28 - t * 34, 3 + t * 5 | 0, 3 + t * 4 | 0); } g.globalAlpha = 1;
  },
  cadeira(x, y, esq) { const R = this.R, d = esq ? 1 : -1; R('#1d1430', x - 9, y - 9, 18, 10); R('#f2f4fa', x - 8, y - 8, 16, 3); for (const a of [-8, 6]) R('#c9d2e4', x + a, y - 5, 2, 6); R('#1d1430', x + d * 9 - 2, y - 21, 5, 16); R('#f2f4fa', x + d * 9 - 1, y - 20, 3, 14); },
  mesa(x, y) { const R = this.R; R('#1d1430', x - 9, y - 12, 18, 3); R('#ffd23f', x - 8, y - 12, 16, 2); R('#c98716', x - 1, y - 9, 2, 9); R('#e63b5a', x - 5, y - 17, 3, 5); R('#8fd0ff', x + 2, y - 16, 3, 4); },
  cachorro() { // o vira-lata caramelo
    const c = this.cao, R = this.R, anda = Math.abs(c.alvo - c.x) > 1, k = anda ? Math.floor(clock * 8) % 2 : 0, x = Math.round(c.x), y = 125, d = c.esq ? -1 : 1, P = (q, a, b, w, h) => R(q, d > 0 ? x + a : x - a - w, y + b, w, h);
    R('rgba(20,14,34,.35)', x - 8, y - 1, 16, 2); P('#1d1430', -8, -9, 15, 7); P('#d99a4e', -7, -8, 12, 5); for (const a of [-6, -3, 1, 4]) P('#c07f38', a, -3, 2, (a + 6) % 2 === k ? 2 : 3); P('#1d1430', 3, -14, 10, 8); P('#e0a65c', 4, -13, 7, 6); P('#8a5a30', 4, -14, 2, 4); P('#1d1430', 8, -11, 1, 2); P('#1d1430', 11, -10, 2, 2); P('#d99a4e', -10, -11 - Math.floor(clock * 10) % 2, 2, 4);
  },
  piscina(frente) {
    const { x, y, rx, ry } = this.PISCINA;
    if (!frente) { this.oval('#1d1430', x, y + 4, rx + 5, ry + 5); this.oval('#3f8fe0', x, y + 3, rx + 4, ry + 4); this.oval('#ffe27a', x, y, rx + 4, ry + 4); this.oval('#ffffff', x, y, rx + 2, ry + 2); this.oval('#4fc3f0', x, y, rx, ry); for (let i = 0; i < 7; i++) this.R('#b8ecff', x - 22 + i * 7 + Math.sin(clock * 2 + i) * 2, y - 7 + i * 5 % 14, 5, 1); this.oval('#ffd23f', x + 1, y - 7, 3, 2); this.R('#ffd23f', x + 2, y - 12, 4, 4); this.R('#ff9838', x + 6, y - 10, 2, 1); this.R('#1d1430', x + 4, y - 11, 1, 1); return; }
    // Borda da frente, por cima de quem está dentro.
    for (let i = 4; i <= ry + 4; i++) { const w = Math.round((rx + 4) * Math.sqrt(1 - (i / (ry + 4.5)) ** 2)), v = i <= ry ? Math.round(rx * Math.sqrt(1 - (i / (ry + .5)) ** 2)) : 0; g.fillStyle = '#ffe27a'; g.fillRect(x - w, y + i, w - v, 1); g.fillRect(x + v, y + i, w - v, 1); }
    for (let i = -2; i < 3; i++) this.R(i % 2 ? '#ff5a4e' : '#ffffff', x + i * 11 - 2, y + ry + 1 - Math.abs(i), 4, 2);
  },
  pessoa(p, a) {
    const { x: X, y: Y, rx, ry } = this.PISCINA, b = clock / this.BATIDA + p.skin * .13, tempo = Math.floor(b), k = b % 1, na = ((a.x - X) / rx) ** 2 + ((a.y - Y) / ry) ** 2 < 1, faz = a.anda ? 'anda' : a.lugar.faz;
    let passo = 0, esq = a.esq, costas = false, sobe = 0, x = a.x, w = 34, h = 27;
    if (faz === 'anda') passo = 1 + Math.floor(clock * 9) % 2;
    else if (faz === 'danca') {
      passo = 1 + tempo % 2; sobe = Math.sin(k * Math.PI) * 3;
      if (a.jeito === 0) { esq = tempo % 4 > 1; x += (tempo % 4 > 1 ? -1 : 1) * (k < .5 ? k * 6 : 3); } // dois para lá, dois para cá
      else if (a.jeito === 1) { sobe = Math.sin(k * Math.PI) * 7; if (k < .15) { w = 38; h = 24; } esq = tempo % 2 > 0; } // pulinho
      else { const v = Math.floor(b * 2) % 8; costas = v === 1 || v === 2; esq = v === 2 || v === 3; } // giro
    } else if (faz === 'senta') sobe = 6 + (Math.sin(clock * 3 + p.skin) > .6 ? 1 : 0);
    else if (faz === 'churrasco') { costas = Math.floor(clock * .4 + p.skin) % 3 === 2; sobe = Math.floor(clock * 2) % 2; }
    else if (faz === 'come') sobe = Math.floor(clock * 3) % 2;
    const im = makeSprite(p.fant, p.skin, esq, passo, costas); x = Math.round(x); const y = Math.round(a.y - sobe);
    if (na) { const m = Math.round(Math.sin(clock * 2.4 + p.skin) * 1.5); g.drawImage(im, 0, 0, 34, 19, x - 17, y - 16 + m, 34, 19); this.oval('#b8ecff', x, y + 3, 11, 1); this.oval('#4fc3f0', x, y + 4, 9, 1); return; }
    if (faz !== 'senta') this.R('rgba(20,14,34,.35)', x - 8, a.y - 1, 16, 3);
    g.drawImage(im, x - (w >> 1), y - h + 2, w, h);
    if (faz === 'churrasco' && !costas) { this.R('#e8ecf5', x - 14, y - 12 - Math.floor(clock * 4) % 2 * 2, 7, 1); this.R('#aab2c5', x - 16, y - 14 - Math.floor(clock * 4) % 2 * 2, 3, 4); }
    if (faz === 'come') { this.R('#e8d5a8', x + 8, y - 14, 1, 9); this.R('#b5502b', x + 7, y - 13, 3, 4); }
  },
  luzes() { for (let i = 0; i <= 17; i++) { const x = i * 10, y = 64 + Math.round(Math.sin(i / 17 * Math.PI * 2 - .4) ** 2 * 5); this.R('#1d1430', x, y - 1, 10, 1); this.R(Math.floor(clock * 2 + i) % 4 ? COLORS[i % 8].c : '#fff3df', x + 4, y, 3, 3); } },
  draw() {
    if (!this.fundo) this.cenario();
    g.save(); g.scale(2, 2); g.drawImage(this.fundo, 0, 0); this.luzes();
    const f = [[88, () => this.caixa(133, 91)], [100, () => this.churrasqueira(27, 102)], [90, () => this.piscina(false)], [this.PISCINA.y + 4, () => this.piscina(true)], [119, () => this.cadeira(66, 121)], [119, () => this.cadeira(98, 121, true)], [119.5, () => this.mesa(82, 121)], [125, () => this.cachorro()]];
    for (const [p, a] of this.gente) f.push([a.y + .2, () => this.pessoa(p, a)]);
    f.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    g.restore();
    // Balõezinhos de conversa.
    g.font = '8px Pixel, monospace'; g.textAlign = 'center';
    for (const [, a] of this.gente) if (a.txt && a.fala < 0 && !a.anda) {
      const w = Math.ceil(g.measureText(a.txt).width) + 10, x = Math.round(Math.max(w / 2 + 4, Math.min(474 - w / 2, a.x * 2))), y = Math.round(a.y * 2 - (a.lugar.faz === 'nada' ? 58 : 82));
      g.fillStyle = '#1d1430'; g.fillRect(x - w / 2 - 2, y - 2, w + 4, 18); g.fillRect(a.x * 2 - 4, y + 14, 8, 6); g.fillStyle = '#fff3df'; g.fillRect(x - w / 2, y, w, 14); g.fillRect(a.x * 2 - 2, y + 13, 4, 5); g.fillStyle = '#1d1430'; g.fillText(a.txt, x, y + 11);
    }
  },
  // Onde fica o nome de cada jogador, em pixels da tela.
  nome(p) { const a = this.gente.get(p); return a && [a.x * 2, a.y * 2 - (a.lugar.faz === 'nada' && !a.anda ? 42 : 62)]; },
};
