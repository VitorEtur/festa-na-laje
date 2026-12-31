'use strict';
// COBRINHA: cabeça do personagem, corpo de cobra. Arena vista de cima, com a câmera mais longe que nas outras provas.

const COBRA = {
  X0: 10, X1: 630, Y0: 48, Y1: 326, // onde a cabeça pode andar (tela de 640x360)
  SEG: 7, PONTO: 3.5,               // distância entre gomos / entre pontos guardados do caminho
  im: {}, bolas: new Map(), cabecas: new Map(),
  comp(tam) { return tam <= 40 ? tam : Math.round(40 + (tam - 40) * .4); }, // gomos no chão: depois de 40 estica mais devagar, para caber todo mundo na laje
  raio(tam) { return Math.min(11, 7 + Math.floor(tam / 14)); },
  bola(cor, r) { const k = cor + r; let c = this.bolas.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = r * 2 + 1; const s = c.getContext('2d'); bolota(s, cor, r, r, r); this.bolas.set(k, c); } return c; },
  gomo(cor, r) { const k = 'g' + cor + r; let c = this.bolas.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = r * 2 + 1; const s = c.getContext('2d'); bolota(s, cor, r, r, r); s.fillStyle = 'rgba(255,255,255,.35)'; s.fillRect(r - (r >> 1), r - (r >> 1) - 1, 3, 2); this.bolas.set(k, c); } return c; },
  bolinha(cor) { const k = 'c' + cor; let c = this.bolas.get(k); if (!c) { c = document.createElement('canvas'); c.width = c.height = 11; const s = c.getContext('2d'); bolota(s, '#1d1430', 5, 5, 5); bolota(s, cor, 5, 5, 4); s.fillStyle = '#ffffff'; s.fillRect(3, 3, 2, 2); this.bolas.set(k, c); } return c; },
  // Só a cabeça do boneco, com chapéu e cabelo.
  cabeca(fant, cor, esq, costas) {
    const k = [fant, cor, esq, costas].join('/'); let c = this.cabecas.get(k); if (c) return c;
    c = document.createElement('canvas'); c.width = 34; c.height = 18; c.getContext('2d').drawImage(makeSprite(fant, cor, esq, 0, costas), 0, 0); this.cabecas.set(k, c); return c;
  },
  gomos(p) { const v = [], n = this.comp(p.tam); for (let i = 1; i <= n; i++) { const q = p.rastro[Math.min(p.rastro.length - 1, i * this.SEG / this.PONTO | 0)]; if (q) v.push(q); } return v; },
  // v: gomos da cabeça para o rabo, em [x, y].
  desenha(g, v, x, y, r, cor, fant, skin, ang, brilho) {
    const bota = (q, a, b, z) => g.drawImage(this.bola(q, z), Math.round(a) - z, Math.round(b) - z), n = v.length, fino = (i) => Math.max(3, r - Math.max(0, 3 - (n - 1 - i)));
    g.globalAlpha = .28; for (let i = n - 1; i >= 0; i -= 2) bota('#1d1430', v[i][0] + 2, v[i][1] + 5, fino(i)); g.globalAlpha = 1;
    for (let i = n - 1; i >= 0; i--) bota(brilho || '#1d1430', v[i][0], v[i][1], fino(i) + 1);
    for (let i = n - 1; i >= 0; i--) { const z = fino(i); g.drawImage(this.gomo(i % 4 < 2 ? cor.c : cor.d, z), Math.round(v[i][0]) - z, Math.round(v[i][1]) - z); }
    if (n) { const [a, b] = v[n - 1], t = Math.round(Math.sin(clock * 22)); g.fillStyle = '#1d1430'; g.fillRect(Math.round(a) - 3 + t, Math.round(b) - 3, 6, 6); g.fillStyle = '#ffd23f'; g.fillRect(Math.round(a) - 2 + t, Math.round(b) - 2, 4, 4); } // guizo
    const c = Math.cos(ang), s = Math.sin(ang);
    if (Math.floor(clock * 3 + skin) % 3 === 0 && s > -.75) { const lx = x + c * (r + 5), ly = y + 3 + s * (r + 3); g.fillStyle = '#ff4a5e'; for (let i = 0; i < 6; i++) g.fillRect(Math.round(lx + c * i), Math.round(ly + s * i), 2, 2); for (const e of [-1, 1]) g.fillRect(Math.round(lx + c * 7 - s * e * 2), Math.round(ly + s * 7 + c * e * 2), 2, 2); } // língua
    g.drawImage(this.cabeca(fant, skin, c < 0, s < -.75), Math.round(x) - 17, Math.round(y) - 12);
  },
  // Comidas de festa na laje.
  arte(k) {
    return this.im[k] || (this.im[k] = pixels({
      coxinha: ['....kk....', '...kook...', '...kyok...', '..kyyook..', '..kywyok..', '.kyyyyook.', 'kyywyyyook', 'kyyyyyyook', '.kooooook.', '..kkkkkk..'],
      brigadeiro: ['..kkkkkk..', '.kbbrbbyk.', 'kbybbbbbbk', 'kbbbwbbrbk', 'kbrbbbbbbk', 'kbbbbybbbk', '.kpwpwpwk.', '.kpwpwpwk.', '..kkkkkk..'],
      latinha: ['.kkkkkk.', 'kssssssk', 'krrrrrrk', 'krwwrrrk', 'krrwwrrk', 'krrrwwrk', 'krrrrrrk', 'krrrrrrk', 'kssssssk', '.kkkkkk.'],
      espeto: ['............kk', '..........kkyk', '........kkmmk.', '.......kmmMmk.', '......kgkmmk..', '....kkmkgkk...', '...kmmMmk.....', '..krkmmk......', '.kyykkk.......', 'kyyk..........', 'kkk...........'],
    }[k], { k: '#1d1430', y: '#ffd23f', o: '#e8951f', w: '#fff3df', b: '#6b3a24', r: '#ff5a4e', p: '#ff6fa8', s: '#cfd6e6', m: '#a85532', M: '#d98350', g: '#58d05a' }));
  },
  // Laje vista de cima: piso, mureta, caixa d'água, ralo e a roupa no canto. Uma vez por clima.
  pisos: [],
  piso(tema) {
    if (this.pisos[tema]) return this.pisos[tema];
    const T = [['#8d5f6e', '#865868', '#9a6a76', 'rgba(255,140,60,.10)'], ['#3f4270', '#3a3d69', '#4a4d7e', 'rgba(20,20,70,.10)'], ['#c3b59c', '#bbad94', '#cdc0a8', 'rgba(255,255,255,0)'], ['#6d7486', '#666d7f', '#788093', 'rgba(40,60,100,.10)']][tema];
    const c = document.createElement('canvas'); c.width = 640; c.height = 360; const s = c.getContext('2d'); let n = 77 + tema * 31; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647, R = (q, x, y, w, h) => { s.fillStyle = q; s.fillRect(x, y, w, h); };
    for (let y = 36; y < 360; y += 20) for (let x = 0; x < 640; x += 20) { R(T[(x + y) / 20 & 1], x, y, 20, 20); R(T[2], x, y, 20, 1); if (rnd() < .12) R('rgba(29,20,48,.13)', x + (rnd() * 14 | 0), y + (rnd() * 14 | 0), 3 + rnd() * 5 | 0, 1); }
    for (let i = 0; i < 9; i++) bolota(s, 'rgba(29,20,48,.06)', 40 + rnd() * 560 | 0, 70 + rnd() * 230 | 0, 14 + rnd() * 16 | 0, 6 + rnd() * 8 | 0);
    bolota(s, '#1d1430', 320, 190, 9); bolota(s, '#8f98a8', 320, 190, 7); for (let i = -4; i < 5; i += 3) R('#1d1430', 315, 190 + i, 10, 1); // ralo
    R(T[3], 0, 36, 640, 324);
    const tij = (x, y, w, h) => { R('#1d1430', x, y, w, h); for (let b = y + 1, l = 0; b < y + h - 1; b += 5, l++) for (let a = x + 1 - (l % 2) * 6; a < x + w - 1; a += 12) { const x0 = Math.max(x + 1, a), x1 = Math.min(x + w - 1, a + 11); if (x1 > x0) R(rnd() < .3 ? '#c4664a' : '#b8573f', x0, b, x1 - x0, Math.min(4, y + h - 1 - b)); } };
    tij(0, 30, 640, 11); tij(0, 333, 640, 27); tij(0, 30, 6, 330); tij(634, 30, 6, 330); R('#e8dcc6', 6, 40, 628, 2); R('#e8dcc6', 0, 333, 640, 3); R('rgba(29,20,48,.25)', 6, 42, 628, 4);
    return this.pisos[tema] = c;
  },
};

