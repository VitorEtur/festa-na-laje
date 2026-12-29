'use strict';
// Provas pelo ar: Voo de Pombo (cada toque é uma batida de asa) e Pisão 2.0 (jetpack e teto de espinhos).
const AR = {
  // Asa de pombo dos dois lados do boneco. k: 0 aberta em cima, 1 embaixo.
  // Asa de pombo, pequena e colada nas costas: sobe aberta, desce batendo e fecha no fim. k: 0 parada, 1 batendo; fase: de 0 a 1 na batida.
  // Cada letra é uma pena: b clara, c média, p ponta escura, k contorno.
  penas: {
    alta: ['....kk.', '...kbpk', '..kbbpk', '.kbbcpk', 'kbbccpk', 'kbccpk.', '.kkkk..'],
    meio: ['.kkkkkk.', 'kbbbccpk', 'kbccccpk', '.kccppk.', '..kkkk..'],
    baixa: ['.kkk...', 'kbbck..', 'kbccck.', '.kbccpk', '..kccpk', '...kppk', '....kk.'],
  },
  asas(g, x, y, k, fase = 0) {
    if (!this.asa) { const cor = { k: '#1d1430', b: '#eef2fa', c: '#b9c4d9', p: '#6d7896' }; this.asa = {}; for (const [n, l] of Object.entries(this.penas)) this.asa[n] = [pixels(l, cor), pixels(l, cor, true)]; }
    const n = !k ? 'meio' : fase < .3 ? 'alta' : fase < .5 ? 'meio' : 'baixa', dy = { alta: -7, meio: -3, baixa: -2 }[n];
    for (const d of [0, 1]) { const im = this.asa[n][d]; g.drawImage(im, Math.round(x + (d ? -6 - im.width : 6)), Math.round(y + dy)); }
  },
  mochila(g, x, y, lado, fogo) {
    const X = Math.round(x - lado * 11), Y = Math.round(y);
    g.fillStyle = '#1d1430'; g.fillRect(X - 4, Y - 9, 8, 14); g.fillStyle = '#aab2c5'; g.fillRect(X - 3, Y - 8, 6, 11); g.fillStyle = '#ff5a4e'; g.fillRect(X - 3, Y - 8, 6, 3); g.fillStyle = '#e8ecf5'; g.fillRect(X - 2, Y - 4, 1, 6);
    if (fogo) { const h = 6 + Math.floor(clock * 30) % 3 * 2; g.fillStyle = '#ff5a2e'; g.fillRect(X - 3, Y + 5, 6, h); g.fillStyle = '#ffd23f'; g.fillRect(X - 2, Y + 5, 4, h - 3); g.fillStyle = '#fff3df'; g.fillRect(X - 1, Y + 5, 2, h - 6); }
  },
  // Dentes de metal apontando para baixo; y é a ponta.
  espinhos(g, w, y) {
    const t = Math.round(y);
    g.fillStyle = '#2a2340'; g.fillRect(0, 0, w, Math.max(0, t - 10)); g.fillStyle = '#ffd23f'; for (let x = 0; x < w; x += 16) g.fillRect(x, t - 14, 8, 3);
    for (let x = 0; x < w; x += 12) for (let i = 0; i < 10; i++) { const m = Math.max(1, 12 - i * 1.2 | 0); g.fillStyle = '#1d1430'; g.fillRect(x + (12 - m >> 1), t - 10 + i, m, 1); if (m > 3) { g.fillStyle = i < 2 ? '#8089a3' : '#e8ecf5'; g.fillRect((x + (12 - m >> 1)) + 1, t - 10 + i, m - 2, 1); g.fillStyle = '#aab2c5'; g.fillRect(x + 6, t - 10 + i, (m >> 1) - 1, 1); } }
  },
  torre(g, x, vao, alto, W = 34, H = 216) {
    const X = Math.round(x), a = Math.round(vao - alto / 2), b = Math.round(vao + alto / 2);
    for (const [y0, y1, boca] of [[0, a, a - 9], [b, H, b]]) {
      g.fillStyle = '#1d1430'; g.fillRect(X - 1, y0, W + 2, y1 - y0); g.fillStyle = '#c9573f'; g.fillRect(X, y0, W, y1 - y0);
      g.fillStyle = '#8a3b34'; for (let y = boca === b ? b + 14 : a - 17; y > y0 - 8 && y < y1; y += boca === b ? 8 : -8) { if (y < y0 || y >= y1) continue; g.fillRect(X, y, W, 1); g.fillRect(X + ((y >> 3) % 2 ? 8 : 20), y, 1, Math.min(8, y1 - y)); }
      g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(X + 2, y0, 3, y1 - y0); g.fillStyle = 'rgba(29,20,48,.22)'; g.fillRect(X + W - 6, y0, 6, y1 - y0);
      g.fillStyle = '#1d1430'; g.fillRect(X - 4, boca - 1, W + 8, 11); g.fillStyle = '#e8dccb'; g.fillRect(X - 3, boca, W + 6, 9); g.fillStyle = '#b9a994'; g.fillRect(X - 3, boca + 6, W + 6, 3);
    }
  },
};

