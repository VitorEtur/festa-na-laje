'use strict';
// Coroa na Base: cada um tem uma base num canto. A coroa fica no meio, guardada por um machado que gira.
// O mapa tem 30x17 casas (480x270). Só a metade esquerda está desenhada: a direita é o espelho.
const BASE = {
  esquerda: [
    '###############',
    '###############',
    '...............', // túnel de cima
    '...............',
    '#..............', // base de cima
    '#####^^##......',
    '#########......',
    '#........==....',
    '#..............', // base do meio
    '#####^^#....###',
    '########.......',
    '...............', // túnel de baixo
    '.........==....',
    '#..............',
    '#..............', // base de baixo
    '#####^^###..###',
    '##########..###',
  ],
  // Bases da esquerda [coluna, linha]; as da direita são o espelho.
  cantos: [[2, 4], [2, 14]], meio: [2, 8],
  EIXO: { x: 240, y: 126 }, CABO: 52,
  mapa() { return { linhas: BASE.esquerda.map((l) => l + [...l].reverse().join('')), serras: [[12, 14, 17, 14, 42]] }; },
  // Caveirinha de quem ficou pelo caminho, com um pingo de sangue.
  caveira(g, x, y, lado) {
    const X = Math.round(x), Y = Math.round(y), R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(X + (lado < 0 ? -a - w : a), Y + b, w, h); };
    R('#c22436', -6, -1, 12, 1); R('#e63b4e', -8, 0, 5, 1); R('#c22436', 5, 0, 4, 1); R('#1d1430', -5, -9, 10, 9); R('#f4f1ea', -4, -8, 8, 5); R('#f4f1ea', -3, -3, 6, 2);
    R('#1d1430', -3, -6, 2, 2); R('#1d1430', 1, -6, 2, 2); R('#1d1430', -1, -2, 1, 1); R('#1d1430', 1, -2, 1, 1); R('#c22436', 2, -8, 2, 2); R('#e63b4e', 3, -6, 1, 2);
  },
  // Bandeira e tapete na cor do dono, com uma coroinha acesa por entrega.
  casa(g, x, y, cor, tem, meta, lado, perto) {
    const X = Math.round(x), Y = Math.round(y), { c, d } = COLORS[cor], onda = Math.floor(clock * 5) % 2;
    if (perto && Math.floor(clock * 6) % 2) { g.fillStyle = c; g.globalAlpha = .35; g.fillRect(X - 22, Y - 34, 44, 34); g.globalAlpha = 1; }
    g.fillStyle = '#1d1430'; g.fillRect(X - 23, Y - 1, 46, 5); g.fillStyle = c; g.fillRect(X - 22, Y, 44, 3); g.fillStyle = d; g.fillRect(X - 22, Y + 2, 44, 1);
    const m = X - lado * 18, B = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(lado > 0 ? m + a : m - a - w, Y + b, w, h); };
    B('#1d1430', -1, -32, 4, 32); B('#c9ccd8', 0, -31, 2, 31); B('#1d1430', 2, -32, 17, 11); B(c, 2, -31, 15, 9); B(d, onda ? 9 : 5, -31, 3, 9);
    for (let i = 0; i < meta; i++) { const px = X - meta * 6 + i * 12 + 6; g.globalAlpha = i < tem ? 1 : .3; g.drawImage(REI.gold, px - REI.gold.width / 2 | 0, Y - 45); g.globalAlpha = 1; }
  },
  machado(g, x, y, a, R, cima) {
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a);
    g.fillStyle = '#1d1430'; g.fillRect(0, -3, R - 4, 6); g.fillStyle = '#8a5a30'; g.fillRect(0, -2, R - 5, 4); g.fillStyle = '#b87a42'; g.fillRect(0, -2, R - 5, 1);
    for (const s of [1, -1]) {
      g.save(); g.scale(1, s);
      // Lâmina em meia-lua: estreita no cabo e larga no fio.
      const larg = [9, 9, 10, 12, 15, 19, 23, 27, 29, 29, 27, 22, 14], m = R - 11;
      g.fillStyle = '#1d1430'; larg.forEach((w, q) => g.fillRect(m - w / 2 - 1, q + 1, w + 2, 3));
      larg.forEach((w, q) => { g.fillStyle = q > 8 ? '#f2f4fa' : q > 4 ? '#aab2c5' : '#8089a3'; g.fillRect(m - w / 2, q + 2, w, 1); }); g.restore();
    }
    g.fillStyle = '#5b6076'; g.fillRect(R - 15, -3, 11, 6); g.restore();
    if (cima) { g.fillStyle = '#1d1430'; g.fillRect(x - 5, y - 5, 10, 10); g.fillStyle = '#aab2c5'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#ff5a4e'; g.fillRect(x - 2, y - 2, 4, 4); }
  },
};

