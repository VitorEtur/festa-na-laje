'use strict';
// Travessia: rodovia com moto, carro e ônibus, e um córrego com tábuas. Vista de cima, com motor próprio.
const RUA = {
  // Alturas na tela (384x216). A calçada de cima fica logo abaixo do placar.
  CIMA: 46, MEIO: [106, 120], BAIXO: 200,
  // w: largura; h: altura do desenho; c: cores. Desenhados virados para a direita.
  tipos: {
    moto: { w: 24, h: 23, cores: ['#ff5a4e', '#3fa7ff', '#58d05a'], pinta(R, c) {
      for (const x of [1, 16]) { R('#15101f', x + 1, 15, 5, 7); R('#15101f', x, 16, 7, 5); R('#aab2c5', x + 2, 17, 3, 3); }
      R(c, 6, 13, 12, 4); R('#8089a3', 8, 17, 7, 2); R(c, 17, 11, 3, 3); R('#ffe27a', 20, 12, 2, 2);
      R('#e0452f', 1, 4, 7, 8); R('#ffffff', 2, 6, 5, 2); // a mochila do motoboy
      R('#2c2a44', 8, 7, 6, 7); R('#2c2a44', 13, 9, 5, 2); R('#15101f', 10, 13, 3, 4);
      R('#ffd23f', 8, 0, 8, 7); R('#2b4a8a', 12, 2, 4, 3); } },
    carro: { w: 34, h: 18, cores: ['#3fa7ff', '#f2f4fa', '#58d05a', '#ffd23f'], pinta(R, c) {
      R(c, 9, 1, 16, 3); R(c, 6, 3, 21, 4); R(c, 1, 7, 32, 7); R('#bfe6ff', 9, 3, 7, 5); R('#bfe6ff', 18, 3, 7, 5); R('rgba(0,0,0,.22)', 1, 12, 32, 2); R('rgba(255,255,255,.35)', 2, 7, 28, 1);
      R('#ffe27a', 31, 8, 2, 3); R('#ff5a4e', 1, 8, 1, 3); for (const x of [5, 23]) { R('#15101f', x, 11, 7, 6); R('#aab2c5', x + 2, 13, 3, 3); } } },
    kombi: { w: 40, h: 23, cores: ['#ff9838', '#4fe3dc', '#e63b5a'], pinta(R, c) {
      R('#f7f1e6', 2, 1, 36, 9); R(c, 1, 9, 38, 10); R('#fff3df', 1, 9, 38, 1); for (const x of [5, 14, 23]) R('#7fb8d8', x, 3, 7, 5); R('#bfe6ff', 32, 3, 6, 5); R('rgba(0,0,0,.22)', 1, 17, 38, 2);
      R('#ffe27a', 37, 12, 2, 3); for (const x of [6, 27]) { R('#15101f', x, 15, 7, 7); R('#aab2c5', x + 2, 17, 3, 3); } } },
    onibus: { w: 72, h: 29, cores: ['#e63b5a', '#3b7fd6'], pinta(R, c) {
      R('#f2f4fa', 1, 1, 70, 23); R(c, 1, 14, 70, 10); R('#ffd23f', 1, 13, 70, 1); for (let x = 5; x < 54; x += 10) R('#35507a', x, 4, 8, 7); R('#bfe6ff', 63, 4, 7, 9); R('#8089a3', 55, 4, 6, 18); R('#c9d2e4', 56, 5, 4, 7);
      R('#15101f', 26, 1, 20, 3); R('#ffb02e', 28, 2, 16, 1); R('#ffe27a', 69, 17, 2, 3); for (const x of [10, 44]) { R('#15101f', x, 19, 9, 9); R('#aab2c5', x + 3, 22, 3, 3); } } },
  },
  cache: {},
  carro(g, tipo, cor, x, base, esq) {
    const T = this.tipos[tipo], key = tipo + cor + esq; let im = this.cache[key];
    if (!im) {
      const cru = document.createElement('canvas'); cru.width = T.w + 2; cru.height = T.h + 2; const s = cru.getContext('2d');
      if (esq) { s.translate(T.w + 2, 0); s.scale(-1, 1); }
      s.translate(1, 1); T.pinta((q, a, b, w, h) => { s.fillStyle = q; s.fillRect(a, b, w, h); }, T.cores[cor % T.cores.length]);
      im = this.cache[key] = document.createElement('canvas'); im.width = cru.width; im.height = cru.height; const t = im.getContext('2d');
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.drawImage(cru, a, b);
      t.globalCompositeOperation = 'source-in'; t.fillStyle = '#1d1430'; t.fillRect(0, 0, im.width, im.height); t.globalCompositeOperation = 'source-over'; t.drawImage(cru, 0, 0);
    }
    g.fillStyle = 'rgba(20,14,34,.4)'; g.fillRect(Math.round(x - T.w / 2) + 1, Math.round(base) - 1, T.w - 2, 3);
    g.drawImage(im, Math.round(x - im.width / 2), Math.round(base - im.height + 1));
  },
  tabua(g, x, y, w, h = 13) {
    const X = Math.round(x - w / 2), Y = Math.round(y - h / 2);
    g.fillStyle = 'rgba(16,34,60,.45)'; g.fillRect(X + 1, Y + 2, w, h); g.fillStyle = '#1d1430'; g.fillRect(X - 1, Y - 1, w + 2, h + 2);
    g.fillStyle = '#d99a4e'; g.fillRect(X, Y, w, h); g.fillStyle = '#f2c273'; g.fillRect(X, Y, w, 1); g.fillStyle = '#a8702e'; g.fillRect(X, Y + 4, w, 1); g.fillRect(X, Y + 9, w, 1);
    for (const i of [4, w - 6]) { g.fillStyle = '#8a5a30'; g.fillRect(X + i, Y, 2, h); }
  },
  agua(g, x0, y, w, h, t) {
    g.fillStyle = '#2f79b8'; g.fillRect(x0, y, w, h); g.fillStyle = '#5aa5da';
    for (let i = 0; i < w * h / 210; i++) { const X = (i * 67 + t * (i % 2 ? 12 : -12)) % w; g.fillRect(x0 + Math.round((X + w) % w), y + 2 + (i * 23) % (h - 4), 6 + i % 3 * 3, 1); }
  },
  pessoa(g, p, x, pe, alto = 0) {
    g.fillStyle = 'rgba(20,14,34,.4)'; g.fillRect(Math.round(x) - 7 + (alto > 8 ? 1 : 0), Math.round(pe) - 1, alto > 8 ? 12 : 14, 3);
    const anda = Math.hypot(p.vx, p.vy) > 14, im = makeSprite(p.fant, p.skin, p.fx < 0, alto > 0 ? 1 : anda ? passoOf(p) : 0, p.fy < -.5);
    const X = Math.round(x) - 17, Y = Math.round(pe - alto) - 25;
    if (p.dash > 0) { g.globalAlpha = .4; g.drawImage(im, X - Math.sign(p.vx) * 7, Y - Math.sign(p.vy) * 7); g.globalAlpha = 1; }
    g.drawImage(im, X, Y);
    if (p.stun > 0) { g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(X + 16 + Math.round(Math.cos(clock * 9 + i * 2.1) * 8), Y + 2 + Math.round(Math.sin(clock * 9 + i * 2.1) * 2), 2, 2); }
  },
  // Chão parado: calçadas, canteiro e asfalto.
  chao() {
    if (this.fundo) return this.fundo;
    const cv = this.fundo = document.createElement('canvas'); cv.width = 384; cv.height = 216; const s = cv.getContext('2d'), R = (q, x, y, w, h) => { s.fillStyle = q; s.fillRect(x, y, w, h); };
    const calcada = (y, h) => { R('#a89cae', 0, y, 384, h); for (let x = 0; x < 384; x += 12) for (let k = 0; k < h; k += 6) if ((x / 12 + k / 6) % 2) R('#93869c', x, y + k, 12, Math.min(6, h - k)); };
    calcada(0, 46); R('#e8dccb', 0, 43, 384, 3); R('#5d5170', 0, 45, 384, 1);
    R('#4c4460', 0, 120, 384, 80); for (let i = 0; i < 160; i++) R(i % 2 ? '#443c57' : '#544b69', i * 137 % 384, 121 + i * 53 % 78, 2, 1);
    for (const y of [136, 152, 184]) for (let x = 4; x < 384; x += 26) R('#d8cfe0', x, y, 13, 1); R('#ffd23f', 0, 167, 384, 1); R('#ffd23f', 0, 169, 384, 1);
    R('#4f8a4a', 0, 106, 384, 14); for (let i = 0; i < 90; i++) R(i % 3 ? '#63a457' : '#3f7440', i * 71 % 384, 107 + i * 5 % 11, 2, 1); R('#5b4a3a', 0, 105, 384, 2); R('#e8dccb', 0, 118, 384, 2);
    calcada(200, 16); R('#e8dccb', 0, 200, 384, 2);
    return cv;
  },
};

