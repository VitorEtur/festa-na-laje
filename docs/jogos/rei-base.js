'use strict';
// Coroa na Base: cada um tem uma base num canto. A coroa fica no meio, guardada por um machado que gira, e todo mundo tem estilingue.
// Só perde a coroa quem morre: empurrar não tira.

// Estilingue: munição sem fim. A pedra vai reto e ajuda um pouco a mira. Serve para qualquer prova de plataforma.
const ESTILINGUE = {
  VEL: 350, ALCANCE: 290, MIRA: .3, // velocidade / até onde a pedra vai / abertura da ajuda na mira (radianos)
  livre(J, ax, ay, bx, by) { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 8); for (let i = 1; i < n; i++) if (J.at(ax + (bx - ax) * i / n, ay + (by - ay) * i / n) === '#') return false; return true; },
  amigo: (a, b) => a === b || (REI.duplas() && a.par === b),
  atira(J, p, espera) {
    if (p.cool > 0) return false;
    let x = Math.abs(p.ix) > .35 ? Math.sign(p.ix) : 0, y = p.iy < -.5 ? -1 : p.iy > .5 && !p.grounded ? 1 : 0; if (!x && !y) x = p.fx;
    let a = Math.atan2(y, x), melhor = this.MIRA;
    for (const q of vivos()) {
      if (this.amigo(p, q)) continue; const dx = q.x - p.x, dy = q.y - p.y; if (Math.hypot(dx, dy) > this.ALCANCE) continue;
      const b = Math.atan2(dy, dx), d = Math.abs(Math.atan2(Math.sin(b - Math.atan2(y, x)), Math.cos(b - Math.atan2(y, x)))); if (d < melhor && this.livre(J, p.x, p.y, q.x, q.y)) { melhor = d; a = b; }
    }
    p.cool = espera; p.safe = 0; J.tiros.push({ x: p.x + Math.cos(a) * 7, y: p.y - 2 + Math.sin(a) * 7, vx: Math.cos(a) * this.VEL, vy: Math.sin(a) * this.VEL, by: p, d: 0 }); sfx('throw'); return true;
  },
  passo(J, dt) {
    J.tiros = J.tiros.filter((s) => {
      for (let i = 0; i < 2; i++) {
        s.x += s.vx * dt / 2; s.y += s.vy * dt / 2; if (J.wrap) s.x = (s.x + J.W) % J.W; s.d += this.VEL * dt / 2;
        if (J.at(s.x, s.y) === '#') { puff(s.x, s.y, 4, '#fff3df'); return false; }
        const q = vivos().find((o) => !this.amigo(s.by, o) && o.safe <= 0 && Math.abs(o.x - s.x) < 9 && s.y > o.y - 15 && s.y < o.y + 8);
        if (q) { toPhone(s.by, { t: 'buzz', ms: 40 }); J.kill(q, 'levou uma pedrada', s.by); return false; }
      }
      return s.d < this.ALCANCE;
    });
  },
  pinta(J) {
    for (const s of J.tiros) { const c = COLORS[s.by.skin].c, x = Math.round(s.x), y = Math.round(s.y); g.fillStyle = c; for (let i = 1; i < 5; i++) { g.globalAlpha = .8 - i * .17; g.fillRect(Math.round(s.x - s.vx * .011 * i) - 2, Math.round(s.y - s.vy * .011 * i) - 2, 4, 4); } g.globalAlpha = 1; g.fillStyle = '#1d1430'; g.fillRect(x - 4, y - 4, 8, 8); g.fillStyle = '#ffffff'; g.fillRect(x - 3, y - 3, 6, 6); g.fillStyle = c; g.fillRect(x - 1, y - 1, 3, 3); }
    for (const p of vivos()) { const x = Math.round(p.x + p.fx * 12), y = Math.round(p.y - 3), R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(x + a, y + b, w, h); }; R('#1d1430', -4, -6, 9, 6); R('#1d1430', -2, -1, 5, 7); R('#c98352', -3, -5, 2, 4); R('#c98352', 2, -5, 2, 4); R('#c98352', -3, -2, 7, 2); R('#8a5a30', -1, 0, 3, 5); R(p.cool > 0 ? '#ff5a4e' : '#fff3df', -1, -5, 3, 1); }
  },
};

