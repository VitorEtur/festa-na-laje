'use strict';
// Provas de malandragem: disfarce, um contra todos, escuro e pilha de andares.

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
    const [f, c] = J.cara;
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
  regra: { dura: 5, golpe: 'TAPA', acao: 'em quem você acha', pula: 'disfarça', dicas: ['Ande e veja qual boneco obedece você', 'Bateu em figurante? Todo mundo vê quem você é', 'Quando aparecer PULA!, pule junto com a multidão'], cena(t) {
  D.chao(-8, 170); const g = D.g, im = (e, k) => makeSprite(1, 3, e, k ? 1 + Math.floor(clock * 8) % 2 : 0), poe = (x, e, k, h = 0) => g.drawImage(im(e, k), Math.round(x) - 17, CHAO - 25 - Math.round(h)); poe(24 + Math.sin(t) * 6, Math.cos(t) < 0, true); poe(140 - Math.sin(t * .8) * 8, Math.cos(t * .8) > 0, true);
  const x = vai(t, .3, 1.8, 52, 92); poe(x, false, t < 1.8); if (t < 2.1) poe(112, true, false); else D.boneco('rival', 112 + vai(t, 2.1, 2.4, 0, 6), CHAO, { some: entre(t, 3.2, 3.6) }); D.bum(108, CHAO - 12, (t - 2) / .3); D.texto(t < 1.6 ? 'cadê eu?' : t < 2 ? 'hmm...' : 'ACHEI!', x, 32, t < 2 ? '#fff3df' : '#ffd23f'); D.aperta('setas', durante(t, .3, 1.8)); D.aperta('acao', durante(t, 1.9, 2.3));
} },
});

