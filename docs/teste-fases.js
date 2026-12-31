'use strict';
// Provas em teste. Só entram na lista com ?teste=fases (ver teste.js).
const DUPLA = {
  cores: [['#ff5a4e', '#ffb3ab', 'vermelha'], ['#3fa7ff', '#b8dfff', 'azul'], ['#ffd23f', '#fff0b0', 'amarela']],
  // Precisa de 4 ou 6: o que faltar entra como robô.
  completa() { while (players.length < 4 || players.length % 2) newPlayer('bot' + Math.random(), BOT_NAMES.find((n) => !players.some((p) => p.name === n)), true); },
  sorteia() { const v = players.slice().sort(() => Math.random() - .5), n = v.length / 2; v.forEach((p, i) => { p.time = i % n; p.par = v[(i + n) % v.length]; }); return Array.from({ length: n }, (_, t) => v.filter((p) => p.time === t)); },
  // Aro embaixo do pé na cor da dupla.
  aro(p, x = p.x, y = p.y + 6) { g.strokeStyle = '#1d1430'; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, 12, 3.4, 0, 0, 6.29); g.stroke(); g.strokeStyle = this.cores[p.time][0]; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; },
};

if (TESTE.has('fases')) {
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
    fim(J, t) { const [a, b] = J.times[t]; J.finish(a); if (J.piece) { b.score = Math.min(b.score + 1, J.pieces - (phase === 'champ' ? 0 : 1)); refresh(); } },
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
  });

  // ---------- QUEM SOU EU ----------
  // Todo mundo com a mesma cara, no meio de uma multidão igual. Ache a si mesmo, ache os outros e dê um tapa.
  PROVAS.push({
    id: 'cade', long: true, larga: true, topo: false, name: 'QUEM SOU EU', tip: 'Todo mundo é igual! Descubra quem é gente de verdade', last: true, clock: true, golpe: 'TAPA', maps: [ARENA_RETA],
    VEL: 42, GENTE: 30, TEMPO: 80, CALMA: 4, ALCANCE: 25, OLA: 13, // passo / figurantes / duração / começo sem tapa / braço / de quanto em quanto tempo tem "pula"
    L: 34, R: 446, T: 66, B: 246,
    init(J) {
      const f = Math.random() * 20 | 0; J.cara = [f, Math.random() * 8 | 0]; J.ola = null; J.prox = this.OLA; J.sai = 14; const lugar = () => ({ x: this.L + Math.random() * (this.R - this.L), y: this.T + Math.random() * (this.B - this.T) });
      J.povo = Array.from({ length: this.GENTE }, () => ({ ...lugar(), fx: 1, vx: 0, vy: 0, ix: 0, iy: 0, muda: Math.random() * 2, z: 0, vz: 0, cai: 0 }));
      for (const p of players) Object.assign(p, lugar(), { visto: 0, z: 0, vz: 0, muda: 0, alvo: null, pulou: 0, abat: 0, note: '' });
    },
    passeia(q, dt) { if ((q.muda -= dt) > 0) return; q.muda = .5 + Math.random() * 1.9; if (Math.random() < .3) { q.ix = q.iy = 0; return; } const a = Math.floor(Math.random() * 8) * Math.PI / 4; q.ix = Math.cos(a); q.iy = Math.sin(a); if (q.x < 70) q.ix = Math.abs(q.ix); if (q.x > 410) q.ix = -Math.abs(q.ix); if (q.y < 90) q.iy = Math.abs(q.iy); if (q.y > 225) q.iy = -Math.abs(q.iy); },
    anda(q, dt) { // gente e figurante andam exatamente igual: parado ou no mesmo passo
      const l = Math.hypot(q.ix, q.iy), on = l > .3 && !(q.stun > 0); q.vx = on ? q.ix / l * this.VEL : 0; q.vy = on ? q.iy / l * this.VEL : 0; if (Math.abs(q.vx) > 4) q.fx = Math.sign(q.vx); if (on) { q.dx = q.ix / l; q.dy = q.iy / l; }
      q.x = Math.max(this.L, Math.min(this.R, q.x + q.vx * dt)); q.y = Math.max(this.T, Math.min(this.B, q.y + q.vy * dt)); if (q.vz || q.z > 0) { q.z += q.vz * dt; q.vz -= 420 * dt; if (q.z <= 0) q.z = q.vz = 0; }
    },
    pula(q) { if (q.z <= 0) { q.vz = 105; q.pulou = clock; } },
    tapa(J, p) {
      p.cool = 1.1; sfx('dash'); p.bate = .18; const x = p.x + (p.dx || p.fx) * 9, y = p.y + (p.dy || 0) * 9, d = (q) => Math.hypot(q.x - x, q.y - y), todos = [...vivos().filter((q) => q !== p), ...J.povo.filter((q) => q.cai <= 0)].filter((q) => d(q) < this.ALCANCE).sort((a, b) => d(a) - d(b)), q = todos[0];
      if (!q) { p.visto = Math.max(p.visto, .7); return; }
      if (players.includes(q)) { p.abat++; p.visto = .9; q.visto = 9; J.kill(q, 'foi descoberto', p); say(`${p.name} descobriu ${q.name}!`); shake = 5; sfx('hit'); }
      else { q.cai = 1.6; p.visto = 2.6; p.stun = .5; sfx('stomp'); puff(q.x, q.y - 6, 8, '#fff3df'); say(`${p.name} bateu em quem não tinha nada a ver!`); toPhone(p, { t: 'buzz', ms: [80, 40, 80] }); }
    },
    passo(J, dt) {
      const play = phase === 'play'; if (play) relogio(this.TEMPO - J.t);
      for (const q of J.povo) { q.cai -= dt; if (q.cai > 0) continue; if (q.vai) { q.ix = q.x < 240 ? -1 : 1; q.iy = 0; } else this.passeia(q, dt); this.anda(q, dt); }
      J.povo = J.povo.filter((q) => !(q.vai && (q.x <= this.L + 1 || q.x >= this.R - 1)));
      for (const p of vivos()) {
        if (!p.alive) continue; for (const k of ['cool', 'stun', 'wantDash', 'jBuf', 'visto', 'bate']) p[k] -= dt;
        if (!play) { this.passeia(p, dt); this.anda(p, dt); p.ix = p.iy = 0; continue; } // na contagem todos já andam: ninguém se entrega
        if (!p.online) { J.kill(p, 'saiu de fininho'); continue; }
        if (p.bot) this.robo(J, p, dt); if (p.jBuf > 0) { p.jBuf = 0; this.pula(p); }
        if (p.wantDash > 0 && p.cool <= 0 && p.stun <= 0 && J.t > this.CALMA) { p.wantDash = 0; this.tapa(J, p); } this.anda(p, dt);
      }
      if (!play) return;
      // PULA!: a multidão pula junto. Quem não pular se entrega.
      if (J.ola) { J.ola.t += dt; for (const q of J.povo) if (q.quando && J.ola.t > q.quando) { q.quando = 0; this.pula(q); } if (J.ola.t > 1.5) { for (const p of vivos()) if (clock - p.pulou > 1.6) { p.visto = 1.8; say(`${p.name} não pulou...`); } J.ola = null; } }
      else if ((J.prox -= dt) <= 0) { J.prox = this.OLA; J.ola = { t: 0 }; sfx('go'); for (const q of J.povo) q.quando = .35 + Math.random() * .9; for (const p of players) { p.reage = .4 + Math.random() * 1; toPhone(p, { t: 'buzz', ms: 70 }); } }
      if ((J.sai -= dt) <= 0 && J.povo.length > 5) { J.sai = 5; for (const q of J.povo.filter((o) => !o.vai).slice(0, 3)) q.vai = true; }
      const v = vivos(); if (v.length <= 1) return J.finish(v[0] || null); if (J.t > this.TEMPO) J.finish(v.sort((a, b) => b.abat - a.abat)[0]);
    },
    robo(J, p, dt) {
      if (J.ola && J.ola.t > p.reage && p.pulou < clock - 2) this.pula(p);
      const visto = perto(p, vivos().filter((q) => q !== p && q.visto > 0 && Math.hypot(q.x - p.x, q.y - p.y) < 120)); if (visto && Math.random() < .5) p.alvo = [visto, clock + 2.4];
      if (!p.alvo && J.t > this.CALMA && Math.random() < dt * .1) { const q = Math.random() < .42 ? perto(p, vivos().filter((o) => o !== p)) : J.povo[Math.random() * J.povo.length | 0]; if (q) p.alvo = [q, clock + 4]; }
      if (p.alvo && (p.alvo[1] < clock || p.alvo[0].alive === false)) p.alvo = null; if (!p.alvo) return this.passeia(p, dt);
      const q = p.alvo[0], dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1; if (l < 17) { p.dx = dx / l; p.dy = dy / l; p.wantDash = .1; p.alvo = null; p.muda = .3; } else { p.ix = dx / l; p.iy = dy / l; }
    },
    pinta(J) {
      const [f, c] = J.cara; if (LISO.on) { g.drawImage(J.sky[J.theme], 0, 0); }
      g.fillStyle = '#5b4a70'; g.fillRect(0, 0, 480, 270); for (let y = 30; y < 270; y += 24) for (let x = 0; x < 480; x += 24) { g.fillStyle = (x + y) / 24 & 1 ? '#655380' : '#5d4c76'; g.fillRect(x, y, 23, 23); }
      g.fillStyle = '#b9533f'; g.fillRect(0, 27, 480, 13); g.fillStyle = '#e8dccb'; g.fillRect(0, 27, 480, 4); g.fillStyle = 'rgba(29,20,48,.4)'; g.fillRect(0, 40, 480, 3);
      for (let i = 0; i < 24; i++) { const x = i * 20 + 6, y = 49 + Math.sin(i * .9) * 3 | 0; g.fillStyle = '#1d1430'; g.fillRect(x - 6, y - 1, 20, 1); g.fillStyle = Math.floor(clock * 2 + i) % 4 ? COLORS[i % 8].c : '#fff3df'; g.fillRect(x, y, 4, 4); }
      g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0);
      const fila = [...J.povo, ...players.filter((p) => p.alive || (p.visto > 0 && !p.alive))].sort((a, b) => a.y - b.y);
      for (const q of fila) {
        const gente = players.includes(q), aberto = gente && (q.visto > 0 || phase === 'end' || phase === 'champ'), anda = Math.hypot(q.vx, q.vy) > 5, x = Math.round(q.x), y = Math.round(q.y), im = makeSprite(aberto ? q.fant : f, aberto ? q.skin : c, q.fx < 0, anda && !(q.cai > 0) ? 1 + Math.floor(clock * 8 + x * .02) % 2 : 0);
        g.fillStyle = 'rgba(20,14,34,.35)'; g.fillRect(x - 9, y + 5, 18, 4);
        if (q.cai > 0 || (gente && !q.alive)) { g.save(); g.translate(x, y + 2); g.rotate(1.57); g.drawImage(im, -17, -14); g.restore(); if (q.cai > 0) { g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(x + Math.cos(clock * 9 + i * 2.1) * 9 | 0, y - 12 + Math.sin(clock * 9 + i * 2.1) * 2 | 0, 2, 2); } continue; }
        if (aberto) { g.strokeStyle = COLORS[q.skin].c; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 6, 14 + Math.sin(clock * 12), 5, 0, 0, 6.29); g.stroke(); g.lineWidth = 1; }
        g.drawImage(im, x - 17, y - 18 - Math.round(q.z)); if (q.bate > 0) { g.fillStyle = '#ffffff'; const a = x + (q.dx || q.fx) * 17, b = y - 4 + (q.dy || 0) * 15; g.fillRect(a - 4 | 0, b - 1 | 0, 9, 3); g.fillRect(a - 1 | 0, b - 4 | 0, 3, 9); }
      }
      g.restore(); g.textAlign = 'center'; const letra = (t, q, s) => { g.font = s + 'px Pixel, monospace'; g.fillStyle = '#1d1430'; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) g.fillText(t, 240 + a, 72 + b); g.fillStyle = q; g.fillText(t, 240, 72); };
      if (phase === 'play') { if (J.ola) letra('PULA!', '#ffd23f', 24); else if (J.t < this.CALMA) letra('Ache você mesmo...', '#fff3df', 8); }
    },
  });

  // Regras e nomes das duas.
  REGRAS.varalhumano = { dura: 4.8, golpe: 'PUXA', acao: 'traz o parceiro', dicas: ['O aro no chão mostra a sua dupla', 'O varal só derruba esticado e em movimento', 'Pule o varal dos outros. 12 quedas ganham'], cena(t) {
    D.chao(); const g = D.g, x = vai(t, .4, 2.4, 18, 62), y = vai(t, .4, 2.4, 60, 124), p = vai(t, 1.4, 2.4, 0, 0), on = t > .5; for (const [q, l] of [['#1d1430', 5], [on ? '#b8dfff' : '#3fa7ff', on ? 3 : 1]]) { g.strokeStyle = q; g.lineWidth = l; g.beginPath(); g.moveTo(x, CHAO - 9); g.quadraticCurveTo((x + y) / 2, CHAO - 6, y, CHAO - 9); g.stroke(); } g.lineWidth = 1;
    for (let i = 1; i < 3; i++) { g.fillStyle = i % 2 ? '#3fa7ff' : '#fff3df'; g.fillRect(x + (y - x) * i / 3 - 4, CHAO - 7, 8, 7); } D.boneco('rival', 104, CHAO - (t < 1.6 ? 0 : p), { esq: true, some: entre(t, 1.75, 1.95) }); D.bum(104, CHAO - 10, (t - 1.75) / .35); D.boneco('eu', x, CHAO, { corre: durante(t, .4, 2.4) }); D.boneco('outro', y, CHAO, { corre: durante(t, .4, 2.4) }); if (t > 2.2) D.texto('+1', 92, 28, '#ffd23f'); D.aperta('setas', durante(t, .4, 2.4));
  } };
  REGRAS.cade = { dura: 5, golpe: 'TAPA', acao: 'em quem você acha', pula: 'disfarça', dicas: ['Ande e veja qual boneco obedece você', 'Bateu em figurante? Todo mundo vê quem você é', 'Quando aparecer PULA!, pule junto com a multidão'], cena(t) {
    D.chao(-8, 170); const g = D.g, im = (e, k) => makeSprite(1, 3, e, k ? 1 + Math.floor(clock * 8) % 2 : 0), poe = (x, e, k, h = 0) => g.drawImage(im(e, k), Math.round(x) - 17, CHAO - 25 - Math.round(h)); poe(24 + Math.sin(t) * 6, Math.cos(t) < 0, true); poe(140 - Math.sin(t * .8) * 8, Math.cos(t * .8) > 0, true);
    const x = vai(t, .3, 1.8, 52, 92); poe(x, false, t < 1.8); if (t < 2.1) poe(112, true, false); else D.boneco('rival', 112 + vai(t, 2.1, 2.4, 0, 6), CHAO, { some: entre(t, 3.2, 3.6) }); D.bum(108, CHAO - 12, (t - 2) / .3); D.texto(t < 1.6 ? 'cadê eu?' : t < 2 ? 'hmm...' : 'ACHEI!', x, 32, t < 2 ? '#fff3df' : '#ffd23f'); D.aperta('setas', durante(t, .3, 1.8)); D.aperta('acao', durante(t, 1.9, 2.3));
  } };
  const comeca = REI.start, titulo = REI.big;
  REI.start = function () { const vem = this.series ? this.series.mode : this.only ? PROVAS.find((q) => q.id === this.only) : this.bag.length ? this.bag[this.bag.length - 1] : null; if (vem && vem.dupla) { DUPLA.completa(); for (const p of players) if (!('alive' in p) || p.vx === undefined) resetBody(p); } return comeca.call(this); };
  REI.big = function () { const t = titulo.call(this); if (this.mode && this.mode.dupla && phase === 'end' && result) return [`${result.name} e ${result.par.name}`, `a dupla ${DUPLA.cores[result.time][2]} levou um pedaço da coroa`]; return t; };
}