PROVAS.push({
  id: 'pombo', long: true, name: 'VOO DE POMBO', tip: 'Cada PULO é uma batida de asa. Passe pelos vãos!', lives: 3, last: true, maps: [ARENA_RETA],
  // ---------- ajustes ----------
  PESO: 620, ASA: 188, CHAO: 200, TETO: 34, LARGO: 34,
  vel: (t) => Math.min(150, 74 + t * 1.5), vao: (t) => Math.max(62, 98 - t * .8), espaco: (t) => Math.max(128, 178 - t),
  init(J) {
    J.voo = { torres: [], falta: 60, dist: 0, n: 0 };
    const n = players.length;
    players.slice().sort(() => Math.random() - .5).forEach((p, i) => Object.assign(p, { x: 60 + i * (n > 1 ? 150 / (n - 1) : 0), y: 104, fx: 1, sobe: i % 2 * 9, asa: 0, mira: {} }));
  },
  bate(J, p, how) {
    if (p.lives <= 1) return J.kill(p, how);
    p.lives--; p.note = 'x' + p.lives; p.safe = 1.7;
    puff(p.x, p.y, 14, '#ffffff'); shake = 3; sfx('hit'); toPhone(p, { t: 'buzz', ms: [60, 40, 120] });
    say(p.hitT > 0 && p.hitBy ? `${p.hitBy.name} jogou ${p.name} na torre!` : `${p.name} ${how}`);
  },
  passo(J, dt) {
    const F = J.voo, play = phase === 'play', t = J.t, v = vivos();
    const anda = (phase === 'end' ? 30 : this.vel(play ? t : 0)) * dt; F.dist += anda;
    if (play && (F.falta -= anda) <= 0) {
      F.falta = this.espaco(t); const alto = this.vao(t), y = 52 + alto / 2 + Math.random() * (this.CHAO - 70 - alto);
      F.torres.push({ id: F.n++, x: 392, y, alto, mexe: t > 22 && Math.random() < .5 ? (Math.random() < .5 ? -1 : 1) * 14 : 0, y0: y });
    }
    for (const q of F.torres) { q.x -= anda; if (q.mexe) q.y = q.y0 + Math.sin(clock * 1.8) * q.mexe; }
    F.torres = F.torres.filter((q) => q.x > -50);
    for (const p of v) {
      for (const k of ['cool', 'stun', 'dash', 'hitT', 'wantDash', 'safe', 'jBuf', 'asa']) p[k] -= dt;
      p.grounded = false; p.fx = 1;
      if (!play) { if (phase === 'count' || phase === 'ready') { p.y = 104 + Math.sin(clock * 4 + p.skin) * 5; p.asa = Math.max(0, .24 - (clock * .9 + p.skin * .17) % .6); p.vy = 0; } p.jBuf = 0; continue; }
      if (p.bot && (p.think -= dt) <= 0) { p.think = .04 + Math.random() * .04; this.robo(J, p); }
      const dir = p.stun <= 0 && Math.abs(p.ix) > .35 ? Math.sign(p.ix) : 0;
      if (p.wantDash > 0 && p.cool <= 0) { p.wantDash = 0; p.cool = .9; p.dash = .15; p.vx = (dir || 1) * 230; sfx('dash'); }
      if (p.jBuf > 0) { p.jBuf = 0; p.vy = -this.ASA; p.asa = .24; sfx('jump'); }
      if (p.dash <= 0) p.vx += (dir * 70 - p.vx) * Math.min(1, (p.stun > 0 ? 2 : 10) * dt);
      p.vy = Math.min(260, p.vy + this.PESO * dt);
      p.x = Math.max(24, Math.min(270, p.x + p.vx * dt)); p.y += p.vy * dt;
      if (p.y < this.TETO) { p.y = this.TETO; p.vy = Math.max(0, p.vy); }
      if (p.y > this.CHAO - 8) { p.y = this.CHAO - 8; p.vy = -230; if (p.safe <= 0) this.bate(J, p, 'beijou o asfalto'); }
      if (p.alive && p.safe <= 0 && F.torres.some((q) => p.x + 7 > q.x - 3 && p.x - 7 < q.x + this.LARGO + 3 && (p.y - 7 < q.y - q.alto / 2 || p.y + 7 > q.y + q.alto / 2))) this.bate(J, p, 'deu de cara na torre');
    }
    if (!play) return;
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
      const a = v[i], b = v[j], dx = b.x - a.x, dy = b.y - a.y; if (!a.alive || !b.alive || Math.abs(dx) > 14 || Math.abs(dy) > 14) continue;
      const s = Math.sign(dx) || 1, by = a.dash > 0 ? a : b.dash > 0 ? b : null;
      if (by) { const to = by === a ? b : a; if (to.safe <= 0) { to.vx = (by === a ? s : -s) * 200; to.vy = dy * (by === a ? 1 : -1) >= 0 ? 170 : -170; to.stun = .3; to.hitBy = by; to.hitT = 1.4; by.dash = 0; sfx('hit'); puff((a.x + b.x) / 2, a.y, 6, '#ffd23f'); toPhone(to, { t: 'buzz', ms: 80 }); } }
    }
    for (const p of v) if (p.alive && !p.online) J.kill(p, 'saiu de fininho');
    const resta = vivos();
    if (resta.length <= 1) J.finish(resta[0] || null);
    else if (t > 90) { const s = resta.sort((a, b) => b.lives - a.lives); J.finish(s[0].lives > s[1].lives ? s[0] : null); }
  },
  robo(J, p) {
    const q = J.voo.torres.find((o) => o.x + this.LARGO + 8 > p.x - 8);
    if (q && p.mira.id !== q.id) p.mira = { id: q.id, d: (Math.random() + Math.random() - 1) * (16 + J.t * 1.3) }; // erra mais com o tempo
    const alvo = q && q.x < p.x + 150 ? q.y + 14 + p.mira.d : 120;
    p.ix = 0; if (p.y + p.vy * .05 > alvo && p.vy > -30) J.press(p);
    if (Math.random() < .006) { p.ix = Math.random() < .5 ? -1 : 1; p.wantDash = .1; }
  },
  pinta(J) {
    const F = J.voo, W = J.W, m = F.dist * .25 % (W * 2);
    g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0);
    for (let i = 0; i < 3; i++) { const x = Math.round(i * W - m); if (x > W || x < -W) continue; if (i % 2) { g.save(); g.translate(x + W, 0); g.scale(-1, 1); g.drawImage(J.sky[J.theme], 0, 0); g.restore(); } else g.drawImage(J.sky[J.theme], x, 0); }
    for (const q of F.torres) AR.torre(g, q.x, q.y, q.alto, this.LARGO, this.CHAO);
    g.fillStyle = '#1d1430'; g.fillRect(0, this.CHAO - 1, W, 20); g.fillStyle = '#5d5170'; g.fillRect(0, this.CHAO, W, 16); g.fillStyle = '#ffd23f'; for (let x = -(F.dist % 32); x < W; x += 32) g.fillRect(Math.round(x), this.CHAO + 7, 16, 2);
    for (const p of vivos()) { if (!(p.safe > 0 && Math.floor(clock * 12) % 2)) AR.asas(g, p.x, p.y, p.asa > 0 ? 1 : 0, 1 - p.asa / .24); J.drawBody(p); }
    g.restore();
  },
}, {
  id: 'jato', name: 'PISÃO 2.0', tip: 'Segure PULO para voar e caia na cabeça dos outros!', lives: 3, last: true, floodAt: 48, maps: arena,
  // ---------- ajustes ----------
  FORCA: 1900, SUBIDA: 165, TANQUE: 1.1, ESPINHO: 9, DESCE: 3, FUNDO: 100, // tanque em segundos de voo; o espinho aparece aos 9 s e desce
  init(J) { J.teto = 0; J.avisou = false; for (const p of players) { p.gas = 1; p.jato = false; } },
  // Chamado pelo motor a cada passo, antes da gravidade.
  voa(J, p, dt) {
    p.left = 0; // no lugar do pulo no ar, o jetpack
    if (p.grounded) p.gas = Math.min(1, (p.gas ?? 1) + dt * 1.6); else p.gas = Math.min(1, p.gas + dt * .12);
    p.jato = !!p.hold && !p.grounded && p.coy <= 0 && p.stun <= 0 && p.gas > 0 && p.vy > -this.SUBIDA && phase === 'play';
    if (p.jato) { p.gas -= dt / this.TANQUE; p.vy = Math.max(-this.SUBIDA, p.vy - this.FORCA * dt); if (Math.random() < .3) parts.length < 90 && puff(p.x - p.fx * 11, p.y + 10, 1, '#ffb02e'); }
    if (p.y < 32 && !J.teto) { p.y = 32; p.vy = Math.max(0, p.vy); }
  },
  stomped(J, up, down) { up.gas = Math.min(1, up.gas + .5); J.kill(down, 'foi pisoteado', up); },
  home(J, p) { p.gas = 1; const s = J.spots.filter((q) => q.y > J.teto + 34 && (J.flood === null || q.y < J.flood - 24)); return s.length ? J.freeSpotIn(s) : J.freeSpot(); },
  step(J, dt) {
    if (J.t > this.ESPINHO - 2 && !J.avisou) { J.avisou = true; say('Olha o teto! Vem espinho aí'); sfx('crack'); }
    if (J.t > this.ESPINHO) J.teto = Math.min(this.FUNDO, J.teto ? J.teto + this.DESCE * dt : 34);
    for (const p of vivos()) if (J.teto && p.safe <= 0 && p.y - 8 < J.teto) J.kill(p, 'virou espetinho no teto');
  },
  under(J) { for (const p of vivos()) if (!(p.safe > 0 && Math.floor(clock * 12) % 2)) AR.mochila(g, p.x, p.y, p.fx < 0 ? -1 : 1, p.jato); },
  over(J) {
    for (const p of vivos()) if (p.gas < .98) { const x = Math.round(p.x) - 8, y = Math.round(p.y) + 11; g.fillStyle = '#1d1430'; g.fillRect(x - 1, y - 1, 18, 4); g.fillStyle = p.gas < .3 ? '#ff5a4e' : '#ffd23f'; g.fillRect(x, y, Math.max(0, Math.round(16 * p.gas)), 2); }
    if (J.teto) AR.espinhos(g, J.W, J.teto);
    else if (J.t > this.ESPINHO - 2 && Math.floor(clock * 8) % 2) { g.fillStyle = '#ff5a4e'; for (let x = 24; x < J.W; x += 48) { g.fillRect(x, 28, 3, 9); g.fillRect(x, 39, 3, 3); } }
  },
  bot(J, p) {
    const foe = perto(p, vivos().filter((q) => q !== p && q.safe <= 0)); if (!foe) { p.hold = false; return; }
    const dx = foe.x - p.x, alto = J.teto ? J.teto + 26 : 40;
    J.goTo(p, foe.x, foe.y);
    if (!p.grounded) p.ix = Math.abs(dx) > 4 ? Math.sign(dx) : 0;
    if (p.grounded && Math.abs(dx) < 90 && Math.random() < .3) J.press(p);
    // Sobe até ficar acima do alvo e então solta para cair em cima.
    p.voando = p.voando ? p.y > foe.y - 34 && p.gas > .05 : p.y > foe.y - 14 && p.gas > .4;
    const buraco = p.vy > 60 && ![1, 2, 3, 4].some((k) => '#=B'.includes(J.at(p.x, p.y + k * 16)));
    p.hold = (p.voando || buraco) && p.y > alto + 14 && Math.random() < .92;
    if (foe.y < p.y - 14 && Math.abs(dx) < 26 && Math.random() < .4) p.ix = -Math.sign(dx) || 1;
    if (buraco && p.gas < .5) { const s = perto(p, J.spots.filter((q) => q.y > alto)); if (s) p.ix = Math.sign(s.x - p.x); } // volta para cima do chão
    J.botPush(p, foe, .05);
  },
});
