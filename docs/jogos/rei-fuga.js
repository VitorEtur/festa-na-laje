'use strict';
// Fuga na Viela: a prova em 3D. Todos correm lado a lado, vistos por trás, e o obstáculo vem de frente.
// Medidas em "metros": x de lado (-MEIA a MEIA), y altura, z distância da câmera. Os bonecos ficam sempre em z = ZP.
const FUGA = {
  // ---------- ajustes ----------
  ZP: 4.2, MEIA: 3.3, LONGE: 62,
  v0: 9, aceler: .24, vMax: 22,          // velocidade da corrida
  folga0: 1.75, folga1: .78, aperta: .02, // segundos entre obstáculos: no começo, no fim, quanto diminui por segundo
  pulo: 7.5, peso: 24, lado: 4.4,
  // ---------- desenho ----------
  neblina: ['#8a4a63', '#1b1e49', '#c4e2ec', '#535d73'],
  tons: new Map(),
  // Mistura a cor com a neblina conforme a distância.
  tom(c, tema, z) {
    const n = Math.max(0, Math.min(8, Math.round((z - 8) / 6))), k = c + tema + n;
    if (!this.tons.has(k)) { const h = (q) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)), a = h(c), b = h(this.neblina[tema]); this.tons.set(k, `rgb(${a.map((q, i) => Math.round(q + (b[i] - q) * n / 9)).join()})`); }
    return this.tons.get(k);
  },
  // st: { dist, curva, tema, objs, gente }. Serve para o jogo e para a animação da regra.
  cena(g, W, H, st) {
    const e = W / 384, f = 210 * e, hy = Math.round(H * .25), cam = 2.9, { tema, dist } = st, M = this.MEIA, PERTO = 3.5;
    const desvio = (z) => { const d = Math.max(0, z - this.ZP); return st.curva * d * d; };
    const P = (x, y, z) => { const k = f / z; return [W / 2 + (x + desvio(z)) * k, hy + (cam - y) * k]; };
    const cor = (c, z) => this.tom(c, tema, z);
    const forma = (c, ...pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    // Retângulo de frente para a câmera.
    const placa = (c, x0, x1, y0, y1, z) => { const a = P(x0, y1, z), b = P(x1, y0, z); g.fillStyle = c; g.fillRect(Math.round(a[0]), Math.round(a[1]), Math.max(1, Math.round(b[0]) - Math.round(a[0])), Math.max(1, Math.round(b[1]) - Math.round(a[1]))); };

    g.drawImage(REI.sky[tema], 0, 60, 384, 108, -st.curva * 2500 * e % 20 - 20 * e, 0, W + 40 * e, hy + 2);
    // Chão, linha por linha.
    for (let y = hy + 1; y < H; y++) {
      const z = f * cam / (y - hy), k = f / z, x = W / 2 + desvio(z) * k, faixa = Math.floor((z + dist) / 2.5) % 2;
      g.fillStyle = cor(faixa ? '#4a3f5e' : '#43395a', z); g.fillRect(0, y, W, 1);
      g.fillStyle = cor(faixa ? '#a89aa0' : '#9c8e96', z); g.fillRect(Math.round(x - M * k), y, Math.round(2 * M * k), 1);
      g.fillStyle = cor(faixa ? '#ffd23f' : '#fff3df', z); const b = Math.max(1, Math.round(.1 * k)); g.fillRect(Math.round(x - M * k), y, b, 1); g.fillRect(Math.round(x + M * k) - b, y, b, 1);
      if (faixa) { g.fillStyle = cor('#cfc3c4', z); for (const q of [-1.1, 1.1]) g.fillRect(Math.round(x + q * k), y, Math.max(1, Math.round(.05 * k)), 1); }
    }
    // O resto vai do mais longe para o mais perto.
    const fila = [];
    const L = 7, i0 = Math.floor((dist + PERTO) / L), casas = ['#d9775a', '#e0a04a', '#5fa88f', '#c25f74', '#5f86c4', '#b98ad0'];
    for (let i = i0; i * L - dist < this.LONGE; i++) for (const s of [-1, 1]) fila.push({ z: Math.max(this.ZP + .1, i * L - dist + L / 2), pinta: () => {
      const h = Math.abs(Math.sin(i * 12.9 + s * 4.1) * 43758.5) % 1, a = i * L - dist, z0 = Math.max(PERTO, a), z1 = a + L, alto = 3.2 + h * 4.2, c = casas[Math.floor(h * 97) % 6], x = s * (M + .35);
      if (a > PERTO) { const [p, q] = s < 0 ? [x - 9, x] : [x, x + 9]; placa(cor(c, a + 4), p, q, 0, alto, a); placa(cor('#3a2748', a), p, q, alto, alto + .18, a); }
      forma(cor(c, (z0 + z1) / 2 + 9), P(x, 0, z0), P(x, 0, z1), P(x, alto, z1), P(x, alto, z0));
      forma(cor('#3a2748', z0), P(x, alto, z0), P(x, alto, z1), P(x, alto + .18, z1), P(x, alto + .18, z0));
      for (let n = 0; n < 2; n++) for (let y = 1.3; y < alto - 1; y += 1.9) { const w = a + 1.4 + n * 3; if (w < PERTO) continue; const luz = Math.floor(h * 50 + n + y * 3) % 3; forma(cor(luz ? '#2c2140' : '#ffd98a', w), P(x, y, w), P(x, y, w + 1.3), P(x, y + .95, w + 1.3), P(x, y + .95, w)); }
      if (h > .55 && a > PERTO) { placa(cor('#3f7fc4', a), x + s * .5 - .8, x + s * .5 + .8, alto + .18, alto + 1.3, a); placa(cor('#7db4ea', a), x + s * .5 - .8, x + s * .5 + .8, alto + 1.1, alto + 1.3, a); }
    } });
    const seta = (z, y, sobe) => { for (const x of [-2.2, 0, 2.2]) for (let i = 0; i < 4; i++) { const w = .06 + (sobe ? i : 3 - i) * .06; placa('#fff3df', x - w, x + w, y - i * .07, y - i * .07 + .075, z); } };
    for (const o of st.objs) if (o.z > PERTO && o.z < this.LONGE) fila.push({ z: o.z, pinta: () => {
      const z = o.z;
      if (o.t === 'muro') {
        forma(cor('#f3e7d2', z), P(-M, .62, z), P(M, .62, z), P(M, .62, z + .5), P(-M, .62, z + .5));
        placa(INK, -M, M, 0, .66, z); placa(cor('#d8553f', z), -M + .04, M - .04, 0, .6, z);
        for (let i = 0; i < 9; i++) placa(cor('#8a3b34', z), -M + i * .75 + .3, -M + i * .75 + .34, 0, .6, z); placa(cor('#8a3b34', z), -M, M, .28, .31, z);
        if (z < 40) seta(z, .46, true);
      } else if (o.t === 'varal') {
        for (const x of [-M, M - .14]) placa(INK, x, x + .14, 0, 1.5, z);
        placa(INK, -M, M, .5, 1.28, z);
        for (let i = 0; i < 6; i++) placa(cor(i % 2 ? '#3fc6e0' : '#2f9fd0', z), -M + .06 + i * 1.09, -M + 1.09 + i * 1.09, .55, 1.23, z);
        if (z < 40) seta(z, 1.02, false);
      } else if (o.t === 'caixa') {
        const a = o.c - 1.05, b = o.c + 1.05, zf = z + 1.2;
        if (o.c + desvio(z) > .3) forma(cor('#1f4a8a', z), P(a, 0, z), P(a, 0, zf), P(a, 1.5, zf), P(a, 1.5, z)); if (o.c + desvio(z) < -.3) forma(cor('#1f4a8a', z), P(b, 0, z), P(b, 0, zf), P(b, 1.5, zf), P(b, 1.5, z));
        forma(cor('#9cc8ff', z), P(a, 1.5, z), P(b, 1.5, z), P(b, 1.5, zf), P(a, 1.5, zf));
        placa(INK, a, b, 0, 1.5, z); placa(cor('#3f7fd6', z), a + .06, b - .06, .05, 1.45, z);
        placa(cor('#ffd23f', z), a + .06, b - .06, .55, .95, z); for (let i = 0; i < 4; i++) placa(INK, a + .2 + i * .5, a + .42 + i * .5, .55, .95, z);
      } else {
        const zf = Math.min(this.LONGE, z + this.fundo); // buraco
        forma('#ffd23f', P(-M, 0, z - .15), P(M, 0, z - .15), P(M, 0, zf + .3), P(-M, 0, zf + .3)); forma('#120b22', P(-M, 0, z), P(M, 0, z), P(M, 0, zf), P(-M, 0, zf));
      }
    } });
    // Buraco que já passou por baixo da câmera ainda aparece.
    for (const o of st.objs) if (o.t === 'buraco' && o.z <= PERTO && o.z + this.fundo > PERTO) fila.push({ z: 99, pinta: () => forma('#120b22', P(-M, 0, PERTO), P(M, 0, PERTO), P(M, 0, o.z + this.fundo), P(-M, 0, o.z + this.fundo)) });
    for (const p of st.gente) fila.push({ z: this.ZP, pinta: () => {
      const [x, chao] = P(p.x, 0, this.ZP), y = chao - p.y * f / this.ZP, sombra = Math.max(8, 30 - p.y * 12) * e;
      g.fillStyle = 'rgba(29,20,48,.45)'; g.fillRect(Math.round(x - sombra / 2), Math.round(chao - 2 * e), Math.round(sombra), Math.max(1, Math.round(4 * e)));
      const w = BW * 2 * e * (p.baixo ? 1.15 : 1), h = BH * 2 * e * (p.baixo ? .55 : 1);
      g.drawImage(makeSprite(p.f, p.c, false, p.passo, true), Math.round(x - w / 2), Math.round(y - h * 25 / 27), Math.round(w), Math.round(h));
      if (p.bolha) bolha(g, x, y - h * .42, p.bolha, 2 * e);
      if (p.tonto) { g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(x + Math.cos(clock * 9 + i * 2.1) * 15 | 0, y - 46 + Math.sin(clock * 9 + i * 2.1) * 4 | 0, 3, 3); }
    } });
    fila.sort((a, b) => b.z - a.z);
    for (const q of fila) q.pinta();
  },
  fundo: 2, // comprimento do buraco
};