// ---------- CHINELÃO DA NEIDE ----------
// Um contra todos. A cada vez alguém vira a Dona Neide, mira e desce o chinelo. Os outros catam os cacos do vaso.
const NEIDE = {
  im: null,
  // Chinelo gigante, de lado, em pixel.
  chinelo() {
    if (this.im) return this.im; const cv = this.im = document.createElement('canvas'); cv.width = 64; cv.height = 30; const s = cv.getContext('2d'), R = (q, x, y, w, h) => { s.fillStyle = q; s.fillRect(x, y, w, h); };
    R('#1d1430', 2, 17, 60, 12); R('#1d1430', 0, 19, 64, 8); R('#2f9fe0', 2, 19, 60, 8); R('#2f9fe0', 4, 18, 56, 10); R('#fff3df', 3, 18, 58, 3); R('#1f6fae', 3, 26, 58, 2);
    for (let i = 0; i < 28; i++) { const y = 17 - Math.round(Math.sin(i / 27 * Math.PI) * 13); R('#1d1430', 18 + i, y - 2, 1, 6); } for (let i = 1; i < 27; i++) { const y = 17 - Math.round(Math.sin(i / 27 * Math.PI) * 13); R('#ff5a4e', 18 + i, y - 1, 1, 4); } return cv;
  },
  caco: null,
  // Dona Neide, enorme, atrás da laje. ox, oy: para onde ela olha (-1 a 1). cor: a de quem está jogando com ela.
  cara(g, x, y, ox, oy, cor, brava) {
    x = Math.round(x); y = Math.round(y); const B = (q, a, b, r, k) => bolota(g, q, x + a, y + b, r, k), R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(x + a, y + b, w, h); };
    B('#1d1430', 0, 92, 82, 50); B('#a83f78', 0, 93, 80, 48); for (let i = 0; i < 11; i++) B(i % 2 ? '#ffd23f' : '#fff3df', -62 + i * 12, 68 + (i * 17) % 30, 3); B('#1d1430', 0, 6, 47, 45); B('#c98a5a', 0, 6, 45, 43); B('#b5764a', 0, 36, 24, 10); B('#c98a5a', 0, 31, 27, 10);
    B('#d8d2e4', 0, -28, 43, 18); for (let i = -2; i < 3; i++) { B('#1d1430', i * 17, -36 + Math.abs(i) * 5, 11, 10); B(cor, i * 17, -36 + Math.abs(i) * 5, 9, 8); R('rgba(255,255,255,.5)', i * 17 - 5, -41 + Math.abs(i) * 5, 9, 2); }
    for (const a of [-17, 17]) { B('#1d1430', a, 2, 13, 12); B('#fffaf0', a, 2, 11, 10); B('#1d1430', a + Math.round(ox * 6), 2 + Math.round(oy * 5), 4, 4); }
    for (let i = 0; i < 22; i++) { const k = brava ? i * .45 | 0 : i * .25 | 0; R('#1d1430', -32 + i, -17 + k, 1, 4); R('#1d1430', 31 - i, -17 + k, 1, 4); } R('#a86a40', -4, 10, 8, 8); if (brava) { R('#1d1430', -14, 25, 28, 10); R('#fffaf0', -12, 26, 24, 3); } else for (let i = -12; i < 13; i++) R('#1d1430', i, 29 + (Math.abs(i) / 5 | 0), 1, 3);
  },
};
PROVAS.push({
  id: 'neide', long: true, larga: true, walls: true, lives: 2, name: 'CHINELÃO DA NEIDE', tip: 'Um contra todos! Fuja da Dona Neide e junte os cacos do vaso', clock: true,
  maps: [
    telao({ 5: '...======............======...', 8: '...........========...........', 11: '....======..........======....', 14: '##############################', 15: '##############################', 16: '##############################' }),
    telao({ 6: '............======............', 8: '.....=====..........=====.....', 11: '..=====......====......=====..', 14: '##############################', 15: '##############################', 16: '##############################' }),
  ],
  TEMPO: 45, DESCE: .42, L: 30, A: 17, VEL: 205, // tempo até a chinelada bater / meia largura e meia altura do golpe / velocidade da mira
  rotulo: (p) => p.longe ? 'CHINELADA' : 'TRANCO',
  init(J) {
    const min = Math.min(...players.map((p) => p.neides || 0)), v = players.filter((p) => (p.neides || 0) === min), n = J.neide = v[Math.random() * v.length | 0]; n.neides = (n.neides || 0) + 1;
    Object.assign(n, { longe: true, x: 240, y: 120, note: 'NEIDE', cool: 1.2 }); J.golpe = null; J.cacos = []; J.brava = 0; const vidas = players.length < 3 ? 4 : players.length < 4 ? 3 : players.length < 5 ? 2 : 1; J.desce = players.length < 4 ? .48 : this.DESCE; for (const p of players) if (p !== n) { p.lives = vidas; p.note = 'x' + vidas; p.y = 218; } toPhone(n, { t: 'buzz', ms: [120, 60, 120] });
  },
  melhor(J) { return players.filter((p) => p !== J.neide && p.online && (p.alive || p.lives > 0)).sort((a, b) => b.pts - a.pts || b.lives - a.lives)[0] || null; },
  after(J, dt) {
    relogio(this.TEMPO - J.t); const n = J.neide; if (!n.alive) return J.finish(this.melhor(J)); // ela saiu do jogo
    n.cool -= dt; n.wantDash -= dt; J.brava -= dt; const G = J.golpe;
    if (n.bot) this.mira(J, n, dt); if (!G || G.t > J.desce) { n.x = Math.max(20, Math.min(460, n.x + n.ix * this.VEL * dt)); n.y = Math.max(50, Math.min(222, n.y + n.iy * this.VEL * dt)); }
    if (n.wantDash > 0 && n.cool <= 0 && !G) { n.wantDash = 0; J.golpe = { x: n.x, y: n.y, t: 0 }; sfx('throw'); }
    if (G) {
      const antes = G.t; G.t += dt; if (antes < J.desce && G.t >= J.desce) {
        shake = 7; sfx('boom'); J.brava = .5; puff(G.x - 20, G.y + 8, 7, '#fff3df'); puff(G.x + 20, G.y + 8, 7, '#fff3df');
        for (const p of vivos()) if (p !== n && p.safe <= 0 && Math.abs(p.x - G.x) < this.L && Math.abs(p.y - G.y) < this.A) J.kill(p, 'levou uma chinelada', n); else if (p !== n && p.grounded && Math.abs(p.x - G.x) < 70 && Math.abs(p.y - G.y) < 30) { p.vy = -170; p.grounded = false; }
      } if (G.t > J.desce + .3) { J.golpe = null; n.cool = Math.max(.35, .95 - J.t * .014) + (players.length < 4 ? .1 : 0); }
    }
    while (J.cacos.length < Math.max(2, players.length - 1)) { const s = J.freeSpot([...J.cacos, ...vivos().filter((p) => p !== n)]); J.cacos.push({ x: s.x, y: s.y, k: Math.random() * 3 | 0 }); }
    J.cacos = J.cacos.filter((c) => { const p = vivos().find((q) => q !== n && Math.abs(q.x - c.x) < 12 && Math.abs(q.y - c.y) < 14); if (!p) return true; p.pts++; sfx('coin'); puff(c.x, c.y, 5, '#4fe3dc'); return false; });
    for (const p of players) if (p !== n) p.note = p.alive || p.back > 0 ? `${p.pts}` + (p.lives > 1 ? ` x${p.lives}` : '') : 'FORA';
    if (!players.some((p) => p !== n && (p.alive || (p.back > 0 && p.online)))) return J.finish(n); if (J.t > this.TEMPO) J.finish(this.melhor(J));
  },
  mira(J, n, dt) {
    if (!n.alvo || !n.alvo.alive || (n.muda -= dt) <= 0) { n.alvo = vivos().filter((p) => p !== n && p.safe <= 0).sort(() => Math.random() - .5)[0]; n.muda = 1.5 + Math.random() * 2; n.erro = (Math.random() - .5) * 46; } const a = n.alvo; if (!a) { n.ix = n.iy = 0; return; }
    const dx = a.x + a.vx * .3 + n.erro - n.x, dy = a.y - n.y; n.ix = Math.max(-1, Math.min(1, dx / 26)); n.iy = Math.max(-1, Math.min(1, dy / 26)); if (Math.abs(dx) < 16 && Math.abs(dy) < 12 && Math.random() < dt * 5) n.wantDash = .1;
  },
  bot(J, p) {
    const n = J.neide, G = J.golpe, q = G || n; if (Math.abs(q.x - p.x) < 44 && Math.abs(q.y - p.y) < 34 && Math.random() < (G ? .7 : .45)) { const d = p.x < 40 ? 1 : p.x > 440 ? -1 : Math.sign(p.x - q.x) || 1; J.goTo(p, Math.max(14, Math.min(466, p.x + d * 70)), p.y); p.ix = d; return; }
    const c = perto(p, J.cacos.filter((o) => Math.abs(o.x - n.x) > 34 || Math.abs(o.y - n.y) > 30)); if (c) J.goTo(p, c.x, c.y); else J.flee(p, [n]);
  },
  atras(J) { const n = J.neide; NEIDE.cara(g, 240 + (n.x - 240) * .22, 118 + (n.y - 120) * .1, (n.x - 240) / 200, (n.y - 100) / 110, COLORS[n.skin].c, J.brava > 0 || !!J.golpe); g.fillStyle = 'rgba(29,20,48,.34)'; g.fillRect(0, 0, 480, 270); },
  under(J) { for (const c of J.cacos) { const x = Math.round(c.x), y = Math.round(c.y + Math.sin(clock * 5 + c.x) * 1.5), R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(x + a, y + b, w, h); }; R('#1d1430', -6, -4, 12, 9); R('#1d1430', -4, -6, 8, 12); R('#4fe3dc', -5, -3, 10, 7); R('#4fe3dc', -3, -5, 6, 10); R('#fff3df', -4, -1, 8, 2); R('#fff3df', -2, -4, 2, 2); } },
  over(J) {
    const n = J.neide, G = J.golpe, x = Math.round(G ? G.x : n.x), y = Math.round(G ? G.y : n.y), c = COLORS[n.skin].c, k = G ? Math.min(1, G.t / J.desce) : 0, pronta = !G && n.cool <= 0; if (phase !== 'play') return;
    g.globalAlpha = .35 + k * .3; bolota(g, '#1d1430', x, y + 10, this.L - 4 + k * 4 | 0, 6); g.globalAlpha = 1; g.fillStyle = pronta || G ? c : '#8f83a8'; for (const [a, b, w, h] of [[-this.L, -this.A, 9, 2], [this.L - 9, -this.A, 9, 2], [-this.L, this.A - 2, 9, 2], [this.L - 9, this.A - 2, 9, 2], [-this.L, -this.A, 2, 9], [this.L - 2, -this.A, 2, 9], [-this.L, this.A - 9, 2, 9], [this.L - 2, this.A - 9, 2, 9]]) g.fillRect(x + a, y + b, w, h);
    if (G) { const alto = Math.round((1 - k ** 3) * -130), volta = G.t > J.desce ? (G.t - J.desce) * -60 : 0; g.drawImage(NEIDE.chinelo(), x - 32, y - 14 + alto + volta); }
  },
  regra: { dura: 5, golpe: 'TRANCO', acao: 'Neide: chinelada', seta: 'anda ou mira', dicas: ['A cada vez, uma pessoa diferente vira a Neide', 'No fim do tempo, ganha quem tiver mais cacos', 'Pegou todo mundo? Aí quem ganha é a Neide'], cena(t) {
    const g = D.g, bate = t > 2.2, mx = vai(t, .2, 1.6, 150, 92), k = entre(t, 1.75, 2.2); NEIDE.cara(g, 80 + (mx - 80) * .2, 44, (mx - 80) / 70, .5, COLORS[0].c, durante(t, 1.7, 2.8)); g.fillStyle = 'rgba(29,20,48,.4)'; g.fillRect(0, 0, 160, 88); D.chao();
    const x = vai(t, .3, 1, 60, 92) - vai(t, 1.7, 2.1, 0, 46) - vai(t, 3, 3.5, 0, 22); if (t < 3.5) { g.fillStyle = '#1d1430'; g.fillRect(18, CHAO - 12, 12, 10); g.fillStyle = '#4fe3dc'; g.fillRect(19, CHAO - 11, 10, 8); g.fillStyle = '#fff3df'; g.fillRect(20, CHAO - 8, 8, 2); } else D.texto('+1', 24, 40, '#4fe3dc');
    D.boneco('outro', 92, CHAO, { esq: true, some: entre(t, 2.2, 2.35) }); D.boneco('eu', x, CHAO, { esq: t > 1.7, corre: durante(t, .3, 1) || durante(t, 1.7, 2.1) || durante(t, 3, 3.5) }); if (t < 2.9) { g.fillStyle = '#ff5a4e'; for (const a of [-28, 20]) { g.fillRect(mx + a, CHAO - 26, 8, 2); g.fillRect(mx + a, CHAO - 2, 8, 2); } } if (durante(t, 1.75, 2.7)) g.drawImage(NEIDE.chinelo(), mx - 32, CHAO - 28 - (1 - k ** 3) * 70); D.bum(92, CHAO - 6, (t - 2.2) / .3); D.aperta('setas', durante(t, .3, 1) || durante(t, 1.7, 2.1) || durante(t, 3, 3.5)); D.aperta('acao', durante(t, 1.7, 2.1));
  } },
});