PROVAS.push({
  id: 'travessia', long: true, name: 'TRAVESSIA', tip: 'Atravesse a rodovia e o córrego: ida, volta e ida!', maps: [ARENA_RETA], clock: true, respawn: .8,
  // ---------- ajustes ----------
  ANDA: 88, PULO: 135, PESO: 600, TEMPO: 75, APERTA: .008, // o trânsito acelera 0,8% por segundo
  // y: meio da faixa. v: velocidade (negativa vai para a esquerda). vao: espaço livre entre um e outro.
  FAIXAS: [
    { y: 53, v: 30, rio: true, vao: [28, 42] }, { y: 68, v: -40, rio: true, vao: [30, 46] }, { y: 83, v: 34, rio: true, vao: [28, 42] }, { y: 98, v: -28, rio: true, vao: [26, 38] },
    { y: 128, v: -78, tipos: ['carro', 'kombi'], vao: [72, 120] }, { y: 144, v: -128, tipos: ['moto'], vao: [84, 150] }, { y: 160, v: -52, tipos: ['onibus', 'carro'], vao: [74, 112] },
    { y: 176, v: 124, tipos: ['moto'], vao: [84, 150] }, { y: 192, v: 68, tipos: ['carro', 'kombi', 'carro'], vao: [74, 124] },
  ],
  init(J) {
    const sorte = ([a, b]) => a + Math.random() * (b - a);
    J.rua = { k: 1, faixas: this.FAIXAS.map((F) => {
      const f = { ...F, y0: F.y - (F.rio ? 7 : 8), y1: F.y + 8, anda: 0, objs: [] }; let x = Math.random() * 60, n = 0;
      while (x < 500) { const tipo = f.rio ? 'tabua' : f.tipos[n++ % f.tipos.length], w = f.rio ? 50 + Math.round(Math.random() * 3) * 8 : RUA.tipos[tipo].w; f.objs.push({ x0: x + w / 2, x: 0, w, tipo, cor: Math.random() * 4 | 0 }); x += w + sorte(f.vao); }
      f.volta = Math.max(x, 530); return f;
    }) };
    this.rola(J, 0);
    const n = players.length;
    players.slice().sort(() => Math.random() - .5).forEach((p, i) => Object.assign(p, { x: 192 + (i - (n - 1) / 2) * 48, y: 203, fx: 1, fy: -1, alto: 0, valto: 0, sobe: 0, vez: i, note: '0/3' }));
  },
  rola(J, dt) { for (const f of J.rua.faixas) { f.anda += f.v * J.rua.k * dt; for (const o of f.objs) o.x = ((o.x0 + f.anda) % f.volta + f.volta) % f.volta - 70; } },
  home(J, p) { p.alto = p.valto = 0; const cima = p.pts % 2; return { x: 192 + (p.vez - (players.length - 1) / 2) * 48, y: cima ? 34 : 203 }; },
  faixa: (J, pe) => J.rua.faixas.find((f) => pe >= f.y0 && pe < f.y1),
  passo(J, dt) {
    const play = phase === 'play', R = J.rua;
    R.k = 1 + Math.min(.6, J.t * this.APERTA); this.rola(J, dt);
    if (phase === 'count') return;
    for (const p of players) {
      if (!p.alive) { if (play && p.online && p.back > 0 && (p.back -= dt) <= 0) { J.comeBack(p); p.fy = p.pts % 2 ? 1 : -1; } continue; }
      if (!p.online) { J.kill(p, 'saiu de fininho'); continue; }
      for (const k of ['cool', 'stun', 'dash', 'hitT', 'wantDash', 'safe', 'jBuf']) p[k] -= dt;
      if (p.bot && play && (p.think -= dt) <= 0) { p.think = .04 + Math.random() * .04; this.robo(J, p); }
      const l = Math.hypot(p.ix, p.iy), livre = p.stun <= 0 && l > .25, dx = livre ? p.ix / l : 0, dy = livre ? p.iy / l : 0;
      if (livre) { if (Math.abs(dx) > .3) p.fx = Math.sign(dx); p.fy = Math.abs(dy) > .5 ? Math.sign(dy) : 0; }
      if (p.wantDash > 0 && p.cool <= 0 && p.stun <= 0) { const a = livre ? dx : p.fy ? 0 : p.fx, b = livre ? dy : p.fy; p.wantDash = 0; p.cool = .8; p.dash = .13; p.vx = a * 230; p.vy = b * 230; sfx('dash'); }
      if (p.jBuf > 0 && p.alto <= 0 && p.stun <= 0) { p.jBuf = 0; p.valto = this.PULO; p.alto = .01; sfx('jump'); }
      if (p.dash <= 0) { const k = Math.min(1, (p.stun > 0 ? 3 : 16) * dt); p.vx += (dx * this.ANDA - p.vx) * k; p.vy += (dy * this.ANDA - p.vy) * k; }
      if (p.alto > 0) { p.valto -= this.PESO * dt; p.alto = Math.max(0, p.alto + p.valto * dt); }
      p.x += p.vx * dt; p.y += p.vy * dt;
      const f = this.faixa(J, p.y + 6);
      if (f && f.rio && p.alto <= 0) {
        if (f.objs.some((o) => Math.abs(o.x - p.x) < o.w / 2 + 3)) p.x += f.v * R.k * dt;
        else if (play) { puff(p.x, p.y + 4, 14, '#8fd0ff'); J.kill(p, 'caiu no córrego'); continue; }
      } else if (play && f && !f.rio && p.safe <= 0) {
        const o = f.objs.find((q) => Math.abs(q.x - p.x) < q.w / 2 + 4 && !(q.tipo === 'moto' && p.alto > 5));
        if (o) { J.kill(p, { moto: 'não viu o motoboy', carro: 'foi parar no capô', kombi: 'trombou com a Kombi', onibus: 'pegou o ônibus errado' }[o.tipo]); continue; }
      }
      p.x = Math.max(9, Math.min(375, p.x)); p.y = Math.max(33, Math.min(206, p.y));
      p.sobe = p.y < 62 ? -38 : p.alto; // lá em cima o nome vai para baixo do boneco, longe do placar
      if (play && p.alto <= 0 && (p.pts % 2 ? p.y + 6 > RUA.BAIXO + 1 : p.y + 6 < RUA.CIMA - 2)) {
        p.pts++; p.note = p.pts + '/3'; sfx('coin'); toPhone(p, { t: 'buzz', ms: 40 }); puff(p.x, p.y, 8, COLORS[p.skin].c);
        if (p.pts === 3) return J.finish(p);
        if (p.pts === 2) say(`${p.name} está na última travessia!`);
      }
    }
    this.esbarra(play);
    if (!play) return;
    relogio(this.TEMPO - J.t);
    if (J.t > this.TEMPO) { const v = players.map((p) => [p.pts * 200 + (!p.alive ? 0 : p.pts % 2 ? p.y : 210 - p.y), p]).sort((a, b) => b[0] - a[0]); J.finish(v[0][1]); }
  },
  esbarra(play) {
    const v = vivos();
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const a = v[i], b = v[j]; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d > 13 || Math.abs(a.alto - b.alto) > 8) continue;
      if (d < .1) { dx = 1; dy = 0; d = 1; } dx /= d; dy /= d;
      const by = a.dash > 0 ? a : b.dash > 0 ? b : null;
      if (by && play) { const to = by === a ? b : a, s = by === a ? 1 : -1; if (to.safe <= 0) { to.vx = dx * s * 190; to.vy = dy * s * 190; to.stun = .32; to.hitBy = by; to.hitT = 1.6; by.dash = 0; by.vx *= .2; by.vy *= .2; shake = 3; sfx('hit'); puff((a.x + b.x) / 2, (a.y + b.y) / 2, 7, '#ffd23f'); toPhone(to, { t: 'buzz', ms: 90 }); toPhone(by, { t: 'buzz', ms: 30 }); continue; } }
      const o = (13 - d) * .12; a.x -= dx * o; a.y -= dy * o; b.x += dx * o; b.y += dy * o;
    }
  },
  robo(J, p) {
    const R = J.rua, s = p.pts % 2 ? 1 : -1, pe = p.y + 6, U = this.ANDA, aqui = this.faixa(J, pe);
    p.ix = p.iy = 0;
    const lista = s < 0 ? [...R.faixas].reverse() : R.faixas, prox = lista.find((f) => (s < 0 ? f.y1 <= (aqui ? aqui.y0 : pe) + 1 : f.y0 >= (aqui ? aqui.y1 : pe) - 1));
    const vem = (f, t0, t1, folga) => f.objs.some((o) => { const a = o.x + f.v * R.k * t0, b = o.x + f.v * R.k * t1; return Math.min(a, b) - o.w / 2 - folga < p.x && p.x < Math.max(a, b) + o.w / 2 + folga; });
    let vai = !prox;
    if (prox) {
      const d = Math.abs(pe - (s < 0 ? prox.y1 : prox.y0));
      // Entre o canteiro e a próxima faixa há chão firme: chega perto da beira antes de esperar.
      if (!aqui && d > 5) { p.iy = s; return; }
      if (!prox.rio) vai = !vem(prox, Math.max(0, d / U - .05), (d + 17) / U, 8);
      else {
        const t = (d + 6) / U, em = (o) => o.x + prox.v * R.k * t; vai = prox.objs.some((o) => Math.abs(em(o) - p.x) < o.w / 2 - 4);
        if (!vai) { const o = prox.objs.filter((q) => q.x > 20 && q.x < 364).sort((a, b) => Math.abs(em(a) - p.x) - Math.abs(em(b) - p.x))[0]; if (o) p.ix = Math.sign(em(o) - p.x); }
      }
    }
    if (aqui && aqui.rio) {
      const meu = aqui.objs.find((o) => Math.abs(o.x - p.x) < o.w / 2 + 3);
      if (meu && Math.abs(p.x + p.ix * 6 - meu.x) > meu.w / 2 - 3) p.ix = Math.sign(meu.x - p.x);
      if (!vai && (p.x < 26 && aqui.v < 0 || p.x > 358 && aqui.v > 0)) { p.ix = -Math.sign(aqui.v); p.iy = s; if (Math.random() < .3) J.press(p); return; }
    } else if (aqui && !vai && vem(aqui, 0, .3, 7)) { // está na frente de alguém: volta, ou pula a moto
      if (aqui.v && aqui.tipos[0] === 'moto') { if (vem(aqui, 0, .12, 4)) J.press(p); } else p.iy = -s;
      return;
    }
    if (Math.random() < .006) vai = true; // às vezes se arrisca
    if (vai) { p.iy = s; p.ix = 0; }
    const viz = perto(p, vivos().filter((q) => q !== p && q.safe <= 0));
    if (viz && p.cool <= 0 && Math.hypot(viz.x - p.x, viz.y - p.y) < 22 && this.faixa(J, viz.y + 6) && Math.random() < .03) { p.ix = Math.sign(viz.x - p.x); p.iy = Math.abs(viz.y - p.y) > 6 ? Math.sign(viz.y - p.y) : 0; p.wantDash = .1; }
  },
  pinta(J) {
    const R = J.rua, noite = J.theme === 1, W = J.W;
    g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake));
    g.drawImage(RUA.chao(), 0, 0); RUA.agua(g, 0, RUA.CIMA, W, 59, clock);
    for (const f of R.faixas) if (f.rio) for (const o of f.objs) if (o.x > -50 && o.x < W + 50) RUA.tabua(g, o.x, f.y, o.w);
    if (noite) { g.fillStyle = 'rgba(14,14,52,.42)'; g.fillRect(0, 0, W, J.H); }
    if (J.theme === 0) { g.fillStyle = 'rgba(240,120,60,.12)'; g.fillRect(0, 0, W, J.H); }
    // Bandeirinha de cada um no lado para onde ele tem de ir.
    players.forEach((p) => { if (!p.online || p.pts >= 3) return; const x = Math.round(192 + (p.vez - (players.length - 1) / 2) * 48) + 16, y = p.pts % 2 ? 200 : 27, m = Math.floor(clock * 5 + p.skin) % 2; g.fillStyle = '#1d1430'; g.fillRect(x, y, 2, 14); g.fillRect(x + 2, y, 10, 8); g.fillStyle = COLORS[p.skin].c; g.fillRect(x + 2, y + 1, 9 - m, 6); });
    const tudo = [];
    for (const f of R.faixas) if (!f.rio) for (const o of f.objs) if (o.x > -45 && o.x < W + 45) tudo.push([f.y + 6, () => {
      if (noite) { const d = Math.sign(f.v), x = o.x + d * o.w / 2; g.fillStyle = 'rgba(255,226,122,.2)'; for (let i = 0; i < 5; i++) g.fillRect(Math.round(d > 0 ? x + i * 7 : x - i * 7 - 7), f.y - 3 - i, 7, 6 + i * 2); }
      RUA.carro(g, o.tipo, o.cor, o.x, f.y + 6, f.v < 0);
    }]);
    for (const p of vivos()) if (!(p.safe > 0 && Math.floor(clock * 12) % 2)) tudo.push([p.y + 6, () => RUA.pessoa(g, p, p.x, p.y + 6, p.alto)]);
    tudo.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    if (J.theme === 3) { g.fillStyle = 'rgba(200,220,255,.4)'; for (let i = 0; i < 40; i++) g.fillRect((i * 53 + clock * -60) % 384 + (i % 2 ? 0 : 384) & 511, (i * 37 + clock * 330) % 216 | 0, 1, 6); }
    g.restore();
  },
});