PROVAS.push({
  id: 'base', long: true, larga: true, name: 'COROA NA BASE', tip: 'Pegue a coroa no meio e leve para a sua base!', respawn: 1.3, clock: true, maps: () => BASE.mapa(),
  // ---------- ajustes ----------
  META: 2, TEMPO: 100, SEGUNDO: 30, // entregas para ganhar / duração / quando entra o segundo machado
  giro: (t) => Math.min(3, 1.9 + t * .014), // velocidade do machado (radianos por segundo)
  init(J) {
    const lados = (l) => l.flatMap(([c, r]) => [{ c, r, lado: 1 }, { c: 29 - c, r, lado: -1 }]), n = players.length;
    // Dois jogadores ficam sempre de frente, na mesma altura. Três ou quatro nos cantos; cinco ou seis usam também o meio.
    let v = lados(n === 2 ? [BASE.cantos[Math.random() * 2 | 0]] : n < 5 ? BASE.cantos : [...BASE.cantos, BASE.meio]).sort(() => Math.random() - .5);
    J.casas = players.map((p, i) => ({ p, x: v[i].c * 16 + 8, y: v[i].r * 16 + 10, lado: v[i].lado }));
    for (const k of J.casas) { k.p.x = k.x; k.p.y = k.y; k.p.fx = k.lado; k.p.pts = 0; k.p.note = `0/${this.META}`; }
    J.ossos = []; J.gira = Math.random() * 6.28; J.laminas = 1; J.prize = {}; this.centro(J, 0);
  },
  centro(J, espera) { Object.assign(J.prize, { x: BASE.EIXO.x, y: BASE.EIXO.y + 10, vx: 0, vy: 0, by: null, lock: espera, casa: true, solta: 0 }); },
  larga(J, vx) { Object.assign(J.prize, { by: null, vx, vy: -160, lock: .35, casa: false, solta: 0 }); },
  // Distância do ponto até a parte que corta (a ponta do cabo), daqui a `t` segundos.
  corte(J, x, y, t = 0) {
    let d = 1e9;
    for (let i = 0; i < J.laminas; i++) {
      const a = J.gira + this.giro(J.t) * t + i * Math.PI, cx = Math.cos(a), cy = Math.sin(a), px = x - BASE.EIXO.x, py = y - BASE.EIXO.y;
      const k = Math.max(BASE.CABO * .5, Math.min(BASE.CABO, px * cx + py * cy)); d = Math.min(d, Math.hypot(px - cx * k, py - cy * k));
    }
    return d;
  },
  step(J, dt) {
    const c = J.prize; relogio(this.TEMPO - J.t); J.gira += this.giro(J.t) * dt;
    if (J.laminas === 1 && J.t > this.SEGUNDO) { J.laminas = 2; say('Mais um machado!'); sfx('go'); }
    for (const p of vivos()) if (p.safe <= 0 && this.corte(J, p.x, p.y) < 13) J.kill(p, 'perdeu a cabeça no machado');
    for (const o of J.ossos) if (!o.parou) { o.vy = Math.min(300, o.vy + 800 * dt); const y = o.y + o.vy * dt; if ('#=B'.includes(J.at(o.x, y))) { o.y = Math.floor(y / 16) * 16; o.parou = true; } else o.y = y; }
    J.ossos = J.ossos.filter((o) => o.y < J.H + 20);
    if (c.by) {
      const p = c.by, k = J.casas.find((q) => q.p === p); c.x = p.x; c.y = p.y - 13;
      if (k && Math.abs(p.x - k.x) < 22 && Math.abs(p.y - k.y) < 12) {
        p.pts++; p.note = `${p.pts}/${this.META}`; puff(k.x, k.y - 10, 24, '#ffd23f'); sfx('win'); say(`${p.name} levou a coroa para casa!`); toPhone(p, { t: 'buzz', ms: [60, 40, 120] });
        this.centro(J, 1.5); if (p.pts >= this.META || J.t > this.TEMPO) return J.finish(p);
      }
    } else {
      c.lock -= dt;
      if (!c.casa) {
        c.solta += dt; c.vy = Math.min(260, c.vy + 600 * dt); c.vx *= 1 - dt;
        const x = (c.x + c.vx * dt + J.W) % J.W; if (J.at(x, c.y) === '#') c.vx *= -.6; else c.x = x;
        if (c.vy < 0 && J.at(c.x, c.y - 5) === '#') c.vy = 0;
        const y = c.y + c.vy * dt; if (c.vy > 0 && '#=B'.includes(J.at(c.x, y + 4))) { c.y = Math.floor((y + 4) / 16) * 16 - 4; c.vy = 0; c.vx *= .8; } else c.y = y;
        if (c.y > J.H + 8 || J.at(c.x, c.y + 3) === '^' || c.solta > 7) { this.centro(J, .8); say('A coroa voltou para o meio'); }
      }
      const p = c.lock <= 0 && vivos().find((q) => q.stun <= 0 && Math.abs(q.x - c.x) < 12 && Math.abs(q.y - c.y) < 14);
      if (p) { c.by = p; c.casa = false; sfx('crown'); say(`${p.name} pegou a coroa!`); toPhone(p, { t: 'buzz', ms: 60 }); }
    }
    if (J.t > this.TEMPO) {
      const s = players.slice().sort((a, b) => b.pts - a.pts); if (s[0].pts > s[1].pts) return J.finish(s[0]);
      if (!J.morte) { J.morte = true; say('Empate! A próxima entrega ganha'); } if (J.t > this.TEMPO + 12) J.finish(null);
    } else J.morte = false;
  },
  // Volta em qualquer lugar do mapa, menos em cima do machado, da serra ou de alguém.
  home(J) {
    const v = J.spots.filter((s) => Math.hypot(s.x - BASE.EIXO.x, s.y - BASE.EIXO.y) > 90 && !J.saws.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 48) && !vivos().some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 30));
    return v[Math.random() * v.length | 0] || J.freeSpot();
  },
  pushed(J, by, to) { if (J.prize.by === to) this.larga(J, Math.sign(to.vx) * 90); },
  stomped(J, up, down) { down.stun = .3; if (J.prize.by === down) this.larga(J, (Math.random() - .5) * 160); },
  died(J, p) {
    if (J.prize.by === p) this.larga(J, 0);
    if (p.y < J.H) { J.ossos.push({ x: p.x, y: p.y + 4, vy: -90, lado: p.fx }); if (J.ossos.length > 30) J.ossos.shift(); for (let i = 0; i < 7; i++) parts.push({ x: p.x, y: p.y, vx: (Math.random() - .5) * 90, vy: -40 - Math.random() * 60, g: 300, life: .4 + Math.random() * .3, color: '#d8324f' }); }
  },
  speed(J, p) { return J.prize.by === p ? .92 : p.bot ? .95 : 1; },
  under(J) {
    for (const k of J.casas) BASE.casa(g, k.x, k.y + 6, k.p.skin, k.p.pts, this.META, k.lado, J.prize.by === k.p);
    for (const y of [2, 11]) for (const d of [-1, 1]) for (let k = 0; k < 2; k++) { g.fillStyle = (Math.floor(clock * 5) + k) % 2 ? '#4fe3dc' : '#1f8d95'; for (let i = 0; i < 5; i++) g.fillRect(d < 0 ? 4 + k * 8 + i : 475 - k * 8 - i, y * 16 + 15 - i, 1, 2 + i * 2); }
    // Até onde o machado alcança.
    g.fillStyle = J.theme === 2 ? 'rgba(181,43,58,.6)' : 'rgba(255,90,78,.5)'; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; g.fillRect(BASE.EIXO.x + Math.cos(a) * 60 - 1 | 0, BASE.EIXO.y + Math.sin(a) * 60 - 1 | 0, 2, 2); }
    for (const o of J.ossos) BASE.caveira(g, o.x, o.y, o.lado);
  },
  over(J) {
    for (let i = 0; i < J.laminas; i++) BASE.machado(g, BASE.EIXO.x, BASE.EIXO.y, J.gira + i * Math.PI, BASE.CABO, i === J.laminas - 1);
    J.img(J.gold, J.prize.x, J.prize.y);
  },
  bot(J, p) {
    const c = J.prize, k = J.casas.find((q) => q.p === p), outros = vivos().filter((q) => q !== p);
    if (c.by === p) J.goTo(p, k.x, k.y); else { J.goTo(p, c.x, c.by ? c.by.y : c.y); J.botPush(p, c.by || perto(p, outros), c.by ? .3 : .04); }
    // Fora do alcance do machado, espera ele passar.
    const d = Math.hypot(p.x - BASE.EIXO.x, p.y - BASE.EIXO.y);
    if (d > 56 && d < 92 && p.grounded && Math.random() < .85 && [.15, .3, .45].some((t) => this.corte(J, p.x + p.ix * 100 * t, p.y, t) < 20)) { p.ix = 0; p.jBuf = 0; }
  },
});