// ---------- BLECAUTE ----------
// Acabou a luz. A lanterna acerta quem estiver no facho, mas entrega onde você está.
PROVAS.push({
  id: 'blecaute', long: true, larga: true, walls: true, lives: 3, last: true, name: 'BLECAUTE', tip: 'Acabou a luz! Pegue os outros com a lanterna', clock: true, golpe: 'LANTERNA',
  maps: [
    telao({ 5: '......====..........====......', 8: '............######............', 11: '....======..........======....', 14: '##############################', 15: '##############################', 16: '##############################' }),
    telao({ 6: '...######............######...', 9: '...........========...........', 11: '...=====..............=====...', 14: '##############################', 15: '##############################', 16: '##############################' }),
  ],
  TEMPO: 70, APAGA: 3, LONGE: 128, ABRE: .36, // duração / segundos de luz no começo / alcance e abertura do facho
  init(J) { J.raio = 0; J.proxRaio = 8; for (const p of players) Object.assign(p, { luz: 0, visto: 0, abat: 0, mira: 0 }); },
  act(J, p) {
    if (p.cool > 0) return true; p.cool = 1.25; p.luz = .45; p.visto = 1.1; p.safe = 0; p.mira = p.iy < -.5 && Math.abs(p.ix) < .5 ? -Math.PI / 2 : p.iy > .5 && Math.abs(p.ix) < .5 ? Math.PI / 2 : p.iy < -.35 ? Math.atan2(-.7, p.fx) : p.fx > 0 ? 0 : Math.PI; sfx('tick');
    for (const q of vivos()) if (q !== p && q.safe <= 0 && this.pega(J, p, q)) { q.visto = 1; p.abat++; J.kill(q, 'foi pego na lanterna', p); sfx('hit'); } return true;
  },
  pega(J, p, q) { const x = p.x, y = p.y - 5, dx = q.x - x, dy = q.y - 3 - y, l = Math.hypot(dx, dy); if (l > this.LONGE) return false; const a = Math.abs(((Math.atan2(dy, dx) - p.mira + 9.4248) % 6.2832) - 3.1416); if (l > 14 && a > this.ABRE) return false; for (let i = 6; i < l; i += 6) if (J.at(x + dx * i / l, y + dy * i / l) === '#') return false; return true; },
  after(J, dt) {
    relogio(this.TEMPO - J.t); for (const p of players) { p.luz -= dt; p.visto -= dt; } J.raio -= dt; if ((J.proxRaio -= dt) <= 0) { J.proxRaio = Math.max(3.5, 9 - J.t * .08); J.raio = .7; sfx('boom'); shake = 2; }
    if (J.t > this.TEMPO) J.finish(players.filter((p) => p.lives > 0 && p.online).sort((a, b) => b.lives - a.lives || b.abat - a.abat)[0] || null);
  },
  bot(J, p) {
    const claro = (q) => q.visto > 0 || J.raio > 0 || Math.hypot(q.x - p.x, q.y - p.y) < 60, foe = perto(p, vivos().filter((q) => q !== p && q.safe <= 0 && claro(q))); // robô só sabe de quem apareceu ou está bem perto
    if (foe) { p.lembra = foe; p.lembraT = clock + 2; } if (p.lembraT > clock && p.lembra.alive) { const q = p.lembra, dx = q.x - p.x; if (Math.abs(q.y - p.y) < 26 && Math.abs(dx) < 110 && p.cool <= 0 && Math.random() < .22) { p.ix = Math.sign(dx) || 1; p.fx = p.ix; p.iy = 0; p.wantDash = .1; return; } if (p.cool <= .4) return J.goTo(p, q.x, q.y); return J.flee(p, [q]); }
    if (p.cool <= 0 && Math.random() < .006) p.wantDash = .1; if (!p.goal || p.goalT < clock) { p.goal = J.spots[Math.random() * J.spots.length | 0]; p.goalT = clock + 2 + Math.random() * 2; } J.goTo(p, p.goal.x, p.goal.y);
  },
  over(J) {
    if (phase !== 'play') return; const k = Math.min(1, Math.max(0, (J.t - this.APAGA) / .5)); if (!k) return; const n = this.breu = this.breu || document.createElement('canvas'); if (n.width !== 480) { n.width = 480; n.height = 270; } const s = n.getContext('2d'), forca = J.raio > 0 ? (Math.floor(clock * 22) % 3 ? .3 : .75) : .97;
    s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 480, 270); s.fillStyle = `rgba(6,4,20,${forca * k})`; s.fillRect(0, 0, 480, 270); s.globalCompositeOperation = 'destination-out'; s.fillStyle = '#000'; const buraco = (x, y, r) => { s.globalAlpha = .45; bolota(s, '#000', x, y, r); s.globalAlpha = .95; bolota(s, '#000', x, y, r * .7 | 0); s.globalAlpha = 1; };
    for (const p of vivos()) { if (p.visto > 0 || p.safe > 0) buraco(p.x, p.y - 6, 24); if (p.luz > 0) for (const [r, a] of [[1, .5], [.72, .9]]) { s.globalAlpha = a; s.beginPath(); s.moveTo(p.x, p.y - 5); s.arc(p.x, p.y - 5, this.LONGE * r, p.mira - this.ABRE, p.mira + this.ABRE); s.fill(); s.globalAlpha = 1; } }
    g.drawImage(n, 0, 0); for (const p of vivos()) if (p.luz > 0) { g.fillStyle = 'rgba(255,236,150,.22)'; g.beginPath(); g.moveTo(p.x, p.y - 5); g.arc(p.x, p.y - 5, this.LONGE, p.mira - this.ABRE, p.mira + this.ABRE); g.fill(); }
    if (J.raio <= 0) for (const p of vivos()) if (!(p.visto > 0 || p.safe > 0) && (clock + p.num * .7) % 2.6 > .16) { const x = Math.round(p.x) + p.fx * 2, y = Math.round(p.y) - 9; g.fillStyle = '#ffffff'; g.fillRect(x - 4, y, 2, 3); g.fillRect(x + 2, y, 2, 3); } // no breu sobram só os olhos
  },
  regra: { dura: 5, golpe: 'LANTERNA', acao: 'ilumina e acerta', dicas: ['No escuro só aparecem os olhos: ache os seus', 'Quem está no facho perde uma vida. São 3', 'Acendeu, todo mundo viu onde você está. Fuja!', 'Segure para cima ou para baixo para mirar'], cena(t) {
    const g = D.g; D.chao(); const x = vai(t, .3, 1.5, 24, 56), on = durante(t, 1.8, 2.5), raio = durante(t, 3.7, 4.2), v = vai(t, 2.6, 3.6, 0, 26); D.boneco('eu', x - v, CHAO, { esq: t > 2.6, corre: durante(t, .3, 1.5) || durante(t, 2.6, 3.6) }); D.boneco('rival', 126, CHAO, { esq: true, some: entre(t, 2.1, 2.4) }); D.boneco('outro', 98, 40, { esq: true }); D.tabua(82, 40, 2);
    const n = this.n = this.n || Object.assign(document.createElement('canvas'), { width: 160, height: 88 }), s = n.getContext('2d'); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, 160, 88); s.fillStyle = `rgba(6,4,20,${raio ? .3 : .93})`; s.fillRect(0, 0, 160, 88); s.globalCompositeOperation = 'destination-out'; if (durante(t, 1.8, 3)) bolota(s, '#000', x - v, CHAO - 12, 19); if (on) { s.beginPath(); s.moveTo(x, CHAO - 12); s.arc(x, CHAO - 12, 100, -.3, .3); s.fill(); } g.drawImage(n, 0, 0);
    if (on) { g.fillStyle = 'rgba(255,236,150,.25)'; g.beginPath(); g.moveTo(x, CHAO - 12); g.arc(x, CHAO - 12, 100, -.3, .3); g.fill(); } else if (!raio) for (const [a, b, q] of [[x - v, CHAO, !durante(t, 1.8, 3)], [126, CHAO, t < 2.1], [98, 40, true]]) if (q) { g.fillStyle = '#fff'; g.fillRect(a - 4, b - 16, 2, 3); g.fillRect(a + 2, b - 16, 2, 3); } D.aperta('setas', durante(t, .3, 1.5) || durante(t, 2.6, 3.6)); D.aperta('acao', on);
  } },
});