PROVAS.push({
  id: 'cobra', long: true, larga: true, campo: true, topo: true, clock: true, golpe: 'TURBO', name: 'COBRINHA', tip: 'Coma tudo! Não bata no corpo dos outros', maps: [ARENA_RETA],
  TEMPO: 60, VEL: 88, GIRO: 5.2, COMECA: 6, VOLTA: 1.8, COMIDAS: 24, CUSTO: 2, // CUSTO: gomos que o turbo gasta
  init(J) {
    J.comida = []; const v = players.slice().sort(() => Math.random() - .5), n = v.length;
    v.forEach((p, i) => { const a = i / n * 6.283 + .4; p.comeu = 0; p.maior = 0; this.nasce(p, 320 + Math.cos(a) * 215, 187 + Math.sin(a) * 95, a + 1.57); p.safe = 1.5; });
    for (let i = 0; i < this.COMIDAS; i++) this.poe(J);
  },
  nasce(p, x, y, ang) { Object.assign(p, { x, y, ang, quer: ang, tam: this.COMECA, morto: 0, turbo: 0, cool: 0, safe: 2, rastro: [], think: 0, goal: null }); for (let i = 0; i < 40; i++) p.rastro.push([x - Math.cos(ang) * i * COBRA.PONTO, y - Math.sin(ang) * i * COBRA.PONTO]); this.nota(p); },
  nota(p) { p.pts = p.tam; p.note = String(p.tam); p.maior = Math.max(p.maior, p.tam); },
  poe(J) { const r = Math.random(), [k, vale] = r < .1 ? ['espeto', 3] : [['coxinha', 'brigadeiro', 'latinha'][Math.random() * 3 | 0], 1]; J.comida.push({ k, vale, x: 24 + Math.random() * 592, y: 62 + Math.random() * 250, f: Math.random() * 6 }); },
  amigo: (p, q) => REI.duplas() && p.par === q,
  passo(J, dt) {
    if (phase !== 'play') return; const falta = this.TEMPO - J.t, C = COBRA; relogio(falta);
    if (!players.some((p) => p.online)) return J.finish(null);
    for (const p of players) {
      for (const k of ['cool', 'safe', 'turbo', 'jBuf', 'wantDash']) p[k] -= dt;
      if (p.morto > 0) { if ((p.morto -= dt) <= 0) { const [x, y] = this.livre(); this.nasce(p, x, y, Math.atan2(187 - y, 320 - x)); toPhone(p, { t: 'buzz', ms: 60 }); } continue; }
      if (p.bot && (p.think -= dt) <= 0) { p.think = .09 + Math.random() * .1; this.bot(J, p); }
      if (Math.hypot(p.ix, p.iy) > .3 && p.online) p.quer = Math.atan2(p.iy, p.ix);
      const d = Math.atan2(Math.sin(p.quer - p.ang), Math.cos(p.quer - p.ang)), giro = this.GIRO * dt; p.ang += Math.max(-giro, Math.min(giro, d));
      if ((p.wantDash > 0 || p.jBuf > 0) && p.cool <= 0) { p.wantDash = p.jBuf = 0; if (p.tam > this.COMECA - 2 + this.CUSTO) { p.turbo = .6; p.cool = .8; p.safe = 0; p.tam -= this.CUSTO; this.nota(p); sfx('dash'); const q = p.rastro[Math.min(p.rastro.length - 1, C.comp(p.tam) * 2)]; J.comida.push({ k: '', cor: COLORS[p.skin].c, vale: 1, x: q[0], y: q[1], f: 0 }); } else { p.cool = .4; sfx('tick'); } }
      const v = this.VEL * (p.turbo > 0 ? 2 : 1); p.vx = Math.cos(p.ang) * v; p.vy = Math.sin(p.ang) * v; p.fx = p.vx < 0 ? -1 : 1;
      p.x = Math.max(C.X0, Math.min(C.X1, p.x + p.vx * dt)); p.y = Math.max(C.Y0, Math.min(C.Y1, p.y + p.vy * dt)); // a mureta segura, mas não mata
      let u = p.rastro[0], l; while ((l = Math.hypot(p.x - u[0], p.y - u[1])) >= C.PONTO) { u = [u[0] + (p.x - u[0]) / l * C.PONTO, u[1] + (p.y - u[1]) / l * C.PONTO]; p.rastro.unshift(u); }
      const max = Math.ceil((C.comp(p.tam) + 2) * C.SEG / C.PONTO); if (p.rastro.length > max) p.rastro.length = max;
      const r = C.raio(p.tam) + 9; J.comida = J.comida.filter((c) => { if (Math.abs(c.x - p.x) > r || Math.abs(c.y - p.y) > r || Math.hypot(c.x - p.x, c.y - p.y) > r) return true; const antes = p.tam; p.tam += c.vale; p.comeu += c.vale; this.nota(p); sfx(c.vale > 1 ? 'crown' : 'coin'); puff(c.x, c.y, 4, c.cor || '#ffd23f'); if (Math.floor(antes / 20) < Math.floor(p.tam / 20)) say(`${p.name} já está com ${p.tam}!`); return false; });
    }
    const morre = []; for (const p of players) if (p.morto <= 0 && p.safe <= 0) for (const q of players) {
      if (q === p || q.morto > 0 || this.amigo(p, q) || q.safe > 0) continue; const r = C.raio(q.tam) + 5;
      if (Math.hypot(p.x - q.x, p.y - q.y) < r + 4) { if (p.tam <= q.tam) morre.push([p, q]); break; } // cabeça com cabeça: o menor perde
      if (this.bate(q, p.x, p.y, r)) { morre.push([p, q]); break; }
    }
    for (const [p, q] of morre) if (p.morto <= 0) this.explode(J, p, q);
    if (J.comida.length < this.COMIDAS + (falta < 15 ? 16 : 0) && Math.random() < dt * (falta < 15 ? 12 : 8)) this.poe(J);
    if (falta > 0) return; const total = (p) => p.tam * (p.morto > 0 ? 0 : 1) + (REI.duplas() && p.par ? p.par.tam * (p.par.morto > 0 ? 0 : 1) : 0);
    J.finish(players.slice().sort((a, b) => total(b) - total(a) || b.maior - a.maior || b.comeu - a.comeu)[0]);
  },
  bate(q, x, y, r) { const n = Math.min(q.rastro.length, COBRA.comp(q.tam) * 2); for (let i = 2; i < n; i += 2) { const a = q.rastro[i]; if (Math.abs(a[0] - x) < r && Math.abs(a[1] - y) < r && Math.hypot(a[0] - x, a[1] - y) < r) return true; } return false; },
  explode(J, p, q) {
    COBRA.gomos(p).forEach(([x, y], i) => { if (i % 2) return puff(x, y, 2, COLORS[p.skin].c); J.comida.push({ k: '', cor: COLORS[p.skin].c, vale: 1, x: Math.max(16, Math.min(624, x + Math.random() * 8 - 4)), y: Math.max(54, Math.min(320, y + Math.random() * 8 - 4)), f: i }); });
    puff(p.x, p.y, 16, '#fff3df'); shake = 4; sfx('boom'); p.morto = this.VOLTA; p.turbo = 0; p.tam = 0; p.pts = 0; p.note = '0'; q.abates = (q.abates || 0) + 1;
    toPhone(p, { t: 'buzz', ms: [80, 40, 160] }); toPhone(q, { t: 'buzz', ms: 60 }); say(`${p.name} deu de cara em ${q.name}!`);
  },
  livre() { let m = null, k = -1; for (let i = 0; i < 16; i++) { const x = 60 + Math.random() * 520, y = 80 + Math.random() * 210; let d = 300; for (const q of players) if (!(q.morto > 0)) for (let j = 0; j < q.rastro.length; j += 6) d = Math.min(d, Math.hypot(q.rastro[j][0] - x, q.rastro[j][1] - y)); if (d > k) { k = d; m = [x, y]; } } return m; },
  bot(J, p) {
    let alvo = null, nota = 1e9; for (const c of J.comida) { const d = Math.hypot(c.x - p.x, c.y - p.y) / (c.vale + (c.k ? 0 : .6)); if (d < nota) { nota = d; alvo = c; } }
    const quer = alvo ? Math.atan2(alvo.y - p.y, alvo.x - p.x) : p.ang, perigo = (a) => { let s = 0; for (const l of [14, 30, 50]) { const x = p.x + Math.cos(a) * l, y = p.y + Math.sin(a) * l; if (x < 12 || x > 628 || y < 50 || y > 324) s += .8; for (const q of players) if (q !== p && !(q.morto > 0) && !this.amigo(p, q) && (Math.hypot(q.x + q.vx * .15 - x, q.y + q.vy * .15 - y) < 22 || this.bate(q, x, y, COBRA.raio(q.tam) + 9))) s += 90 / l; } return s; };
    let melhor = quer, m = 1e9; const cego = Math.random() < .16; for (const d of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.3, -2.3]) { const a = quer + d, dif = Math.abs(Math.atan2(Math.sin(a - p.ang), Math.cos(a - p.ang))), s = Math.abs(d) * .5 + dif * .25 + (cego ? 0 : perigo(a)); if (s < m) { m = s; melhor = a; } }
    p.ix = Math.cos(melhor); p.iy = Math.sin(melhor); if (p.tam > 14 && alvo && !alvo.k && nota < 90 && Math.random() < .06) p.wantDash = .1;
  },
  pinta(J) {
    const C = COBRA; g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake)); g.drawImage(C.piso(J.theme), 0, 0);
    for (const c of J.comida) { const y = c.y + Math.round(Math.sin(clock * 4 + c.f)); if (c.k) { const im = C.arte(c.k); if (c.vale > 1) J.img(C.bola('rgba(255,210,63,.35)', 11), c.x, y); else { g.fillStyle = 'rgba(29,20,48,.22)'; g.fillRect(Math.round(c.x) - 4, Math.round(c.y) + 5, 9, 3); } J.img(im, c.x, y); } else { J.img(C.bolinha(c.cor), c.x, y); } }
    const v = players.filter((p) => !(p.morto > 0)).sort((a, b) => a.tam - b.tam), topo = v[v.length - 1];
    for (const p of v) { const pisca = p.safe > 0 && phase === 'play' && Math.floor(clock * 10) % 2; C.desenha(g, C.gomos(p), p.x, p.y, C.raio(p.tam), COLORS[p.skin], p.fant, p.skin, p.ang, pisca ? '#ffffff' : p.turbo > 0 ? '#fff3df' : ''); }
    if (topo && topo.tam > this.COMECA && phase === 'play') J.img(J.gold, topo.x, topo.y - 20 + Math.round(Math.sin(clock * 5)));
    if (J.theme === 3) { g.fillStyle = 'rgba(200,220,255,.35)'; for (let i = 0; i < 60; i++) g.fillRect(((i * 53 - clock * 60) % 640 + 640) % 640 | 0, (i * 37 + clock * 330) % 366 | 0, 1, 6); }
    g.restore();
  },
  regra: { dura: 5, topo: true, golpe: 'TURBO', acao: 'corre, mas gasta corpo', seta: 'vira a cobra', dicas: ['Comeu, cresceu. O espeto vale 3', 'Bateu no corpo de alguém? Explode e vira comida', 'No seu próprio corpo pode passar', 'A maior cobra no fim do tempo ganha'], cena(t) {
    const g = D.g, C = COBRA; g.drawImage(C.piso(2), 40, 60, 160, 88, 0, 0, 160, 88);
    const volta = (f, n) => Array.from({ length: n }, (_, i) => f(i * 7)), xa = 18 + Math.min(t, 3.3) * 34, n = t < 1 ? 4 : t < 1.6 ? 5 : t < 2.2 ? 6 : 9;
    for (const [x, q] of [[52, 1], [72, 1.6], [93, 2.2]]) if (t < q) D.img(C.arte(x === 93 ? 'espeto' : 'coxinha'), x, 26);
    const ya = (x) => 26 + Math.sin(x / 16) * 3, eu = volta((d) => [xa - d - 7, ya(xa - d)], n), [fe, ce] = D.quem.eu, [fr, cr] = D.quem.rival; C.desenha(g, eu, xa, ya(xa), 7, COLORS[1], fe, ce, 0);
    const yr = 104 - Math.max(0, t - .9) * 34, bate = 2.9; if (t < bate) C.desenha(g, volta((d) => [104, yr + d + 7], 5), 104, yr, 7, COLORS[0], fr, cr, -1.2); else { for (let i = 0; i < 4; i++) { bolota(g, '#1d1430', 104 + (i % 2) * 7 - 3, 50 + i * 10, 5); bolota(g, COLORS[0].c, 104 + (i % 2) * 7 - 3, 50 + i * 10, 4); } D.bum(104, 42, (t - bate) / .4); }
    if (durante(t, 1, 2.8)) D.texto('+' + (t < 1.6 ? 1 : t < 2.2 ? 1 : 3), xa, 10, '#7dff8a'); if (t > 3.2) D.texto('MAIOR GANHA!', 80, 82, '#ffd23f'); D.aperta('setas', durante(t, .2, 2.6)); D.aperta('acao', durante(t, 2.9, 3.3));
  } },
});
