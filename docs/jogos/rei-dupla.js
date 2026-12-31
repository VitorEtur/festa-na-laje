'use strict';
// Provas em dupla: 2 contra 2 ou 2 contra 2 contra 2. `dupla: true` faz o motor completar com robôs de reserva e dar o pedaço aos dois.
const DUPLA = {
  cores: [['#ff5a4e', '#ffb3ab', 'vermelha'], ['#3fa7ff', '#b8dfff', 'azul'], ['#ffd23f', '#fff0b0', 'amarela']],
  sorteia() { if (REI.duplas()) return [0, 1, 2].map((t) => players.filter((p) => p.time === t)).filter((t) => t.length); const v = players.slice().sort(() => Math.random() - .5), n = v.length / 2; v.forEach((p, i) => { p.time = i % n; p.par = v[(i + n) % v.length]; }); return Array.from({ length: n }, (_, t) => v.filter((p) => p.time === t)); },
  // Aro embaixo do pé na cor da dupla.
  aro(p, x = p.x, y = p.y + 6) { g.strokeStyle = '#1d1430'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 12, 3.4, 0, 0, 6.29); g.stroke(); g.strokeStyle = this.cores[p.time][0]; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; },
};


// ---------- VARAL HUMANO (duplas) ----------
// Cada dupla segura um varal. Esticado, ele derruba quem for de outra dupla.
PROVAS.push({
  id: 'varalhumano', dupla: true, long: true, larga: true, walls: true, name: 'VARAL HUMANO', tip: 'Em dupla! Estiquem o varal e derrubem os outros', respawn: 1.8, clock: true, golpe: 'PUXA',
  maps: [
    telao({ 5: '...........========...........', 8: '....======..........======....', 11: '............======............', 14: '##############################', 15: '##############################', 16: '##############################' }),
    telao({ 6: '.....=====..........=====.....', 9: '............======............', 11: '..=====................=====..', 14: '##############################', 15: '##############################', 16: '##############################' }),
  ],
  TEMPO: 60, META: 12, CURTO: 42, LONGO: 128, // varal mais curto que CURTO fica frouxo; LONGO é o máximo
  init(J) { J.times = DUPLA.sorteia(); J.placarT = J.times.map(() => 0); const n = J.times.length; J.times.forEach((t, i) => t.forEach((p, k) => { p.x = 480 * (i + .5) / n + (k ? 20 : -20); p.y = 218; p.fx = k ? -1 : 1; p.note = '0'; })); },
  armado(J, t) { const [a, b] = t; if (!a.alive || !b.alive || a.safe > 0 || b.safe > 0) return false; return Math.hypot(a.x - b.x, a.y - b.y) > this.CURTO && Math.max(Math.hypot(a.vx, a.vy), Math.hypot(b.vx, b.vy)) > 45; },
  // PUXA: traz o parceiro voando. Salva quem está longe e muda o varal de altura.
  act(J, p) { const q = p.par; if (!q.alive || p.cool > 0) return true; const dx = p.x - q.x, dy = p.y - q.y, l = Math.hypot(dx, dy) || 1; if (l < 24) return true; q.vx = dx / l * 300; q.vy = Math.min(-130, dy / l * 300); q.dash = .12; q.grounded = false; q.left = 1; p.cool = .8; p.safe = 0; sfx('boing'); toPhone(q, { t: 'buzz', ms: 50 }); return true; },
  after(J, dt) {
    relogio(this.TEMPO - J.t);
    for (const t of J.times) {
      const [a, b] = t; if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, sobra = l - this.LONGO;
      if (sobra > 0) { const k = Math.min(9, sobra * 9 * dt); J.moveX(a, dx / l * k); J.moveX(b, -dx / l * k); const f = sobra * 16 * dt; if (!a.grounded) a.vy += dy / l * f; if (!b.grounded) b.vy -= dy / l * f; }
      if (!this.armado(J, t)) continue;
      for (const q of vivos()) if (q.time !== a.time && q.safe <= 0 && (PIPA.cruza(a.x, a.y - 1, b.x, b.y - 1, q.x, q.y - 11, q.x, q.y + 5) || PIPA.cruza(a.x, a.y - 1, b.x, b.y - 1, q.x - 5, q.y - 3, q.x + 5, q.y - 3))) {
        const by = Math.hypot(a.x - q.x, a.y - q.y) < Math.hypot(b.x - q.x, b.y - q.y) ? a : b; J.kill(q, 'caiu no varal', by); say(`${a.name} e ${b.name} derrubaram ${q.name}!`);
        J.placarT[a.time]++; for (const p of t) { p.pts = J.placarT[a.time]; p.note = String(p.pts); toPhone(p, { t: 'buzz', ms: 60 }); } if (J.placarT[a.time] >= this.META) return this.fim(J, a.time);
      }
    }
    if (J.t > this.TEMPO) { const m = Math.max(...J.placarT), v = J.placarT.map((n, i) => [n, i]).filter((q) => q[0] === m); if (v.length === 1 || J.t > this.TEMPO + 20) this.fim(J, v[0][1]); else say('Empate! A próxima queda decide'); }
  },
  fim(J, t) { J.finish(J.times[t][0]); }, // o motor dá o pedaço para os dois
  home(J, p) { const q = p.par; if (q.alive) return { x: Math.max(20, Math.min(460, q.x + (q.x < 240 ? 22 : -22))), y: Math.max(40, q.y - 26) }; return J.freeSpot(); },
  under(J) {
    for (const p of vivos()) if (p.grounded) DUPLA.aro(p);
    for (const t of J.times) {
      const [a, b] = t; if (!a.alive || !b.alive) continue; const on = this.armado(J, t), l = Math.hypot(a.x - b.x, a.y - b.y), cai = Math.max(2, (this.LONGO - l) * .16), [c, claro] = DUPLA.cores[a.time], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + cai;
      const traco = (q, w) => { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(a.x, a.y - 1); g.quadraticCurveTo(mx, my, b.x, b.y - 1); g.stroke(); }; traco('#1d1430', on ? 5 : 3); traco(on ? claro : c, on ? 3 : 1);
      for (let i = 1, n = Math.max(2, l / 17 | 0); i < n; i++) { // roupa pendurada
        const k = i / n, x = (1 - k) ** 2 * a.x + 2 * k * (1 - k) * mx + k * k * b.x, y = (1 - k) ** 2 * (a.y - 1) + 2 * k * (1 - k) * my + k * k * (b.y - 1), z = Math.round(Math.sin(clock * 7 + i) * 1.4); g.fillStyle = '#1d1430'; g.fillRect(x - 5 | 0, y | 0, 10, 10); g.fillStyle = i % 2 ? c : '#fff3df'; g.fillRect((x - 4 | 0), y + 1 | 0, 8, 6); g.fillRect((x - 3 + z | 0), y + 6 | 0, 6, 3);
      }
    }
  },
  bot(J, p) {
    const q = p.par; if (!q.alive) return J.goTo(p, 240 + (p.x < 240 ? -150 : 150), 218);
    const foe = perto({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, vivos().filter((o) => o.time !== p.time && o.safe <= 0)); if (!foe) return J.goTo(p, q.x + (p.x < q.x ? -60 : 60), 218);
    const lado = p.x === q.x ? (p.skin < q.skin ? -1 : 1) : Math.sign(p.x - q.x); J.goTo(p, Math.max(14, Math.min(466, foe.x + lado * 46)), foe.y);
    if (p.grounded && Math.random() < .07) J.press(p); if (Math.hypot(p.x - q.x, p.y - q.y) > 118 && Math.random() < .12) p.wantDash = .1;
  },
  speed(J, p) { return p.bot ? .85 : 1; },
  regra: { dura: 4.8, golpe: 'PUXA', acao: 'traz o parceiro', dicas: ['O aro no chão mostra a sua dupla', 'O varal só derruba esticado e em movimento', 'Pule o varal dos outros. 12 quedas ganham'], cena(t) {
  D.chao(); const g = D.g, x = vai(t, .4, 2.4, 18, 62), y = vai(t, .4, 2.4, 60, 124), p = vai(t, 1.4, 2.4, 0, 0), on = t > .5; for (const [q, l] of [['#1d1430', 5], [on ? '#b8dfff' : '#3fa7ff', on ? 3 : 1]]) { g.strokeStyle = q; g.lineWidth = l; g.beginPath(); g.moveTo(x, CHAO - 9); g.quadraticCurveTo((x + y) / 2, CHAO - 6, y, CHAO - 9); g.stroke(); } g.lineWidth = 1;
  for (let i = 1; i < 3; i++) { g.fillStyle = i % 2 ? '#3fa7ff' : '#fff3df'; g.fillRect(x + (y - x) * i / 3 - 4, CHAO - 7, 8, 7); } D.boneco('rival', 104, CHAO - (t < 1.6 ? 0 : p), { esq: true, some: entre(t, 1.75, 1.95) }); D.bum(104, CHAO - 10, (t - 1.75) / .35); D.boneco('eu', x, CHAO, { corre: durante(t, .4, 2.4) }); D.boneco('outro', y, CHAO, { corre: durante(t, .4, 2.4) }); if (t > 2.2) D.texto('+1', 92, 28, '#ffd23f'); D.aperta('setas', durante(t, .4, 2.4));
} },
});

// ---------- MUDANÇA ----------
// Cada um segura uma ponta do sofá e sobe a escada. Longe demais, tonto ou em alturas muito diferentes: o sofá cai.
const SOFA = {
  im: new Map(),
  // Sofá em pixel, na cor da dupla.
  de(t) {
    let cv = this.im.get(t); if (cv) return cv; cv = document.createElement('canvas'); cv.width = 46; cv.height = 20; const s = cv.getContext('2d'), [c, claro] = DUPLA.cores[t], R = (q, x, y, w, h) => { s.fillStyle = q; s.fillRect(x, y, w, h); };
    R('#1d1430', 5, 0, 36, 12); R('#1d1430', 0, 5, 46, 12); R('#1d1430', 4, 16, 5, 4); R('#1d1430', 37, 16, 5, 4); R(c, 6, 1, 34, 9); R(claro, 7, 2, 15, 1); R(claro, 24, 2, 15, 1); R('#1d1430', 22, 2, 1, 8);
    R(claro, 8, 9, 14, 4); R(claro, 24, 9, 14, 4); R(c, 8, 13, 30, 3); R(c, 1, 6, 6, 10); R(c, 39, 6, 6, 10); R(claro, 2, 7, 3, 1); R(claro, 40, 7, 3, 1); this.im.set(t, cv); return cv;
  },
  desenha(g, t, x, y, a = 0) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); g.drawImage(this.de(t), -23, -10); g.restore(); },
  porta(g, x, pe) { const R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(x + a, pe + b, w, h); }; R('#1d1430', -14, -40, 28, 40); R('#ffd98a', -12, -38, 24, 38); R('#7a4a28', -12, -38, 9, 38); R('#5a3420', -10, -35, 5, 13); R('#5a3420', -10, -18, 5, 14); R('#ffd23f', -6, -20, 2, 2); },
};
PROVAS.push({
  id: 'mudanca', dupla: true, long: true, larga: true, walls: true, ghost: true, name: 'DIA DE MUDANÇA', tip: 'Em dupla! Levem 2 sofás até a casa nova, lá em cima', clock: true,
  maps: [telao({
    6: '.......#######################', 7: '#####.........................', 8: '.....##.......................', 9: '.......##.....................', 10: '#############..########.......',
    11: '.........................#####', 12: '.......................##.....', 13: '.....................##.......', 14: '...................##.........', 15: '##############################', 16: '##############################',
  })],
  TEMPO: 90, META: 2, PORTA: [452, 96], VEL: 80,
  // Caminho do sofá, para os robôs e para saber quem está na frente.
  ROTA: [[290, 230], [440, 166], [340, 150], [150, 150], [40, 102], [150, 86], [452, 86]],
  larga(J, s) { s.x = 76 + s.t * 34; s.y = 230; s.vy = 0; s.leva = false; s.rota = 0; s.trava = s.t * 34 / this.VEL; J.times[s.t].forEach((p, k) => { J.body(p); p.x = s.x + (k ? 24 : -24); p.y = 234; p.fx = k ? -1 : 1; p.safe = 0; }); }, // quem larga na frente espera um tiquinho
  init(J) { J.times = DUPLA.sorteia(); J.sofas = J.times.map((_, t) => ({ t, n: 0 })); for (const s of J.sofas) this.larga(J, s); for (const p of players) p.note = '0/' + this.META; },
  avanco(s) { return s.n * 2000 + (s.y > 178 ? s.x : s.y > 100 ? 960 - s.x : 960 + s.x); },
  speed(J, p) { const s = J.sofas[p.time]; return s.leva ? .8 : 1; },
  solta(J, s) { if (!s.leva) return; s.leva = false; s.trava = .6; s.vy = -60; s.caiu = 1; sfx('stomp'); for (const p of J.times[s.t]) toPhone(p, { t: 'buzz', ms: 60 }); },
  after(J, dt) {
    relogio(this.TEMPO - J.t);
    for (const s of J.sofas) {
      const [a, b] = J.times[s.t], [e, d] = a.x < b.x ? [a, b] : [b, a]; s.trava -= dt; s.caiu -= dt;
      if (s.leva) {
        const l = d.x - e.x, k = Math.min(4, Math.abs(l - 44) * 8 * dt); if (l < 38) { J.moveX(e, -k); J.moveX(d, k); } else if (l > 50) { J.moveX(e, k); J.moveX(d, -k); }
        if (a.stun > 0 || b.stun > 0 || Math.abs(a.y - b.y) > 56 || l > 78 || l < 8) this.solta(J, s); else { s.x = (a.x + b.x) / 2; s.y = (a.y + b.y) / 2 - 9; s.a = Math.max(-.7, Math.min(.7, Math.atan2(d.y - e.y, Math.max(20, l)))); }
        if (s.leva && Math.abs(s.x - this.PORTA[0]) < 30 && s.y < this.PORTA[1]) {
          s.n++; for (const p of [a, b]) { p.note = s.n + '/' + this.META; toPhone(p, { t: 'buzz', ms: [60, 40, 120] }); } sfx('crown'); puff(s.x, s.y, 20, DUPLA.cores[s.t][0]); say(`${a.name} e ${b.name} entregaram um sofá!`);
          if (s.n >= this.META) return J.finish(a); this.larga(J, s);
        }
      } else {
        s.a = (s.a || 0) * .8; s.vy = Math.min(300, s.vy + 800 * dt); s.y += s.vy * dt; for (const x of [s.x - 14, s.x + 14]) if (s.vy > 0 && J.at(x, s.y + 10) === '#') { s.y = Math.floor((s.y + 10) / 16) * 16 - 10; s.vy = 0; if (J.at(s.x, s.y + 12) !== '#') s.x += Math.sign(s.x - x) * 70 * dt; } // na quina, escorrega
        if (s.trava <= 0 && [a, b].every((p) => p.alive && p.stun <= 0 && Math.abs(p.x - s.x) < 40 && Math.abs(p.y - s.y) < 36) && d.x - e.x > 12) { s.leva = true; sfx('join'); }
      }
      while (s.rota < this.ROTA.length - 1 && Math.hypot(s.x - this.ROTA[s.rota][0], s.y - this.ROTA[s.rota][1]) < 30) s.rota++;
    }
    if (J.t > this.TEMPO) { const v = J.sofas.slice().sort((a, b) => this.avanco(b) - this.avanco(a))[0]; J.finish(J.times[v.t][0]); }
  },
  bot(J, p) {
    const s = J.sofas[p.time], q = p.par, foe = perto(p, vivos().filter((o) => o.time !== p.time));
    if (!s.leva) { // vai para uma ponta: a que estiver livre
      const lado = p.x === q.x ? (p.num < q.num ? -1 : 1) : Math.sign(p.x - q.x), x = Math.max(12, Math.min(468, s.x + lado * 22)); if (Math.abs(p.x - x) < 14 && Math.abs(p.y - s.y) < 36) { p.ix = 0; J.botPush(p, foe, .06); return; }
      if (p.y < s.y - 36) { p.ix = p.y < 100 && p.x > 112 ? -1 : s.y > 180 && p.y < 170 && p.x < 376 ? Math.sign((p.x > 300 ? 392 : 224) - p.x) : Math.sign(x - p.x); return; } // o sofá ficou lá embaixo: desce pelo vão mais perto, sem pular
      return J.goTo(p, x, s.y);
    }
    // Volta um ponto da rota se caiu para o andar de baixo.
    if (s.y > 180) s.rota = Math.min(s.rota, s.x > 270 ? 1 : 0); else if (s.y > 112 && s.rota > 4) s.rota = 3;
    const [x, y] = this.ROTA[s.rota], dir = Math.sign(x - s.x) || 1, frente = Math.sign(p.x - q.x) === dir; J.goTo(p, x + (frente ? 22 : -22) * dir, y);
    if (frente && Math.abs(p.x - q.x) > 56) p.ix = 0; if (!frente && q.y < p.y - 14 && p.grounded && Math.random() < .5) J.press(p); // espera o parceiro e acompanha o pulo dele
  },
  under(J) { SOFA.porta(g, ...this.PORTA); for (const p of vivos()) if (p.grounded) DUPLA.aro(p); },
  over(J) { for (const s of J.sofas) { SOFA.desenha(g, s.t, s.x, s.y - (s.leva ? 6 : 0), s.a); if (s.caiu > 0) { D.g = g; D.texto('SOLTOU!', s.x, s.y - 26, '#ff5a4e'); } } },
  regra: { dura: 5.4, golpe: 'EMPURRÃO', acao: 'derruba rival', dicas: ['Cada um numa ponta do sofá: ele sobe sozinho', 'Pulem juntos. Longe um do outro, o sofá cai', 'Dê um empurrão nos rivais para eles soltarem'], cena(t) {
    const g = D.g; for (let c = 0; c < 7; c++) g.drawImage(REI.tile.top[c % 3], c * 16, CHAO); for (let c = 7; c < 10; c++) { g.drawImage(REI.tile.top[c % 3], c * 16, CHAO - 16); g.drawImage(REI.tile.in[c % 3], c * 16, CHAO); } SOFA.porta(g, 146, CHAO - 16);
    const x = vai(t, .6, 3.6, 40, 122), f = (q) => { const k = entre(q, 98, 112); return CHAO - 16 * k - pulo(q, 92, 116, 12); }, a = x - 21, b = x + 21, y1 = f(a), y2 = f(b), anda = durante(t, .6, 3.6);
    D.boneco('eu', a, y1, { corre: anda }); D.boneco('outro', b, y2, { corre: anda }); SOFA.desenha(g, 1, x, (y1 + y2) / 2 - 20, Math.atan2(y2 - y1, 42)); if (t > 3.8) D.texto('1/2', 80, 24, '#ffd23f'); else if (t < .6) D.texto('Pega aí!', 40, 26); D.aperta('setas', anda); D.aperta('pulo', durante(t, 2.5, 2.8) || durante(t, 1.2, 1.4));
  } },
});