// ---------- PUXADINHO ----------
// O andar balança no guindaste. Solte na hora certa e suba a casa mais alta. Torta demais, ela desaba.
PROVAS.push({
  id: 'puxadinho', larga: true, name: 'PUXADINHO', tip: 'Solte o andar na hora certa. O primeiro com 10 andares ganha!', clock: true, golpe: 'SOLTA', botao: 'SOLTA', maps: [ARENA_RETA],
  META: 10, TEMPO: 60, H: 16, CHAO: 250, GUINCHO: 62,
  init(J) {
    const n = players.length, w = 480 / n; J.larg = Math.min(56, w - 26) | 0; players.slice().sort(() => Math.random() - .5).forEach((p, i) => Object.assign(p, { cx: Math.round(w * (i + .5)), vao: Math.min(62, w / 2 - 4) - 8, casa: [0], bloco: null, ang: Math.random() * 6, espera: .3, vento: 0, treme: 0, seguidas: 0, note: '1' })); J.voando = [];
  },
  solto(p) { return Math.sin(p.ang) * p.vao; },
  topo(p) { return this.CHAO - p.casa.length * this.H; },
  // Quanto a casa está torta em cada andar: 1 = cai. Olha o peso de tudo o que está por cima.
  torta(J, p) { let pior = 0, onde = 0, soma = 0; for (let i = p.casa.length - 1, n = 0; i > 0; i--) { soma += p.casa[i]; n++; const k = Math.abs(soma / n - p.casa[i - 1]) / (J.larg * .5); if (k > pior) { pior = k; onde = i; } } return [pior, onde]; },
  derruba(J, p, de) { for (let i = de; i < p.casa.length; i++) J.voando.push({ x: p.cx + p.casa[i], y: this.CHAO - (i + 1) * this.H, vx: Math.sign(p.casa[i] - p.casa[de - 1] || 1) * (30 + i * 6), vy: -60 - Math.random() * 60, a: 0, c: p.skin, i }); p.casa.length = de; },
  cai(J, p) {
    const x = p.bloco.x, base = p.casa[p.casa.length - 1], dx = x - base; p.bloco = null; p.espera = .5;
    if (Math.abs(dx) > J.larg * .62) { J.voando.push({ x: p.cx + x, y: this.topo(p) - this.H, vx: Math.sign(dx) * 40, vy: 0, a: 0, c: p.skin, i: p.casa.length }); p.espera = .8; p.seguidas = 0; sfx('fall'); toPhone(p, { t: 'buzz', ms: 120 }); return; }
    const mosca = Math.abs(dx) < 4; p.casa.push(mosca ? base : x); sfx(mosca ? 'coin' : 'stomp'); p.note = String(p.casa.length);
    if (mosca) { puff(p.cx + base, this.topo(p) + 4, 10, '#ffd23f'); p.seguidas++; const a = players.filter((q) => q !== p && q.online).sort((b, c) => c.casa.length - b.casa.length)[0]; if (a) { a.vento = 3; say(`${p.name} acertou na mosca! Ventania em ${a.name}`); toPhone(a, { t: 'buzz', ms: 80 }); } } else p.seguidas = 0;
    const [k, onde] = this.torta(J, p); if (k > 1) { this.derruba(J, p, onde); p.espera = .9; p.note = String(p.casa.length); shake = 5; sfx('boom'); say(`A casa de ${p.name} desabou!`); toPhone(p, { t: 'buzz', ms: [80, 40, 200] }); return; } if (p.casa.length >= this.META) J.finish(p);
  },
  passo(J, dt) {
    for (const q of J.voando) { q.vy += 520 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.vx * .06 * dt; } J.voando = J.voando.filter((q) => q.y < 290); const play = phase === 'play'; if (play) relogio(this.TEMPO - J.t);
    for (const p of players) {
      for (const k of ['jBuf', 'wantDash', 'espera', 'vento']) p[k] -= dt; p.ang += dt * (1.9 + p.casa.length * .16 + (p.vento > 0 ? 2.2 : 0)); if (!play || !p.online) continue;
      if (p.bot && !p.bloco && p.espera <= 0) { const alvo = p.casa[p.casa.length - 1], [k] = this.torta(J, p), x = this.solto(p); if (p.erro === undefined) p.erro = (Math.random() - .5) * 36; if (Math.abs(x - alvo - p.erro - (k > .5 ? Math.sign(-alvo) * 4 : 0)) < 3) { p.jBuf = .1; p.erro = undefined; } }
      if ((p.jBuf > 0 || p.wantDash > 0) && !p.bloco && p.espera <= 0) { p.jBuf = p.wantDash = 0; p.bloco = { x: this.solto(p), y: this.GUINCHO, vy: 60 }; sfx('dash'); } if (p.bloco) { p.bloco.vy += 900 * dt; p.bloco.y += p.bloco.vy * dt; if (p.bloco.y >= this.topo(p) - this.H) { this.cai(J, p); if (phase !== 'play') return; } }
    }
    if (play && !players.some((p) => p.online)) return J.finish(null); if (play && J.t > this.TEMPO) J.finish(players.filter((p) => p.online).sort((a, b) => b.casa.length - a.casa.length || this.torta(J, a)[0] - this.torta(J, b)[0])[0]);
  },
  andar(g, x, y, w, c, i) { x = Math.round(x - w / 2); y = Math.round(y); const q = COLORS[c], H = 16, R = (k, a, b, l, h) => { g.fillStyle = k; g.fillRect(x + a, y + b, l, h); }; R('#1d1430', -1, -1, w + 2, H + 1); R(i % 2 ? q.c : q.d, 0, 0, w, H - 1); R('rgba(255,255,255,.35)', 0, 0, w, 2); if (i === 0) { R('#1d1430', w / 2 - 5 | 0, 3, 10, 12); R('#7a4a28', (w / 2 - 4 | 0), 4, 8, 11); } else for (const a of [w * .25 - 4 | 0, w * .75 - 4 | 0]) { R('#1d1430', a, 4, 8, 8); R((i + a) % 3 ? '#ffe48a' : '#4a3b6b', a + 1, 5, 6, 6); } },
  pinta(J) {
    g.drawImage(J.sky[J.theme], 0, 0); g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0); for (let c = 0; c < 30; c++) { g.drawImage(J.tile.top[c % 3], c * 16, this.CHAO); g.drawImage(J.tile.in[c % 3], c * 16, this.CHAO + 16); }
    const ym = this.CHAO - this.META * this.H; g.fillStyle = '#ffd23f'; for (let x = 0; x < 480; x += 12) g.fillRect(x, ym, 6, 1); // altura para ganhar
    for (const p of players) {
      const [k] = this.torta(J, p), n = p.casa.length, w = J.larg, ginga = (i) => k > .55 ? Math.sin(clock * 9) * (k - .5) * i * .5 : 0; p.casa.forEach((x, i) => this.andar(g, p.cx + x + ginga(i), this.CHAO - (i + 1) * this.H, w, p.skin, i)); const tx = p.cx + p.casa[n - 1] + ginga(n), ty = this.topo(p);
      const gx = p.cx + this.solto(p), y = this.GUINCHO; g.drawImage(makeSprite(p.fant, p.skin, gx < tx, p.espera > .5 ? 1 + Math.floor(clock * 10) % 2 : 0), Math.round(tx) - 17, ty - 29); if (k > .55) { g.fillStyle = Math.floor(clock * 8) % 2 ? '#ff5a4e' : '#ffd23f'; g.fillRect(p.cx + w / 2 + 6 | 0, ty + 2, 3, 8); g.fillRect(p.cx + w / 2 + 6 | 0, ty + 12, 3, 3); }
      g.fillStyle = '#1d1430'; g.fillRect(p.cx - p.vao - 6, 30, p.vao * 2 + 12, 3); g.fillRect(Math.round(gx) - 4, 29, 8, 6); for (let i = 0; i < 6; i++) g.fillRect(Math.round(gx), 35 + i * 5, 1, 4); if (p.bloco) this.andar(g, p.cx + p.bloco.x, p.bloco.y, w, p.skin, n); else if (p.espera <= 0 && phase !== 'end') this.andar(g, gx, y, w, p.skin, n);
      if (p.vento > 0) { g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 4; i++) g.fillRect(p.cx - 34 + (clock * 120 + i * 23) % 60 | 0, y + 2 + i * 8, 12, 1); }
    }
    for (const q of J.voando) { g.save(); g.translate(q.x, q.y + 8); g.rotate(q.a); this.andar(g, 0, -8, J.larg, q.c, q.i); g.restore(); } g.restore();
  },
  regra: { dura: 5, golpe: 'SOLTA', acao: 'solta o andar', pula: 'solta também', seta: 'não usa', dicas: ['Muito torta, a casa desaba', 'Na mosca, você manda ventania para quem está na frente', 'Acabou o tempo? Ganha a casa mais alta'], cena(t) {
    const g = D.g, P = PROVAS.find((q) => q.id === 'puxadinho'), q = t < 2.4 ? 0 : 1, u = t - q * 2.4, cai = entre(u, 1.2, 1.55), x = u < 1.2 ? 80 + Math.sin(u * 3.4 - 1.2) * 44 : 80 + Math.sin(1.2 * 3.4 - 1.2) * 44 + (q ? 0 : 0), X = u < 1.2 ? x : x + (q ? 0 : 80 - x), base = CHAO - 16 * (q + 1), ok = !q; D.chao(); for (let i = 0; i <= q; i++) P.andar(g, 80, CHAO - 16 * (i + 1), 44, 1, i);
    const y = u < 1.2 ? 4 : vai(u, 1.2, 1.55, 4, ok ? base - 16 : 90); P.andar(g, ok ? (u < 1.2 ? x + (80 - x) * entre(u, .9, 1.2) : 80) : X, y, 44, 1, q + 1); D.boneco('eu', 28, CHAO); if (u > 1.55) D.texto(ok ? 'NA MOSCA!' : 'ERROU!', 118, 30, ok ? '#ffd23f' : '#ff5a4e'); D.aperta('acao', durante(u, 1.1, 1.5));
  } },
});