PROVAS.push({
  id: 'fuga', long: true, name: 'FUGA NA VIELA', tip: 'Pule, agache e desvie! Cada um tem 3 vidas', lives: 3, last: true, maps: [ARENA_RETA],
  init(J) {
    J.fuga = { dist: 0, v: FUGA.v0, curva: 0, objs: [], falta: 26, n: 0 };
    const n = players.length;
    players.slice().sort(() => Math.random() - .5).forEach((p, i) => Object.assign(p, { fx3: (i - (n - 1) / 2) * Math.min(1.1, 5.4 / n), fy3: 0, vx3: 0, vy3: 0, baixo: false, sorte: {}, lado: 0 }));
    this.poe();
  },
  // Posição na tela: usada pelas etiquetas e faíscas.
  poe() { for (const p of players) if (p.alive) { p.x = 192 + p.fx3 * 50; p.y = 175 - p.fy3 * 50; }
    vivos().sort((a, b) => a.fx3 - b.fx3).forEach((p, i) => { p.sobe = 7 + i % 2 * 9; }); // nomes em duas alturas
  },
  nasce(J, F) {
    const vivo = vivos().length, i = F.n++, r = Math.random();
    const t = i < 3 ? ['muro', 'varal', 'caixa'][i] : r < .3 ? 'muro' : r < .58 ? 'varal' : r < .85 ? 'caixa' : 'buraco', o = { t, z: FUGA.LONGE, id: i };
    if (t !== 'caixa') return void F.objs.push(o);
    const casas = [-2.2, 0, 2.2].sort(() => Math.random() - .5), quantas = vivo <= 3 && J.t > 14 && Math.random() < .5 ? 2 : 1;
    for (let k = 0; k < quantas; k++) F.objs.push({ ...o, c: casas[k] });
  },
  bate(J, p, how) {
    if (p.lives <= 1) return J.kill(p, how);
    p.lives--; p.note = 'x' + p.lives; p.safe = 1.7; p.stun = .35; p.vy3 = 3.5; p.fy3 = Math.max(p.fy3, .05);
    puff(p.x, p.y, 14, COLORS[p.skin].c); shake = 3; sfx('hit'); toPhone(p, { t: 'buzz', ms: [60, 40, 120] });
    say(p.hitT > 0 && p.hitBy ? `${p.hitBy.name} jogou ${p.name} no obstáculo!` : `${p.name} ${how}`);
  },
  passo(J, dt) {
    const F = J.fuga, play = phase === 'play', Z = FUGA.ZP, lim = FUGA.MEIA - .32;
    F.v = play ? Math.min(FUGA.vMax, FUGA.v0 + J.t * FUGA.aceler) : phase === 'count' ? FUGA.v0 : F.v * (1 - dt * 1.5);
    const anda = F.v * dt; F.dist += anda; F.curva = Math.sin(F.dist / 85) * .011;
    if (play && (F.falta -= anda) <= 0) { this.nasce(J, F); F.falta = F.v * Math.max(FUGA.folga1, FUGA.folga0 - J.t * FUGA.aperta); }
    const v = vivos();
    for (const p of v) {
      for (const k of ['cool', 'stun', 'dash', 'hitT', 'wantDash', 'safe', 'jBuf']) p[k] -= dt;
      if (p.bot && play && (p.think -= dt) <= 0) { p.think = .05 + Math.random() * .06; this.robo(F, p); }
      const livre = p.stun <= 0 && phase !== 'count', dir = livre && Math.abs(p.ix) > .35 ? Math.sign(p.ix) : 0;
      if (dir) p.lado = dir;
      if (livre && p.wantDash > 0 && p.cool <= 0) { p.wantDash = 0; p.cool = .8; p.dash = .16; p.vx3 = (dir || p.lado || (p.fx3 > 0 ? -1 : 1)) * 9; sfx('dash'); puff(p.x, p.y + 20, 4, '#fff3df'); }
      if (p.dash <= 0) p.vx3 += (dir * FUGA.lado - p.vx3) * Math.min(1, (p.stun > 0 ? 3 : 14) * dt);
      p.fx3 = Math.max(-lim, Math.min(lim, p.fx3 + p.vx3 * dt));
      const chao = p.fy3 <= 0, quer = livre && p.iy > .5;
      if (chao && p.jBuf > 0 && livre) { p.vy3 = FUGA.pulo; p.jBuf = 0; p.baixo = false; sfx('jump'); }
      p.vy3 -= FUGA.peso * (quer && p.fy3 > 0 ? 3 : 1) * dt; p.fy3 += p.vy3 * dt; // para baixo no ar: cai rápido
      if (p.fy3 <= 0) { p.fy3 = 0; p.vy3 = 0; }
      p.baixo = quer && p.fy3 <= 0;
    }
    // Ombro a ombro: empurra de leve; no tranco, joga longe.
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const a = v[i], b = v[j], dx = b.fx3 - a.fx3; if (Math.abs(dx) > .55 || Math.abs(a.fy3 - b.fy3) > .6) continue;
      const s = Math.sign(dx) || 1, by = a.dash > 0 && a.vx3 * s > 0 ? a : b.dash > 0 && b.vx3 * s < 0 ? b : null;
      if (by && play) { const to = by === a ? b : a, d = by === a ? s : -s; if (to.safe <= 0 && to.dash <= 0) { to.vx3 = d * 8.5; to.stun = .24; to.hitBy = by; to.hitT = 1.6; by.dash = 0; by.vx3 *= -.3; sfx('hit'); shake = 2; puff((a.x + b.x) / 2, a.y, 6, '#ffd23f'); toPhone(to, { t: 'buzz', ms: 80 }); continue; } }
      const k = (.55 - Math.abs(dx)) * 4 * dt * s; a.fx3 = Math.max(-lim, a.fx3 - k); b.fx3 = Math.min(lim, b.fx3 + k);
    }
    this.poe();
    for (const o of F.objs) {
      const antes = o.z; o.z -= anda;
      if (!play) continue;
      const cruza = antes > Z && o.z <= Z, dentro = o.t === 'buraco' && o.z <= Z && o.z + FUGA.fundo > Z;
      if (!cruza && !dentro) continue;
      for (const p of v) {
        if (!p.alive || p.safe > 0) continue;
        if (o.t === 'muro' && p.fy3 < .5) this.bate(J, p, 'deu de cara no muro');
        else if (o.t === 'varal' && !p.baixo && p.fy3 < 1.1) this.bate(J, p, 'se enrolou no varal');
        else if (o.t === 'caixa' && Math.abs(p.fx3 - o.c) < 1.2 && p.fy3 < 1.4) this.bate(J, p, "bateu na caixa d'água");
        else if (dentro && p.fy3 <= 0) this.bate(J, p, 'caiu no buraco');
      }
    }
    F.objs = F.objs.filter((o) => o.z + FUGA.fundo > 2);
    if (!play) return;
    for (const p of v) if (p.alive && !p.online) J.kill(p, 'saiu de fininho');
    const resta = vivos();
    if (resta.length <= 1) J.finish(resta[0] || null);
    else if (J.t > 100) { const s = resta.sort((a, b) => b.lives - a.lives); J.finish(s[0].lives > s[1].lives ? s[0] : null); }
  },
  robo(F, p) {
    p.ix = 0; p.iy = 0;
    const prox = F.objs.filter((o) => o.z + (o.t === 'buraco' ? FUGA.fundo : 0) > FUGA.ZP).sort((a, b) => a.z - b.z), o = prox[0];
    if (o) {
      const falta = (o.z - FUGA.ZP) / F.v;
      if (p.sorte.id !== o.id) p.sorte = { id: o.id, erra: Math.random() < .07 + REI.t * .0035 }; // quanto mais rápido, mais erra
      if (o.t === 'caixa') {
        const cheias = prox.filter((q) => q.id === o.id).map((q) => q.c), livres = [-2.2, 0, 2.2].filter((c) => !cheias.includes(c)), alvo = livres.sort((a, b) => Math.abs(a - p.fx3) - Math.abs(b - p.fx3))[0];
        if (falta < (p.sorte.erra ? .2 : 1.3) && cheias.some((c) => Math.abs(c - p.fx3) < 1.4)) p.ix = Math.sign(alvo - p.fx3);
      } else if (!p.sorte.erra) {
        if (o.t === 'varal') { if (falta < .3) p.iy = 1; } else if (falta < (o.t === 'muro' ? .32 : .2) && p.fy3 <= 0) p.jBuf = .1;
      }
    }
    const viz = vivos().find((q) => q !== p && Math.abs(q.fx3 - p.fx3) < 1 && q.safe <= 0);
    if (viz && p.cool <= 0 && !p.ix && Math.random() < .03) { p.ix = Math.sign(viz.fx3 - p.fx3) || 1; p.wantDash = .1; } else if (!p.ix && !p.iy && Math.random() < .12) p.ix = Math.random() < .5 ? -1 : 1;
  },
  pinta(J) {
    g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0);
    FUGA.cena(g, J.W, J.H, { ...J.fuga, tema: J.theme, gente: vivos().map((p) => ({ f: p.fant, c: p.skin, x: p.fx3, y: p.fy3, baixo: p.baixo, tonto: p.stun > 0, bolha: p.safe > 0 ? p : null, passo: p.fy3 > 0 ? 1 : passoOf(p) })) });
    g.restore();
  },
});