// O mapa tem 40x22 casas (640x360, câmera mais longe). Só a metade esquerda está desenhada: a direita é o espelho.
const BASE = {
  esquerda: [
    '####################',
    '####################',
    '####################',
    '....................', // túnel de cima
    '....................',
    '#...................', // base de cima
    '#####^^###..........',
    '##########..........',
    '#..........====.....',
    '#...................',
    '#...................', // base do meio
    '#####^^##.....==....',
    '....................', // túnel do meio
    '....................',
    '####......====....==',
    '####................',
    '#...................',
    '#.....====......====',
    '#...................',
    '#...................', // base de baixo
    '#####^^##BB##..#####',
    '#############..#####',
  ],
  // Bases da esquerda [coluna, linha]; as da direita são o espelho.
  cantos: [[2, 5], [2, 19]], meio: [2, 10], TUNEIS: [4, 13],
  EIXO: { x: 320, y: 158 }, CABO: 52,
  mapa() { return { linhas: BASE.esquerda.map((l) => l + [...l].reverse().join('')), serras: [[16, 19, 23, 19, 46]], fogos: [[17, 17, 6], [10, 14, 4], [26, 14, 4]] }; },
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
  id: 'base', long: true, larga: true, campo: true, golpe: 'ATIRA', name: 'COROA NA BASE', tip: 'Leve a coroa para a sua base. Só perde quem morre!', respawn: 1.6, clock: true, maps: () => BASE.mapa(),
  // ---------- ajustes ----------
  META: 2, TEMPO: 100, SEGUNDO: 30, // entregas para ganhar / duração / quando entra o segundo machado
  TIRO: .6, TIRO_REI: 1, // espera entre tiros / com a coroa na mão
  giro: (t) => Math.min(3, 1.9 + t * .014), // velocidade do machado (radianos por segundo)
  init(J) {
    const lados = (l) => l.flatMap(([c, r]) => [{ c, r, lado: 1 }, { c: 39 - c, r, lado: -1 }]), n = players.length;
    // Dois jogadores ficam sempre de frente, na mesma altura. Três ou quatro nos cantos; cinco ou seis usam também o meio.
    let v = lados(n === 2 ? [BASE.cantos[Math.random() * 2 | 0]] : n < 5 ? BASE.cantos : [...BASE.cantos, BASE.meio]).sort(() => Math.random() - .5);
    J.casas = players.map((p, i) => ({ p, x: v[i].c * 16 + 8, y: v[i].r * 16 + 10, lado: v[i].lado }));
    for (const k of J.casas) { k.p.x = k.x; k.p.y = k.y; k.p.fx = k.lado; k.p.pts = 0; k.p.note = `0/${this.META}`; k.p.safe = 1.5; k.p.reinou = 0; }
    J.ossos = []; J.tiros = []; J.gira = Math.random() * 6.28; J.laminas = 1; J.prize = {}; this.centro(J, 0);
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
  act(J, p) { return ESTILINGUE.atira(J, p, J.prize.by === p ? this.TIRO_REI : this.TIRO); },
  step(J, dt) {
    const c = J.prize; relogio(this.TEMPO - J.t); J.gira += this.giro(J.t) * dt;
    if (J.laminas === 1 && J.t > this.SEGUNDO) { J.laminas = 2; say('Mais um machado!'); sfx('go'); }
    for (const p of vivos()) if (p.safe <= 0 && this.corte(J, p.x, p.y) < 13) J.kill(p, 'perdeu a cabeça no machado'); else GRELHA.mata(J, p);
    ESTILINGUE.passo(J, dt);
    for (const o of J.ossos) if (!o.parou) { o.vy = Math.min(300, o.vy + 800 * dt); const y = o.y + o.vy * dt; if ('#=B'.includes(J.at(o.x, y))) { o.y = Math.floor(y / 16) * 16; o.parou = true; } else o.y = y; }
    J.ossos = J.ossos.filter((o) => o.y < J.H + 20);
    if (c.by) {
      c.by.reinou += dt; const p = c.by, k = J.casas.find((q) => q.p === p); c.x = p.x; c.y = p.y - 17;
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
      if (!J.morte) { J.morte = true; say('Empate! A próxima entrega ganha'); } if (J.t > this.TEMPO + 12) J.finish(s.filter((p) => p.pts === s[0].pts).sort((a, b) => b.reinou - a.reinou)[0]); // ninguém entregou: leva quem ficou mais tempo com a coroa
    } else J.morte = false;
  },
  // Volta em qualquer lugar do mapa, menos em cima do machado, da serra ou de alguém.
  home(J) {
    const v = J.spots.filter((s) => Math.hypot(s.x - BASE.EIXO.x, s.y - BASE.EIXO.y) > 90 && !J.saws.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 60) && !J.fogos.some(([a, r, n]) => s.r === r - 1 && s.c >= a - 1 && s.c <= a + n) && !vivos().some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 110));
    return v[Math.random() * v.length | 0] || J.freeSpot();
  },
  stomped(J, up, down) { down.stun = .3; },
  died(J, p) {
    if (J.prize.by === p) this.larga(J, 0);
    if (p.y < J.H) { J.ossos.push({ x: p.x, y: p.y + 4, vy: -90, lado: p.fx }); if (J.ossos.length > 30) J.ossos.shift(); for (let i = 0; i < 7; i++) parts.push({ x: p.x, y: p.y, vx: (Math.random() - .5) * 90, vy: -40 - Math.random() * 60, g: 300, life: .4 + Math.random() * .3, color: '#d8324f' }); }
  },
  speed(J, p) { return J.prize.by === p ? .9 : p.bot ? .95 : 1; },
  under(J) {
    for (const k of J.casas) BASE.casa(g, k.x, k.y + 6, k.p.skin, k.p.pts, this.META, k.lado, J.prize.by === k.p);
    GRELHA.pinta(J);
    for (const y of BASE.TUNEIS) for (const d of [-1, 1]) for (let k = 0; k < 2; k++) { g.fillStyle = (Math.floor(clock * 5) + k) % 2 ? '#4fe3dc' : '#1f8d95'; for (let i = 0; i < 5; i++) g.fillRect(d < 0 ? 4 + k * 8 + i : J.W - 5 - k * 8 - i, y * 16 + 15 - i, 1, 2 + i * 2); }
    // Até onde o machado alcança.
    g.fillStyle = J.theme === 2 ? 'rgba(181,43,58,.6)' : 'rgba(255,90,78,.5)'; for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; g.fillRect(BASE.EIXO.x + Math.cos(a) * 60 - 1 | 0, BASE.EIXO.y + Math.sin(a) * 60 - 1 | 0, 2, 2); }
    for (const o of J.ossos) BASE.caveira(g, o.x, o.y, o.lado);
  },
  over(J) {
    for (let i = 0; i < J.laminas; i++) BASE.machado(g, BASE.EIXO.x, BASE.EIXO.y, J.gira + i * Math.PI, BASE.CABO, i === J.laminas - 1);
    ESTILINGUE.pinta(J); const c = J.prize; J.img(J.gold, c.x, c.y);
    if (c.by) { const y = c.y - 17 + Math.round(Math.sin(clock * 7) * 2), x = Math.round(c.x); for (const [q, z] of [['#1d1430', 1], ['#ffd23f', 0]]) { g.fillStyle = q; for (let i = 0; i < 5; i++) g.fillRect(x - 5 + i - z, y + i - z, 11 - i * 2 + z * 2, 1 + z * 2); } } // seta: com a câmera longe, todo mundo acha o dono
  },
  bot(J, p) {
    const c = J.prize, k = J.casas.find((q) => q.p === p), outros = vivos().filter((q) => q !== p);
    if (c.by === p) J.goTo(p, k.x, k.y); else { J.goTo(p, c.x, c.by ? c.by.y : c.y); }
    // Atira em quem está na mesma altura; com a coroa na rua, mira no dono dela.
    if (p.cool <= 0) for (const q of outros) { const dx = q.x - p.x; if (!ESTILINGUE.amigo(p, q) && q.safe <= 0 && Math.abs(q.y - p.y) < 14 && Math.abs(dx) < 230 && Math.random() < (q === c.by ? .3 : .1)) { p.ix = Math.sign(dx) || p.fx; p.fx = p.ix; p.wantDash = .1; break; } }
    J.fogos.forEach(([a, r, n], i) => { if (GRELHA.fogo(J, i) && Math.abs(p.y + 6 - r * 16) < 8 && p.x > a * 16 - 22 && p.x < (a + n) * 16 + 22 && Math.random() < .7) { p.ix = p.ix || (p.x < (a + n / 2) * 16 ? -1 : 1); J.press(p); } });
    // Fora do alcance do machado, espera ele passar.
    const d = Math.hypot(p.x - BASE.EIXO.x, p.y - BASE.EIXO.y);
    if (d > 56 && d < 96 && p.grounded && Math.random() < .85 && [.15, .3, .45].some((t) => this.corte(J, p.x + p.ix * 100 * t, p.y, t) < 20)) { p.ix = 0; p.jBuf = 0; }
  },
});
