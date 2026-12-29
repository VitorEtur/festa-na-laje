'use strict';
// Travessia: ruas e córregos do bairro, sem fim. Anda um bloco por vez; quem for mais longe ganha. Motor próprio, em blocos inclinados.
// Medidas em blocos: c = coluna (0 a 12), r = fileira (cresce para a frente), z = altura em pixels.
const RUA = {
  COLS: 13, LC: [24, 3], LR: [9, 17], // quanto a tela anda por coluna (direita, desce) e por fileira (direita, sobe)
  tela: (c, r, z = 0) => [c * 24 + r * 9, c * 3 - r * 17 - z],
  tom(q, k) { const n = parseInt(q.slice(1), 16); return '#' + [16, 8, 0].map((b) => Math.max(0, Math.min(255, Math.round((n >> b & 255) * k))).toString(16).padStart(2, '0')).join(''); },
  // Faces de um bloco, ponto a ponto, para o desenho ficar nítido. (X, Y) é o canto da frente, à esquerda, no chão.
  topo(s, X, Y, w, d, q) { s.fillStyle = q; const L = Math.round(w * 24), A = Math.round(d * 17); for (let j = 0; j < A; j++) for (let x = 0, dx = Math.round(j * 9 / 17); x < L; x += 8) s.fillRect(Math.round(X) + x + dx, Math.round(Y) + (x >> 3) - j - 1, Math.min(8, L - x), j ? 2 : 1); }, // a sobra de 1 ponto tapa o degrau da fileira anterior
  frente(s, X, Y, w, h, q) { s.fillStyle = q; const L = Math.round(w * 24); for (let x = 0; x < L; x += 8) s.fillRect(Math.round(X) + x, Math.round(Y) + (x >> 3) - h, Math.min(8, L - x), h); },
  lado(s, X, Y, d, h, q) { s.fillStyle = q; const n = Math.round(d * 9); for (let i = 0; i < n; i++) s.fillRect(Math.round(X) + i, Math.round(Y - (i + 1) * 17 / 9) - h, 1, h + 2); },
  bloco(s, X, Y, w, d, h, q, cima) { const L = Math.round(w * 24); this.lado(s, X + L, Y + (L >> 3), d, h, this.tom(q, .62)); this.topo(s, X, Y - h, w, d, cima || this.tom(q, 1.12)); this.frente(s, X, Y, w, h, this.tom(q, .84)); },
  // Peças: [coluna, fundo, altura do chão, largura, profundidade, altura, cor, cor de cima]; janela: ['j', coluna, altura, largura, altura, cor], na face da frente.
  tipos: {
    moto: { w: 1, cores: ['#ff5a4e', '#3fa7ff', '#58d05a'], pecas: (c, d) => { const m = (x, w) => d > 0 ? x : 1 - x - w; return [['j', m(0, .28), 0, .28, 6, '#15101f'], ['j', m(.72, .28), 0, .28, 6, '#15101f'], [.12, .1, 4, .76, .22, 4, c], [m(.38, .26), .1, 7, .26, .24, 7, '#2c2a44'], [m(.08, .3), .06, 8, .3, .3, 8, '#e0452f'], [m(.4, .24), .1, 14, .24, .24, 5, '#ffd23f']]; } },
    carro: { w: 1.5, cores: ['#3fa7ff', '#f2f4fa', '#58d05a', '#ffd23f'], pecas: (c, d) => [[0, 0, 2, 1.5, .66, 7, c], [.32, .06, 9, .82, .52, 6, '#9fd4f2', c], ['j', .7, 9, .08, 5, c, .06], ['j', .16, 0, .3, 5, '#15101f'], ['j', 1.04, 0, .3, 5, '#15101f'], ['j', d > 0 ? 1.42 : 0, 5, .08, 3, '#ffe27a'], ['j', d > 0 ? 0 : 1.42, 5, .08, 3, '#ff5a4e']] },
    kombi: { w: 1.8, cores: ['#ff9838', '#4fe3dc', '#e63b5a'], pecas: (c, d) => [[0, 0, 2, 1.8, .7, 8, c], [.04, .02, 10, 1.72, .66, 8, '#f7f1e6'], ...[.14, .56, .98, 1.4].map((x) => ['j', x, 12, .3, 4, '#5b93b8']), ['j', .2, 0, .3, 5, '#15101f'], ['j', 1.3, 0, .3, 5, '#15101f'], ['j', d > 0 ? 1.7 : 0, 5, .1, 3, '#ffe27a']] },
    onibus: { w: 3.2, cores: ['#e63b5a', '#3b7fd6'], pecas: (c, d) => [[0, 0, 2, 3.2, .74, 10, c], [0, 0, 12, 3.2, .74, 10, '#f2f4fa'], ...[.12, .5, .88, 1.26, 1.64, 2.02, 2.4, 2.78].map((x) => ['j', x, 14, .28, 5, '#35507a']), ['j', 0, 11, 3.2, 1, '#ffd23f'], ['j', d > 0 ? 2.5 : .3, 3, .34, 9, '#8089a3'], ['j', .4, 0, .38, 6, '#15101f'], ['j', 2, 0, .38, 6, '#15101f'], ['j', d > 0 ? 3.1 : 0, 5, .1, 3, '#ffe27a']] },
    tabua2: { w: 2 }, tabua3: { w: 3 }, tabua4: { w: 4 },
    caixa: { w: .8, pecas: () => [[0, .08, 0, .8, .6, 11, '#3f7fd6'], [-.04, .04, 11, .88, .68, 3, '#2f62b0'], ['j', .1, 4, .6, 1, '#7fb0ee']] },
    vaso: { w: .8, pecas: () => [[.12, .16, 0, .56, .4, 6, '#b9603c'], [0, .06, 6, .8, .6, 8, '#3f9a4a'], [.16, .16, 14, .44, .36, 5, '#58b85a'], ['j', .3, 9, .1, 2, '#ff86c3'], ['j', .56, 11, .1, 2, '#ffd23f']] },
    tijolos: { w: .8, pecas: () => [[0, .06, 0, .8, .56, 5, '#c4583f'], [.08, .1, 5, .64, .46, 5, '#cf6647'], ['j', .38, 0, .04, 5, '#7d3219'], ['j', 0, 5, .8, 1, '#e8dcc8']] },
  },
  cache: new Map(),
  // Figura pronta, com contorno. (ox, oy) é onde fica o canto da frente, à esquerda.
  figura(tipo, cor = 0, dir = 1) {
    const chave = tipo + cor + dir; if (this.cache.has(chave)) return this.cache.get(chave);
    const T = this.tipos[tipo], ox = 4, oy = 48, cru = document.createElement('canvas'); cru.width = Math.ceil(T.w * 24) + 20; cru.height = oy + 16; const s = cru.getContext('2d');
    if (tipo.startsWith('tabua')) {
      this.bloco(s, ox, oy, T.w - .08, .72, 5, '#c98842', '#e0a45a');
      for (const f of [.24, .48]) this.topo(s, ox + f * 9, oy - 5 - f * 17, T.w - .08, .06, '#a8702e');
      for (const x of [.2, T.w - .42]) this.topo(s, ox + x * 24, oy - 5 + x * 3, .14, .72, '#8a5a30');
    } else for (const p of T.pecas(T.cores ? T.cores[cor % T.cores.length] : '', dir)) {
      if (p[0] === 'j') { const f = p[6] || 0; this.frente(s, ox + p[1] * 24 + f * 9, oy + p[1] * 3 - f * 17 - p[2], p[3], p[4], p[5]); } else this.bloco(s, ox + p[0] * 24 + p[1] * 9, oy + p[0] * 3 - p[1] * 17 - p[2], p[3], p[4], p[5], p[6], p[7]);
    }
    const im = document.createElement('canvas'); im.width = cru.width; im.height = cru.height; const t = im.getContext('2d');
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.drawImage(cru, a, b);
    t.globalCompositeOperation = 'source-in'; t.fillStyle = '#1d1430'; t.fillRect(0, 0, im.width, im.height); t.globalCompositeOperation = 'source-over'; t.drawImage(cru, 0, 0);
    const fig = { im, ox, oy, w: T.w }; this.cache.set(chave, fig); return fig;
  },
  // Põe uma figura com o meio na coluna c. O: [x, y] da tela onde fica (0, 0).
  poe(g, O, tipo, cor, dir, c, r, z = 0) { const f = this.figura(tipo, cor, dir), [x, y] = this.tela(c - f.w / 2, r + .14, z); g.drawImage(f.im, Math.round(O[0] + x) - f.ox, Math.round(O[1] + y) - f.oy); },
  // Boneco no meio do bloco; alto = altura do pulo.
  pessoa(g, O, p, c, r, z, alto, costas, passo) {
    const [x, y] = this.tela(c, r + .36, z), X = Math.round(O[0] + x), Y = Math.round(O[1] + y);
    g.fillStyle = 'rgba(20,14,34,.42)'; g.fillRect(X - 7, Y - 2, 14, 4); g.fillRect(X - 5, Y - 3, 10, 6);
    g.drawImage(makeSprite(p.fant, p.skin, p.fx < 0, passo, costas), X - 17, Y - 23 - Math.round(alto));
  },
  // Chão de várias fileiras, pronto de uma vez. A área fora das 13 colunas fica mais escura.
  C0: -9, C1: 22,
  chao(linhas, r0) {
    const n = linhas.length, larg = this.C1 - this.C0, cv = document.createElement('canvas'); cv.width = larg * 24 + n * 9 + 10; cv.height = larg * 3 + n * 17 + 16; const s = cv.getContext('2d'), oy = n * 17 + 8;
    for (let i = n - 1; i >= 0; i--) {
      const l = linhas[i], z = l.tipo === 'chao' ? 4 : l.tipo === 'rio' ? -3 : 0, r = r0 + i;
      for (let c = this.C0; c < this.C1; c++) {
        const [x, y] = this.tela(c - this.C0, i, 0), Y = y + oy, fora = c < 0 || c >= this.COLS ? .62 : 1, par = (c + r & 1) !== 0;
        const q = l.tipo === 'rio' ? '#2f79b8' : l.tipo === 'pista' ? (par ? '#4c4460' : '#504865') : l.grama ? (par ? '#4f8a4a' : '#579552') : (par ? '#93869c' : '#a89cae');
        this.topo(s, x, Y - z, 1, 1.06, this.tom(q, fora)); if (z > -3) this.frente(s, x, Y + 3, 1, z + 3, this.tom(l.tipo === 'pista' ? '#3a344c' : l.grama ? '#7a5638' : '#75697f', fora));
        if (l.tipo === 'pista' && l.risca && c % 2) this.topo(s, x + 4, Y, .55, .09, this.tom('#e8dccb', fora));
        if (l.tipo === 'chao' && l.grama && (c * 7 + r * 5) % 3 === 0) { s.fillStyle = this.tom('#79b868', fora); s.fillRect(x + 12, Y - 11, 2, 2); s.fillRect(x + 17, Y - 14, 1, 2); }
      }
    }
    return { cv, oy };
  },
};

