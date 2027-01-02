'use strict';
// Sala de espera: a turma na laje, com churrasco, som, cadeira e piscininha de plástico.
// Desenhada em 240x135 e ampliada 2x. x e y de cada um são os pés.
const LAJE = {
  gente: new Map(), convidados: [], cao: { x: 100, alvo: 60, t: 3 }, gato: { x: 100, alvo: 100, t: 4, faz: 'senta', cor: 0 },
  cena: { hora: 0, favela: false, muro: 0 },
  PISCINA: { x: 203, y: 109, rx: 31, ry: 12 }, BATIDA: 60 / 122, // no ritmo da música da sala
  lugares: [
    { x: 49, y: 106, faz: 'churrasco', esq: true }, { x: 16, y: 121, faz: 'come' }, { x: 66, y: 120, faz: 'senta' }, { x: 98, y: 120, faz: 'senta', esq: true },
    { x: 113, y: 104, faz: 'danca' }, { x: 153, y: 103, faz: 'danca' }, { x: 128, y: 119, faz: 'danca' }, { x: 158, y: 121, faz: 'danca' },
    { x: 191, y: 109, faz: 'nada' }, { x: 214, y: 111, faz: 'nada', esq: true },
    { x: 84, y: 100, faz: 'pipa', ceu: [134, 46] }, { x: 163, y: 101, faz: 'pipa', ceu: [163, 50] },
  ],
  falas: { churrasco: ['Sai a primeira!', 'Tá no ponto', 'Cadê o carvão?'], come: ['Que delícia', 'Tem farofa?'], senta: ['kkkkk', 'Aí eu falei...', 'Hoje eu ganho'], danca: ['Solta o som!', 'Olha o passinho', 'Eita!'], nada: ['Tá geladinha', 'Vem pra água!'], pipa: ['Dá linha!', 'Olha a rabiola', 'Sem cerol, hein'] },
  // Cada volta para a sala sorteia outra laje: hora do dia, morro ou favela ao fundo, e a mureta.
  troca() { const antes = JSON.stringify(this.cena), n = (k) => Math.random() * k | 0; do this.cena = { hora: n(3), favela: Math.random() < .6, muro: n(3) }; while (JSON.stringify(this.cena) === antes); this.gato.cor = n(3); },

  livre() { const uso = [...this.gente.values()].map((a) => a.lugar), v = this.lugares.filter((l) => !uso.includes(l)), pipas = v.filter((l) => l.faz === 'pipa'); if (pipas.length === 2 && Math.random() < .5) return pipas[Math.random() * 2 | 0]; return v[Math.random() * v.length | 0]; },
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
    const q = this.gato;
    if (Math.abs(q.alvo - q.x) > 1) { q.x += Math.sign(q.alvo - q.x) * 16 * dt; q.esq = q.alvo < q.x; q.faz = 'anda'; }
    else { if (q.faz === 'anda') q.faz = Math.random() < .4 ? 'dorme' : 'senta'; if ((q.t -= dt) < 0) { q.t = 5 + Math.random() * 8; q.alvo = Math.random() < .5 ? 60 + Math.random() * 48 : 156 + Math.random() * 18; // não para atrás da caixa de som
      } }
    const c = this.cao; if (Math.abs(c.alvo - c.x) > 1) { c.x += Math.sign(c.alvo - c.x) * 20 * dt; c.esq = c.alvo < c.x; } else if ((c.t -= dt) < 0) { c.t = 3 + Math.random() * 6; c.alvo = 34 + Math.random() * 130; }
  },

  R(q, x, y, w, h) { g.fillStyle = q; g.fillRect(Math.round(x), Math.round(y), w, h); },
  oval(q, x, y, rx, ry) { g.fillStyle = q; for (let i = -ry; i <= ry; i++) { const w = Math.round(rx * Math.sqrt(1 - (i / (ry + .5)) ** 2)); g.fillRect(x - w, y + i, w * 2, 1); } },
  cachorro() { // o vira-lata caramelo
    const c = this.cao, R = this.R, anda = Math.abs(c.alvo - c.x) > 1, k = anda ? Math.floor(clock * 8) % 2 : 0, x = Math.round(c.x), y = 125, d = c.esq ? -1 : 1, P = (q, a, b, w, h) => R(q, d > 0 ? x + a : x - a - w, y + b, w, h);
    R('rgba(20,14,34,.35)', x - 8, y - 1, 16, 2); P('#1d1430', -8, -9, 15, 7); P('#d99a4e', -7, -8, 12, 5); for (const a of [-6, -3, 1, 4]) P('#c07f38', a, -3, 2, (a + 6) % 2 === k ? 2 : 3); P('#1d1430', 3, -14, 10, 8); P('#e0a65c', 4, -13, 7, 6); P('#8a5a30', 4, -14, 2, 4); P('#1d1430', 8, -11, 1, 2); P('#1d1430', 11, -10, 2, 2); P('#d99a4e', -10, -11 - Math.floor(clock * 10) % 2, 2, 4);
  },
  bichano() { // o gato em cima do muro
    const q = this.gato, R = this.R, [a, b] = [['#f0913a', '#c4662a'], ['#3b3752', '#262338'], ['#c9cede', '#9aa2ba']][q.cor], x = Math.round(q.x), y = 71, d = q.esq ? -1 : 1, P = (k, i, j, w, h) => R(k, d > 0 ? x + i : x - i - w, y + j, w, h), rabo = Math.round(Math.sin(clock * 2.5) * 2);
    if (q.faz === 'dorme') { P('#1d1430', -7, -6, 14, 6); P(a, -6, -5, 12, 5); P(b, -3, -5, 1, 3); P(b, 0, -5, 1, 3); P(a, 3, -7, 2, 2); P('#1d1430', 3, -3, 2, 1); P(b, -6, -1, 7, 1); if (clock % 3 < 1.6) { const s = clock % 3 * 5 | 0; P('#ffffff', 8, -10 - s, 3, 1); P('#ffffff', 9, -9 - s, 1, 1); P('#ffffff', 8, -8 - s, 3, 1); } return; }
    const pisca = clock % 4 < .15;
    if (q.faz === 'anda') { const k = Math.floor(clock * 7) % 2; P('#1d1430', -8, -8, 14, 6); P(a, -7, -7, 12, 4); for (const i of [-4, -1]) P(b, i, -7, 1, 3); for (const i of [-6, -3, 1, 3]) P(a, i, -3, 1, (i + 6) % 2 === k ? 2 : 3); P(a, -9, -12 + (rabo >> 1), 2, 6); }
    else { P('#1d1430', -5, -9, 9, 9); P(a, -4, -8, 7, 8); P('#ffffff', 1, -5, 2, 4); P(b, -4, -6, 2, 1); P(b, -4, -4, 2, 1); P(a, -7, -1 , 4, 2); P(a, -8, -3 + (rabo > 0 ? 1 : 0), 2, 4); P(a, -6 + rabo, 3, 2, 5); }
    P('#1d1430', 1, -14, 9, 8); P(a, 2, -13, 7, 6); P(a, 2, -15, 2, 2); P(a, 7, -15, 2, 2); P('#ffb3c0', 6, -9, 1, 1); if (!pisca) { P('#d8f25a', 4, -11, 1, 2); P('#d8f25a', 7, -11, 1, 2); }
  },
  pipas() {
    let n = 0;
    for (const [p, a] of this.gente) if (a.lugar.faz === 'pipa' && !a.anda) {
      const [cx, cy] = a.lugar.ceu, t = clock + n++ * 2.3, x = cx + Math.sin(t * .7) * 7 + Math.sin(t * 1.9) * 2, y = cy + Math.cos(t * .9) * 7, mx = a.x + (cx > a.x ? 7 : -7), my = a.y - 17, c = COLORS[p.skin], im = this.pipa(p.skin);
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = .5; g.beginPath(); g.moveTo(mx, my); g.quadraticCurveTo((mx + x) / 2, (my + y) / 2 + 9, x, y); g.stroke(); g.lineWidth = 1;
      for (let i = 1; i < 8; i++) this.R(i % 2 ? c.c : '#fff3df', x - 1 + Math.sin(t * 5 - i * .8) * i * .6, y + 6 + i * 2, 2, 2); // rabiola
      g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(Math.sin(t * 1.9) * .25); g.drawImage(im, -7, -8); g.restore();
    }
  },
  pipa(k) {
    const T = this.pipasProntas = this.pipasProntas || {}; if (T[k]) return T[k];
    const cv = T[k] = document.createElement('canvas'); cv.width = 14; cv.height = 16; const s = cv.getContext('2d'), c = COLORS[k];
    for (let y = 0; y < 16; y++) { const w = y < 7 ? y + 1 : Math.max(0, Math.round((15 - y) * .85)); s.fillStyle = '#1d1430'; s.fillRect(7 - w, y, w * 2, 1); if (w > 1) { s.fillStyle = y < 7 ? c.c : c.d; s.fillRect(8 - w, y, w - 1, 1); s.fillStyle = y < 7 ? '#fff3df' : c.c; s.fillRect(7, y, w - 1, 1); } }
    return cv;
  },
  pessoa(p, a) {
    const { x: X, y: Y, rx, ry } = this.PISCINA, b = clock / this.BATIDA + p.skin * .13, tempo = Math.floor(b), k = b % 1, na = ((a.x - X) / rx) ** 2 + ((a.y - Y) / ry) ** 2 < 1, faz = a.anda ? 'anda' : a.lugar.faz;
    let passo = 0, esq = a.esq, costas = false, sobe = 0, x = a.x, w = 34, h = 31;
    if (faz === 'anda') passo = 1 + Math.floor(clock * 9) % 2;
    else if (faz === 'danca') {
      passo = 1 + tempo % 2; sobe = Math.sin(k * Math.PI) * 3;
      if (a.jeito === 0) { esq = tempo % 4 > 1; x += (tempo % 4 > 1 ? -1 : 1) * (k < .5 ? k * 6 : 3); } // dois para lá, dois para cá
      else if (a.jeito === 1) { sobe = Math.sin(k * Math.PI) * 7; if (k < .15) { w = 38; h = 28; } esq = tempo % 2 > 0; } // pulinho
      else { const v = Math.floor(b * 2) % 8; costas = v === 1 || v === 2; esq = v === 2 || v === 3; } // giro
    } else if (faz === 'senta') sobe = 6 + (Math.sin(clock * 3 + p.skin) > .6 ? 1 : 0);
    else if (faz === 'churrasco') { costas = Math.floor(clock * .4 + p.skin) % 3 === 2; sobe = Math.floor(clock * 2) % 2; }
    else if (faz === 'pipa') { costas = Math.floor(clock * .3 + p.skin) % 4 !== 3; sobe = Math.sin(clock * 5 + p.skin) > .7 ? 1 : 0; esq = a.lugar.ceu[0] < a.x; }
    else if (faz === 'come') sobe = Math.floor(clock * 3) % 2;
    const im = makeSprite(p.fant, p.skin, esq, passo, costas); x = Math.round(x); const y = Math.round(a.y - sobe);
    if (na) { const m = Math.round(Math.sin(clock * 2.4 + p.skin) * 1.5); g.drawImage(im, 0, 0, 34, 19, x - 17, y - 16 + m, 34, 19); this.oval('#b8ecff', x, y + 3, 11, 1); this.oval('#4fc3f0', x, y + 4, 9, 1); return; }
    if (faz !== 'senta') this.R('rgba(20,14,34,.35)', x - 8, a.y - 1, 16, 3);
    g.drawImage(im, x - (w >> 1), y - h + 2, w, h);
    if (faz === 'churrasco' && !costas) { this.R('#e8ecf5', x - 14, y - 12 - Math.floor(clock * 4) % 2 * 2, 7, 1); this.R('#aab2c5', x - 16, y - 14 - Math.floor(clock * 4) % 2 * 2, 3, 4); }
    if (faz === 'come') { this.R('#e8d5a8', x + 8, y - 14, 1, 9); this.R('#b5502b', x + 7, y - 13, 3, 4); }
  },
  draw() {
    LAJEHD.draw(); this.baloes();
  },
  baloes() {
    g.font = '8px Pixel, monospace'; g.textAlign = 'center';
    for (const [, a] of this.gente) if (a.txt && a.fala < 0 && !a.anda) {
      const w = Math.ceil(g.measureText(a.txt).width) + 10, x = Math.round(Math.max(w / 2 + 4, Math.min(474 - w / 2, a.x * 2))), y = Math.round(a.y * 2 - (a.lugar.faz === 'nada' ? 58 : 82));
      g.fillStyle = '#1d1430'; g.fillRect(x - w / 2 - 2, y - 2, w + 4, 18); g.fillRect(a.x * 2 - 4, y + 14, 8, 6); g.fillStyle = '#fff3df'; g.fillRect(x - w / 2, y, w, 14); g.fillRect(a.x * 2 - 2, y + 13, 4, 5); g.fillStyle = '#1d1430'; g.fillText(a.txt, x, y + 11);
    }
  },
  // Onde fica o nome de cada jogador, em pixels da tela.
  nome(p) { const a = this.gente.get(p); return a && [a.x * 2, a.y * 2 - (a.lugar.faz === 'nada' && !a.anda ? 42 : 66)]; },
};
LAJE.troca();