// ---------- CARRINHO DE ROLIMÃ ----------
// Ladeira abaixo. O piloto escolhe a faixa e dá fechada; quem vai atrás pula e empurra. No meio da ladeira, trocam de lugar.
const ROLIMA = {
  INCLINA: .13, TOPO: 74, LARGA: 108, FIM: 6600,
  tela(d, y, cam) { const x = d - cam; return [x, this.TOPO + x * this.INCLINA + y * this.LARGA]; },
  im: new Map(),
  carro(t) {
    let cv = this.im.get(t); if (cv) return cv; cv = document.createElement('canvas'); cv.width = 64; cv.height = 24; const s = cv.getContext('2d'), [c, claro] = DUPLA.cores[t];
    for (let x = 0; x < 64; x++) { const y = 2 + (x * this.INCLINA | 0); s.fillStyle = '#1d1430'; s.fillRect(x, y, 1, 7); if (x && x < 63) { s.fillStyle = claro; s.fillRect(x, y + 1, 1, 1); s.fillStyle = c; s.fillRect(x, y + 2, 1, 2); s.fillStyle = '#a8702e'; s.fillRect(x, y + 4, 1, 2); } }
    for (const x of [10, 53]) { const y = 11 + (x * this.INCLINA | 0); for (const [q, r] of [['#1d1430', 5], ['#c9d0de', 3], ['#5d5170', 1]]) { s.fillStyle = q; for (let b = -r; b <= r; b++) { const w = Math.round(Math.sqrt((r + .4) ** 2 - b * b)); s.fillRect(x - w, y + b, w * 2 + 1, 1); } } } this.im.set(t, cv); return cv;
  },
  // Coisas da pista: cone, buraco, óleo e rampa.
  coisa(g, tipo, x, y) {
    x = Math.round(x); y = Math.round(y); const R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(x + a, y + b, w, h); };
    if (tipo === 'cone') { R('#1d1430', -8, 3, 16, 4); for (let i = 0; i < 16; i++) { const w = 1 + (i * .4 | 0); R('#1d1430', -w - 1, -12 + i, w * 2 + 2, 1); R(i > 5 && i < 10 ? '#fff3df' : '#ff8a2b', -w, -12 + i, w * 2, 1); } }
    else if (tipo === 'buraco') { bolota(g, '#7a6d90', x, y, 21, 9); bolota(g, '#120b22', x, y + 1, 19, 7); }
    else if (tipo === 'oleo') { bolota(g, '#1d1430', x, y, 19, 7); bolota(g, '#3a2f6a', x - 3, y - 1, 11, 3); bolota(g, '#7a66c4', x - 6, y - 2, 4, 1); }
    else { for (let i = 0; i < 26; i++) { R('#1d1430', -13 + i, 8 - (i * .55 | 0) - 1, 1, 12); R('#ffd23f', -13 + i, 8 - (i * .55 | 0), 1, 9); if (i % 8 < 3) R('#ff5a4e', -13 + i, 8 - (i * .55 | 0), 1, 9); } }
  },
};
// Bola cheia em pixel, sem borda lisa.
function bolota(g, q, x, y, rx, ry = rx) { g.fillStyle = q; x = Math.round(x); y = Math.round(y); for (let b = -ry; b <= ry; b++) { const w = Math.round(rx * Math.sqrt(1 - (b / (ry + .5)) ** 2)); g.fillRect(x - w, y + b, w * 2, 1); } }
PROVAS.push({
  id: 'rolima', dupla: true, long: true, larga: true, topo: false, name: 'CARRINHO DE ROLIMÃ', tip: 'Em dupla! Um pilota e o outro pula e empurra', maps: [ARENA_RETA], golpe: 'EMPURRA',
  init(J) {
    J.times = DUPLA.sorteia(); const n = J.times.length; J.carros = J.times.map((t, i) => ({ t: i, gente: t, d: 90, y: (i + .5) / n, v: 0, vy: 0, z: 0, vz: 0, gira: 0, preso: 0, gas: 0, fecha: 0 })); J.camR = 0; J.troca = false; J.pista = [];
    for (let d = 620, u = ''; d < ROLIMA.FIM - 250; d += 150 + Math.random() * 90) { const T = ['cone', 'cone', 'buraco', 'buraco', 'oleo', 'rampa'].filter((q) => q !== u); u = T[Math.random() * T.length | 0]; const a = .14 + Math.random() * .72; J.pista.push({ d, y: a, tipo: u }); if (u !== 'rampa' && Math.random() < .55) J.pista.push({ d: d + Math.random() * 40, y: (a + .38 + Math.random() * .24) % .86 + .07, tipo: u === 'buraco' ? 'cone' : 'buraco' }); }
    J.pista.sort((a, b) => a.d - b.d); this.papeis(J); for (const p of players) { p.cool = 0; p.jBuf = 0; }
  },
  papeis(J) { for (const c of J.carros) c.gente.forEach((p, i) => { p.piloto = (i === 0) !== J.troca; p.note = p.piloto ? 'PILOTO' : 'ATRÁS'; }); },
  rotulo: (p) => p.piloto ? 'FECHADA' : 'EMPURRA',
  passo(J, dt) {
    const play = phase === 'play'; if (!play && phase !== 'end') return; const lider = Math.max(...J.carros.map((c) => c.d));
    for (const c of J.carros) {
      const pil = c.gente.find((p) => p.piloto), atr = c.gente.find((p) => !p.piloto); for (const p of c.gente) { for (const k of ['cool', 'wantDash', 'jBuf']) p[k] -= dt; if (play && (p.bot || !p.online)) this.robo(J, c, p, dt); }
      for (const k of ['gira', 'preso', 'gas', 'fecha']) c[k] -= dt;
      const meta = c.preso > 0 ? 30 : 205 + Math.min(34, (lider - c.d) * .12) + (c.gas > 0 ? 75 : 0); c.v += (meta - c.v) * Math.min(1, (c.v > meta ? 1.6 : 1.1) * dt); c.d += c.v * dt;
      const solto = c.gira > 0; let vy = solto ? Math.sin(clock * 9) * .25 : Math.abs(pil.iy) > .25 ? pil.iy * .72 : 0; if (c.fecha > 0) vy = c.lado * 2; if (c.z > 0) vy *= .5; c.vy += (vy - c.vy) * Math.min(1, 12 * dt); c.y = Math.max(.07, Math.min(.93, c.y + c.vy * dt));
      if (c.z > 0 || c.vz > 0) { c.z += c.vz * dt; c.vz -= 520 * dt; if (c.z <= 0) { c.z = c.vz = 0; sfx('crack'); } }
      if (!play) continue;
      if (atr.jBuf > 0 && c.z <= 0 && !solto) { atr.jBuf = 0; c.vz = 165; c.z = .1; sfx('jump'); }
      if (atr.wantDash > 0 && atr.cool <= 0) { atr.wantDash = 0; atr.cool = 1.7; c.gas = .75; sfx('dash'); }
      if (pil.wantDash > 0 && pil.cool <= 0 && !solto) { pil.wantDash = 0; pil.cool = 1.4; const viz = J.carros.filter((o) => o !== c && Math.abs(o.d - c.d) < 90).sort((a, b) => Math.abs(a.y - c.y) - Math.abs(b.y - c.y))[0]; c.lado = Math.abs(pil.iy) > .25 ? Math.sign(pil.iy) : viz ? Math.sign(viz.y - c.y) || 1 : c.y < .5 ? 1 : -1; c.fecha = .18; sfx('throw'); }
      for (const o of J.pista) {
        if (o.foi && o.foi.has(c) || Math.abs(o.d - c.d) > 26 || Math.abs(o.y - c.y) > (o.tipo === 'rampa' ? .17 : .12) || c.z > 5) continue; (o.foi = o.foi || new Set()).add(c);
        if (o.tipo === 'rampa') { c.vz = 215; c.z = .1; c.gas = 1; sfx('boing'); continue; }
        for (const p of c.gente) toPhone(p, { t: 'buzz', ms: 90 }); shake = 2;
        if (o.tipo === 'cone') { c.v *= .5; o.voa = clock; sfx('hit'); } else if (o.tipo === 'buraco') { c.v *= .3; c.preso = .55; sfx('stomp'); } else { c.gira = .8; c.v *= .75; sfx('fall'); }
      }
      if (!J.troca && c.d > ROLIMA.FIM / 2) { J.troca = true; this.papeis(J); sfx('go'); shake = 3; J.avisoT = clock; for (const p of players) { p.ix = p.iy = p.jBuf = p.wantDash = 0; toPhone(p, { t: 'buzz', ms: [80, 50, 80] }); } say('TROCA! Quem pilotava agora pula e empurra'); refresh(); }
    }
    for (const a of J.carros) for (const b of J.carros) if (a.t < b.t && Math.abs(a.d - b.d) < 58 && Math.abs(a.y - b.y) < .2 && Math.abs(a.z - b.z) < 12) { // encostou
      const s = Math.sign(b.y - a.y) || 1; for (const [x, o, k] of [[a, b, s], [b, a, -s]]) if (x.fecha > 0 && o.gira <= 0) { o.gira = .55; o.v *= .72; o.vy = k * 1.4; x.fecha = 0; shake = 3; sfx('hit'); say(`${x.gente[0].name} e ${x.gente[1].name} deram uma fechada!`); for (const p of o.gente) toPhone(p, { t: 'buzz', ms: 90 }); } a.vy -= s * 5 * dt; b.vy += s * 5 * dt; a.y -= s * .25 * dt; b.y += s * .25 * dt;
    }
    const frente = Math.max(...J.carros.map((c) => c.d)); J.camR = Math.max(J.camR, Math.min(ROLIMA.FIM - 330, frente - 320)); for (const c of J.carros) c.d = Math.max(c.d, J.camR + 40);
    if (!play) return; const v = J.carros.filter((c) => c.d >= ROLIMA.FIM).sort((a, b) => b.d - a.d)[0]; if (v) J.finish(v.gente[0]);
  },
  robo(J, c, p, dt) {
    const vem = J.pista.filter((o) => o.d > c.d + 10 && o.d < c.d + 190 && o.tipo !== 'rampa'), bate = (y) => vem.reduce((s, o) => s + (Math.abs(o.y - y) < .17 ? 200 / (o.d - c.d) : 0), 0);
    if (p.piloto) {
      if ((p.think -= dt) <= 0) { p.think = .22 + Math.random() * .2; const r = J.pista.find((o) => o.tipo === 'rampa' && o.d > c.d + 30 && o.d < c.d + 230); p.meta = [.12, .3, .5, .7, .88, c.y].sort((a, b) => bate(a) + Math.abs(a - c.y) + (r ? Math.abs(a - r.y) : 0) - bate(b) - Math.abs(b - c.y) - (r ? Math.abs(b - r.y) : 0))[0]; if (Math.random() < .05 && J.carros.some((o) => o !== c && Math.abs(o.d - c.d) < 50 && Math.abs(o.y - c.y) < .4)) p.wantDash = .1; }
      const d = (p.meta || .5) - c.y; p.iy = Math.abs(d) > .04 ? Math.sign(d) : 0; return;
    }
    if (c.z <= 0 && vem.some((o) => o.d - c.d < c.v * .2 && Math.abs(o.y - c.y) < .14) && Math.random() < .25) p.jBuf = .1; if (p.cool <= 0 && Math.random() < dt * 1.6) p.wantDash = .1;
  },
  pinta(J) {
    const cam = J.camR, K = ROLIMA; g.drawImage(J.sky[J.theme], 0, 0); g.save(); if (shake > 0) g.translate(0, Math.round((Math.random() - .5) * shake));
    for (let x = 0; x < 480; x += 8) { const y = Math.round(K.TOPO + x * K.INCLINA); g.fillStyle = '#4a405e'; g.fillRect(x, y - 8, 8, 280 - y + 8); g.fillStyle = (Math.floor((x + cam) / 32) % 2) ? '#ff5a4e' : '#fff3df'; g.fillRect(x, y - 12, 8, 5); g.fillRect(x, y + K.LARGA + 9, 8, 5); g.fillStyle = '#1d1430'; g.fillRect(x, y - 13, 8, 1); g.fillRect(x, y - 7, 8, 1); g.fillRect(x, y + K.LARGA + 14, 8, 2); g.fillStyle = '#3a5a44'; g.fillRect(x, y + K.LARGA + 16, 8, 200); }
    for (const f of [.33, .67]) for (let d = Math.floor(cam / 56) * 56; d < cam + 500; d += 56) for (let i = 0; i < 24; i += 6) { const [x, y] = K.tela(d + i, f, cam); g.fillStyle = '#8f83a8'; g.fillRect(Math.round(x), Math.round(y), 6, 2); }
    if (K.FIM - cam < 520) for (let i = 0; i < 14; i++) for (let k = 0; k < 3; k++) { const [x, y] = K.tela(K.FIM + k * 8, i / 14, cam); g.fillStyle = (i + k) % 2 ? '#1d1430' : '#fff3df'; g.fillRect(Math.round(x), Math.round(y), 8, 8); }
    if (K.FIM / 2 - cam < 520 && K.FIM / 2 > cam) for (let i = 0; i < 27; i++) { const [x, y] = K.tela(K.FIM / 2, i / 27, cam); g.fillStyle = i % 2 ? '#ffd23f' : '#4fe3dc'; g.fillRect(Math.round(x), Math.round(y), 5, 4); }
    const fila = J.pista.filter((o) => o.d > cam - 40 && o.d < cam + 520).map((o) => [o.tipo === 'cone' ? o.y : o.y - 1, () => { const [x, y] = K.tela(o.d, o.y, cam), t = o.voa ? clock - o.voa : 0; if (t < .6) K.coisa(g, o.tipo, x + t * 260, y - Math.sin(t * 5) * 34); }]);
    for (const c of J.carros) fila.push([c.y, () => {
      const [x, y0] = K.tela(c.d, c.y, cam), y = y0 - c.z; bolota(g, 'rgba(20,14,34,.4)', x, y0 + 9, 32, 4); if (c.gas > 0) { g.fillStyle = '#fff3df'; for (let i = 0; i < 4; i++) g.fillRect(x - 46 - (clock * 90 + i * 17) % 34 | 0, y - 14 + i * 7 | 0, 14, 1); }
      g.save(); g.translate(Math.round(x), Math.round(y)); if (c.gira > 0) g.rotate(Math.sin(clock * 22) * .22); g.drawImage(K.carro(c.t), -32, -8); for (const p of c.gente) g.drawImage(makeSprite(p.fant, p.skin, false, c.gas > 0 && !p.piloto ? 1 + Math.floor(clock * 12) % 2 : 0), (p.piloto ? 14 : -15) - 17, -31 + (p.piloto ? 2 : -2)); g.restore();
    }]); fila.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    g.fillStyle = '#1d1430'; g.fillRect(140, 34, 200, 6); g.fillStyle = '#5d5170'; g.fillRect(141, 35, 198, 4); g.fillStyle = '#4fe3dc'; g.fillRect(240, 34, 1, 6); for (const c of J.carros) { const x = 141 + Math.min(1, c.d / K.FIM) * 196 | 0; g.fillStyle = '#1d1430'; g.fillRect(x - 3, 32, 7, 10); g.fillStyle = DUPLA.cores[c.t][0]; g.fillRect(x - 2, 33, 5, 8); }
    if (J.avisoT && clock - J.avisoT < 1.6 && phase === 'play' && J.troca) { g.save(); g.scale(3, 3); D.g = g; D.texto('TROCA!', 80, 30, '#ffd23f'); g.restore(); } g.restore();
  },
  regra: { dura: 5.2, golpe: 'EMPURRA', acao: 'piloto: fechada', seta: 'piloto: cima e baixo', pula: 'quem está atrás', dicas: ['Um escolhe a faixa, o outro pula buraco e empurra', 'Rampa dá velocidade. Cone, buraco e óleo atrasam', 'No meio da ladeira vocês trocam de lugar'], cena(t) {
    const g = D.g; for (let x = 0; x < 160; x += 8) { const y = Math.round(18 + x * .13); g.fillStyle = '#5a4f70'; g.fillRect(x, y, 8, 90); g.fillStyle = Math.floor((x + t * 90) / 16) % 2 ? '#ff5a4e' : '#fff3df'; g.fillRect(x, y - 4, 8, 4); }
    const y = vai(t, .5, 1.1, 0, 22), z = pulo(t, 2.5, 3.2, 22), gas = t > 3.6, x = 58 + vai(t, 3.6, 4.4, 0, 34), b = 190 - t * 62; for (const [tipo, o, h] of [['cone', 0, 34], ['buraco', 152, 62]]) { const X = b + o; if (X > -20 && X < 180) ROLIMA.coisa(g, tipo, X, h + X * .13); }
    const Y = 33 + y + x * .13 - z; g.drawImage(ROLIMA.carro(1), x - 32 | 0, Y - 8 | 0); D.boneco('outro', x - 15, Y - 4, { corre: gas }); D.boneco('eu', x + 14, Y); if (gas) { g.fillStyle = '#fff3df'; for (let i = 0; i < 3; i++) g.fillRect(x - 50 - i * 4, Y - 14 + i * 7, 12, 1); } D.aperta('setas', durante(t, .5, 1.1)); D.aperta('pulo', durante(t, 2.4, 2.8)); D.aperta('acao', durante(t, 3.6, 4));
  } },
});