PROVAS.push({
  id: 'travessia', long: true, larga: true, cruz: true, botao: 'FRENTE', name: 'TRAVESSIA', tip: 'Um bloco por vez! Ganha quem for mais longe', maps: [ARENA_RETA], clock: true,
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
        L.push(l);
      }
      const rio = k > 1 && R.antes !== 'rio' ? Math.random() < .55 : k > 3 && Math.random() < .25; R.antes = rio ? 'rio' : 'pista';
      const nf = k < 2 ? 1 : L.length < 18 ? 1 + (Math.random() < .5 ? 1 : 0) : 1 + (Math.random() * (rio ? 1.4 + d * 1.6 : 1.8 + d * 2.2) | 0); let lado = Math.random() < .5 ? 1 : -1;
      for (let i = 0; i < nf; i++) {
        const l = { tipo: rio ? 'rio' : 'pista', risca: i > 0, anda: 0, objs: [] }, m = Math.random();
        const que = rio ? '' : m < .2 && L.length > 22 ? 'moto' : m < .4 && L.length > 14 ? 'onibus' : m < .65 ? 'kombi' : 'carro';
        l.v = lado * mix(rio ? this.TABUA : this.CARRO) * sorte(.82, 1.18) * ({ moto: 1.35, onibus: .75 }[que] || 1); lado = rio || Math.random() < .6 ? -lado : lado;
        const [a, b] = (rio ? this.VAORIO : this.VAO), v0 = mix([a[0], b[0]]), v1 = mix([a[1], b[1]]); let c = 0;
        while (c < 34) { const tipo = rio ? 'tabua' + (Math.random() < .5 - d * .3 ? 4 : Math.random() < .75 ? 3 : 2) : que === 'carro' && Math.random() < .25 ? 'kombi' : que, w = RUA.tipos[tipo].w; l.objs.push({ c0: c + w / 2, c: 0, w, tipo, cor: Math.random() * 12 | 0 }); c += w + sorte(v0, v1); }
        l.volta = c; L.push(l);
      }
    }
    for (const l of L) this.rola(l, 0);
  },
  rola(l, dt) { if (l.tipo === 'chao') return; l.anda += l.v * dt; for (const o of l.objs) o.c = ((o.c0 + l.anda) % l.volta + l.volta) % l.volta - 10; },
  // Onde fica (0, 0) na tela agora.
  origem: (R) => [240 - 6 * 24 - (R.cam + 5) * 9 + 4, 226 - 6 * 3 + R.cam * 17],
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
      R.cam += Math.max(anda * dt, Math.min(6 * dt, (lider - this.FRENTE - R.cam) * 4 * dt)); this.gera(R, Math.ceil(R.cam) + 26);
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
  pinta(J) {
    const R = J.rua, L = R.linhas, [ox, oy] = this.origem(R), O = [Math.round(ox), Math.round(oy)], N = 8;
    g.save(); g.fillStyle = '#2b2350'; g.fillRect(0, 0, J.W, J.H); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake));
    const r0 = Math.floor(R.cam) - 6, r1 = Math.floor(R.cam) + 17, nada = { tipo: 'chao', grama: false };
    for (const k of R.partes.keys()) if (k * N + N < r0) R.partes.delete(k);
    for (let k = Math.floor(r1 / N); k >= Math.floor(r0 / N); k--) {
      if (!R.partes.has(k)) R.partes.set(k, RUA.chao(Array.from({ length: N }, (_, i) => L[k * N + i] || nada), k * N));
      const f = R.partes.get(k), [x, y] = RUA.tela(RUA.C0, k * N); g.drawImage(f.cv, O[0] + x - 12, O[1] + y - f.oy - 2);
    }
    const gente = vivos();
    for (let r = Math.min(L.length - 1, r1); r >= Math.max(0, r0); r--) {
      const l = L[r];
      if (l.tipo === 'rio') { g.fillStyle = '#6bb3e4'; for (let i = 0; i < 9; i++) { const c = ((i * 3.7 + r * 1.9 + clock * l.v * .8) % 31 + 31) % 31 - 9, [x, y] = RUA.tela(c, r + .2 + (i % 3) * .25, -3); g.fillRect(O[0] + x | 0, O[1] + y | 0, 7, 1); } }
      if (l.obst) for (const [c, tipo] of l.obst) RUA.poe(g, O, tipo, 0, 1, c, r, 4);
      const pinta = (rio) => { if ((l.tipo === 'rio') === rio) for (const o of l.objs) if (o.c > -10 && o.c < 21) RUA.poe(g, O, o.tipo, rio ? 0 : o.cor, l.v < 0 ? -1 : 1, o.c, r, rio ? -3 : 0); };
      pinta(true); pinta(false);
      for (const p of gente) {
        const k = p.pula > 0 ? 1 - p.pula / this.PULO : 1, rr = k < .5 ? Math.min(p.r0, p.r) : p.r; if (rr !== r) continue; // no meio do pulo, na frente das duas fileiras
        const z = this.altura(L[p.r0]) + (this.altura(L[p.r]) - this.altura(L[p.r0])) * k;
        RUA.pessoa(g, O, p, p.c0 + (p.c - p.c0) * k, p.r0 + (p.r - p.r0) * k, k < 1 ? z : this.altura(l), Math.sin(k * Math.PI) * 9, p.costas, k < 1 ? (p.passo1 ? 1 : 2) : 0);
      }
    }
    if (J.theme === 1) { g.fillStyle = 'rgba(14,14,52,.36)'; g.fillRect(0, 0, J.W, J.H); }
    if (J.theme === 0) { g.fillStyle = 'rgba(240,120,60,.1)'; g.fillRect(0, 0, J.W, J.H); }
    if (J.theme === 3) { g.fillStyle = 'rgba(200,220,255,.4)'; for (let i = 0; i < 45; i++) g.fillRect(((i * 53 - clock * 60) % 480 + 480) % 480 | 0, (i * 37 + clock * 330) % 270 | 0, 1, 6); }
    g.restore();
  },
});
