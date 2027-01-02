'use strict';
// Provas de memória, mira e reflexo: Passinho, Guerra de Balão e Rouba-Monte.

const SETAS = { l: [-1, 0, '#ff6fa8'], u: [0, -1, '#7dff8a'], r: [1, 0, '#ffd23f'], d: [0, 1, '#4fb4ff'] };
// Seta em pixel dentro de um quadrado. k = tamanho do pixel.
function desenhaSeta(g, d, x, y, k = 2, apagada = false) {
  const [dx, dy, cor] = SETAS[d], R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(Math.round(x + a * k), Math.round(y + b * k), w * k, h * k); };
  R('#1d1430', -8, -8, 16, 16); R(apagada ? '#5d5170' : cor, -7, -7, 14, 14); if (!apagada) R('rgba(255,255,255,.4)', -7, -7, 14, 1);
  for (let i = -5; i < 5; i++) { const w = i < 0 ? i + 6 : 2, s = i < 0 ? -(i + .5) : -(i + .5); if (dy) R('#1d1430', -w, dy < 0 ? i : -i - 1, w * 2, 1); else R('#1d1430', dx < 0 ? i : -i - 1, -w, 1, w * 2); }
}
const letreiro = (t, x, y, cor = '#fff3df', px = 16) => { g.font = px + 'px Pixel, monospace'; g.textAlign = 'center'; g.fillStyle = '#1d1430'; const k = px > 8 ? 2 : 1; for (const [a, b] of [[k, 0], [-k, 0], [0, k], [0, -k]]) g.fillText(t, x + a, y + b); g.fillStyle = cor; g.fillText(t, x, y); };
function palco(J, y) { g.drawImage(J.sky[J.theme], 0, 0); for (let c = 0; c < 30; c++) { g.drawImage(J.tile.top[c * 7 % 3], c * 16, y); for (let q = y + 16; q < 270; q += 16) g.drawImage(J.tile.in[(c * 5 + q) % 3], c * 16, q); } }

// ---------- PASSINHO ----------
// A TV toca e mostra a sequência; a música para e cada um repete nas setas. Ganha quem acertar mais passos no total.
PROVAS.push({
  id: 'passinho', long: true, larga: true, cruz: true, so: 'setas', name: 'PASSINHO', tip: 'Decore os passos e repita nas setas!', maps: [ARENA_RETA],
  RODADAS: [3, 4, 5, 6, 8], PE: 226, // passos em cada rodada. Ninguém sai: cada passo certo vale um ponto
  init(J) { J.pas = { rodada: 0, n: 0, seq: [] }; const v = players.slice().sort(() => Math.random() - .5); v.forEach((p, i) => { p.x = Math.round(480 * (i + .5) / v.length); p.y = this.PE - 8; p.soma = 0; p.dir = null; p.note = '0'; }); this.nova(J); },
  nova(J) { // nunca três setas iguais seguidas
    const S = J.pas; S.n = this.RODADAS[S.rodada++]; S.faz = 'mostra'; S.t = S.rodada > 1 ? 0 : -1; S.visto = 0; S.bate = Math.max(.4, .56 - S.rodada * .03); S.le = 1.6 + S.n * .12; S.seq = []; // -1: espera o VALENDO sair da tela
    while (S.seq.length < S.n) { const d = 'lurd'[Math.random() * 4 | 0], k = S.seq.length; if (k > 1 && S.seq[k - 1] === d && S.seq[k - 2] === d) continue; S.seq.push(d); }
    for (const p of players) { p.resp = []; p.mexe = null; p.mexeT = 0; p.bate = .5 + Math.random() * .4; }
  },
  // Cada toque novo vale um passo. É chamada também a cada aviso do celular, para não perder toque rápido.
  seta(p) { const a = Math.abs(p.ix), b = Math.abs(p.iy), d = Math.max(a, b) < .35 ? null : b >= a ? (p.iy < 0 ? 'u' : 'd') : p.ix < 0 ? 'l' : 'r'; if (d !== p.dir) { p.dir = d; if (d) this.toca(REI, p, d); } },
  acertos: (p) => p.resp.filter(Boolean).length,
  toca(J, p, d) { // errou um? segue o baile e tenta acertar os outros
    const S = J.pas; if (S.faz !== 'vez' || p.resp.length >= S.n || !p.alive) return; const certo = S.seq[p.resp.length] === d;
    p.mexe = d; p.mexeT = .16; p.resp.push(certo); sfx(certo ? 'seta' + d : 'hit'); toPhone(p, { t: 'buzz', ms: certo ? 20 : [50, 30, 90] });
    if (certo) { p.pts++; p.note = String(p.pts); } if (p.resp.length === S.n) { p.soma += S.t; if (this.acertos(p) === S.n) sfx('coin'); }
  },
  passo(J, dt) {
    const S = J.pas; for (const p of players) p.mexeT -= dt; if (phase !== 'play') return; S.t += dt; MUSICA.quieta = S.faz !== 'mostra';
    for (const p of vivos()) if (!p.online) J.kill(p, 'saiu de fininho'); if (vivos().length <= 1) return J.finish(vivos()[0] || null);
    if (S.faz === 'mostra') {
      const k = Math.min(S.n, Math.floor((S.t - .5) / S.bate) + 1); if (k > S.visto) { S.visto = k; sfx('seta' + S.seq[k - 1]); for (const p of players) { p.mexe = S.seq[k - 1]; p.mexeT = S.bate * .7; } }
      if (S.t > .5 + S.n * S.bate + S.le) { S.faz = 'vez'; S.t = 0; sfx('go'); for (const p of players) p.dir = null; for (const p of vivos()) toPhone(p, { t: 'buzz', ms: 60 }); } return;
    }
    if (S.faz === 'vez') {
      for (const p of vivos()) if (p.bot && p.resp.length < S.n && (p.bate -= dt) <= 0) { p.bate = .3 + Math.random() * .4; const certo = Math.random() > .05 + S.n * .022; this.toca(J, p, certo ? S.seq[p.resp.length] : 'lurd'[Math.random() * 4 | 0]); }
      if (S.t > this.limite(S) || vivos().every((p) => p.resp.length >= S.n)) this.confere(J); return;
    }
    if (S.t > 2.4) { if (S.rodada >= this.RODADAS.length) return J.finish(this.ordem()[0]); this.nova(J); }
  },
  ordem: () => vivos().sort((a, b) => b.pts - a.pts || a.soma - b.soma), // empatou: quem respondeu mais rápido na soma das rodadas
  limite: (S) => 3.2 + S.n * .85,
  confere(J) {
    const S = J.pas, v = vivos(); S.faz = 'confere'; S.t = 0; for (const p of v) if (p.resp.length < S.n) p.soma += this.limite(S);
    const tudo = v.filter((p) => this.acertos(p) === S.n); S.txt = tudo.length === v.length ? 'TODO MUNDO ACERTOU!' : tudo.length === 1 ? tudo[0].name + ' acertou tudo!' : tudo.length ? tudo.length + ' acertaram tudo!' : 'ERA ASSIM:';
  },
  pinta(J) {
    const S = J.pas, mostra = S.faz === 'mostra', vez = S.faz === 'vez'; g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0); palco(J, this.PE);
    if (mostra) for (const x of [18, 462]) { const b = Math.floor(S.t / S.bate * 2) & 1; g.fillStyle = '#1d1430'; g.fillRect(x - 17, 160, 34, 62); g.fillStyle = '#3a3158'; g.fillRect(x - 15, 162, 30, 58); bolota(g, '#1d1430', x, 178, 10 + b); bolota(g, '#ffd23f', x, 178, 5 + b); bolota(g, '#1d1430', x, 204, 12 - b); bolota(g, '#ff6fa8', x, 204, 6); }
    if (phase === 'play' && S.t >= 0) { // na contagem e no VALENDO o painel fica guardado, para os textos não se cobrirem
      g.fillStyle = 'rgba(20,13,36,.74)'; g.fillRect(0, 44, 480, 96); for (const y of [44, 138]) { g.fillStyle = mostra ? '#4fe3dc' : vez ? '#ffd23f' : '#5d5170'; g.fillRect(0, y, 480, 2); }
      const passoX = Math.min(42, 440 / S.n), X = (i) => 240 + (i - (S.n - 1) / 2) * passoX;
      letreiro(mostra ? 'DECORE!' : vez ? 'SUA VEZ!' : S.txt, 240, 66, mostra ? '#4fe3dc' : vez ? '#ffd23f' : '#fff3df'); letreiro(`${S.rodada} de ${this.RODADAS.length}`, 440, 60, '#cfc4e2', 8);
      if (!vez) S.seq.forEach((d, i) => { if (!mostra || i < S.visto) desenhaSeta(g, d, X(i), 104 - (mostra && i === S.visto - 1 && S.t < .5 + S.n * S.bate ? 4 : 0), 2); });
      else { for (let i = 0; i < S.n; i++) { g.fillStyle = '#1d1430'; g.fillRect(X(i) - 16, 88, 32, 32); g.fillStyle = '#5d5170'; g.fillRect(X(i) - 14, 90, 28, 28); letreiro('?', X(i), 112, '#cfc4e2'); } const k = Math.max(0, 1 - S.t / this.limite(S)); g.fillStyle = '#1d1430'; g.fillRect(90, 126, 300, 7); g.fillStyle = k < .3 ? '#ff5a4e' : '#ffd23f'; g.fillRect(91, 127, 298 * k, 5); }
    }
    for (const p of players) {
      const m = p.mexeT > 0 && p.mexe, [dx, dy] = SETAS[m] || [0, 0], x = p.x + dx * 9, y = this.PE + (dy < 0 ? dy * 12 : 0), im = makeSprite(p.fant, p.skin, dx < 0 || (!dx && p.fx < 0), dx ? 1 : 0); g.globalAlpha = p.alive ? 1 : .35;
      if (dy > 0) g.drawImage(im, x - 38, y - 48, 76, 52); else g.drawImage(im, Math.round(x) - 34, Math.round(y) - 58, 68, 62); g.globalAlpha = 1; if (!p.alive || mostra || phase === 'count') continue;
      const w = Math.min(10, 70 / S.n | 0), x0 = Math.round(p.x - w * S.n / 2); for (let i = 0; i < S.n; i++) { g.fillStyle = '#1d1430'; g.fillRect(x0 + i * w - 1, 147, w + 1, 10); g.fillStyle = i >= p.resp.length ? '#5d5170' : p.resp[i] ? '#7dff8a' : '#ff5a4e'; g.fillRect(x0 + i * w, 148, w - 1, 8); }
      if (S.faz === 'confere') { const a = this.acertos(p); letreiro('+' + a, p.x, this.PE + 30, a === S.n ? '#7dff8a' : a ? '#ffd23f' : '#ff5a4e', 16); }
    }
    g.restore();
  },
  regra: { dura: 6.4, seta: 'um toque por passo', so: 'setas', dicas: ['A música toca e a TV mostra os passos', 'Parou a música? Repita tudo de cabeça', 'Errou um? Continua! Cada certo vale 1 ponto', 'São 5 rodadas. Empatou, ganha o mais rápido'], cena(t) {
    const g = D.g, S = ['l', 'l', 'r', 'u'], v = t > 3, k = v ? Math.floor((t - 3.4) / .5) : Math.floor((t - .4) / .5), dentro = k >= 0 && k < 4 && ((t - (v ? 3.4 : .4)) % .5) < .3, d = dentro ? S[k] : null, [dx, dy] = SETAS[d] || [0, 0], erra = v && k === 1; D.chao();
    D.boneco('eu', 44 + dx * 7, CHAO + dy * 9, { esq: dx < 0 }); D.boneco('rival', 116 + (erra && dentro ? 7 : dx * 7), CHAO + dy * 9, { esq: !erra && dx < 0 });
    if (!v) for (let i = 0; i < 4; i++) { if (i <= k) desenhaSeta(g, S[i], 50 + i * 20, 16, 1); } else for (const [x, ruim] of [[44, -1], [116, 1]]) for (let i = 0; i < 4; i++) { g.fillStyle = '#1d1430'; g.fillRect(x - 21 + i * 11, 18, 11, 11); g.fillStyle = i > k || (i === k && !dentro && t < 5.4) ? '#5d5170' : i === ruim ? '#ff5a4e' : '#7dff8a'; g.fillRect(x - 20 + i * 11, 19, 9, 9); }
    if (t > 5.4) { D.texto('+4', 44, 42, '#7dff8a'); D.texto('+3', 116, 42, '#ffd23f'); } D.aperta('setas', v && dentro);
  } },
});

// ---------- GUERRA DE BALÃO ----------
const BALAO = {
  ONDE: [[0, -45], [-13, -36], [13, -36]], R: 9, // o do meio é o último a sobrar
  mapas: [[[176, 160, 8]], [[80, 128, 4], [336, 128, 4]], [[48, 184, 4], [208, 128, 4], [368, 184, 4]]],
  um(g, x, y, c, k = 1) { const r = Math.round(this.R * k); bolota(g, '#1d1430', x, y, r, r + 1); bolota(g, c.c, x, y, r - 1, r); bolota(g, c.d, x + 2 * k, y + 3 * k, r - 4, r - 4); bolota(g, c.c, x, y + 1, r - 3, r - 3); g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(Math.round(x - 4 * k), Math.round(y - 5 * k), 2, 3); g.fillStyle = '#1d1430'; g.fillRect(Math.round(x) - 1, Math.round(y) + r + 1, 2, 2); },
  dardo(g, x, y, vx, vy, c) { const l = Math.hypot(vx, vy) || 1, a = vx / l, b = vy / l; for (let i = -7; i < 8; i++) { g.fillStyle = '#1d1430'; g.fillRect(Math.round(x + a * i) - 1, Math.round(y + b * i) - 1, 4, 4); } for (let i = -6; i < 7; i++) { g.fillStyle = i < -2 ? c : i > 3 ? '#ffffff' : '#ffd23f'; g.fillRect(Math.round(x + a * i), Math.round(y + b * i), 2, 2); } },
  gente(g, p, x, y, n, im, c) { for (let i = 0; i < n; i++) { const [a, b] = this.ONDE[i], X = x + a + Math.sin(clock * 2.4 + i * 2 + p) * 1.5, Y = y + b; g.strokeStyle = '#1d1430'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y - 14); g.lineTo(X, Y + 11); g.stroke(); this.um(g, X, Y, c); } g.drawImage(im, Math.round(x) - 17, Math.round(y) - 21); },
};
PROVAS.push({
  id: 'balao', long: true, larga: true, topo: true, lives: 3, last: true, clock: true, golpe: 'ATIRA', name: 'GUERRA DE BALÃO', tip: 'Fure os balões dos outros! Cada um tem 3', maps: [ARENA_RETA],
  TEMPO: 70, VEL: 108, PESO: [0, 30, 12, -4], CHAO: 238, TIRO: 215, ESPERA: .95,
  init(J) { J.blocos = BALAO.mapas[Math.random() * 3 | 0]; J.dardos = []; J.caindo = []; J.bonus = null; J.proximo = 11; const v = players.slice().sort(() => Math.random() - .5); v.forEach((p, i) => Object.assign(p, { x: 480 * (i + .5) / v.length, y: 96, vx: 0, vy: 0, fx: i < v.length / 2 ? 1 : -1, fy: 0, cool: .6, safe: 1.5, furou: 0 })); },
  passo(J, dt) {
    const play = phase === 'play'; if (play) relogio(this.TEMPO - J.t); const vento = J.t > 40 ? Math.sin(J.t * .7) * 34 : 0;
    for (const p of vivos()) {
      if (!play) { p.y += Math.sin(clock * 2.5 + p.skin) * .12; continue; } if (!p.online) { J.kill(p, 'saiu de fininho'); continue; }
      if (p.bot && (p.think -= dt) <= 0) { p.think = .1 + Math.random() * .12; this.bot(J, p); } for (const k of ['cool', 'stun', 'hitT', 'safe', 'jBuf', 'wantDash']) p[k] -= dt;
      const l = Math.hypot(p.ix, p.iy); if (l > .3) { p.fx = p.ix / l; p.fy = p.iy / l; } const s = p.stun > 0 ? 0 : 1;
      p.vx += (p.ix * this.VEL * s + vento - p.vx) * Math.min(1, 3 * dt); p.vy += (p.iy * this.VEL * .9 * s + this.PESO[Math.min(3, p.lives)] + Math.sin(clock * 2.5 + p.skin) * 9 - p.vy) * Math.min(1, 3 * dt);
      p.x = (p.x + p.vx * dt + 480) % 480; p.y += p.vy * dt; if (p.y < 88) { p.y = 88; p.vy = Math.max(0, p.vy); } if (p.y > this.CHAO - 8) { p.y = this.CHAO - 8; p.vy = -60; }
      for (const [bx, by, n] of J.blocos) { const w = n * 8 + 9, h = 8 + 13, dx = p.x - bx - n * 8, dy = p.y - by - 10; if (Math.abs(dx) < w && Math.abs(dy) < h) { if (w - Math.abs(dx) < h - Math.abs(dy)) { p.x += Math.sign(dx || 1) * (w - Math.abs(dx)); p.vx *= -.4; } else { p.y += Math.sign(dy || 1) * (h - Math.abs(dy)); p.vy *= -.4; } } }
      if ((p.wantDash > 0 || p.jBuf > 0) && p.cool <= 0 && p.stun <= 0) this.atira(J, p);
    }
    for (const c of J.caindo) { c.vy += 420 * dt; c.y += c.vy * dt; c.a += dt * 5; } J.caindo = J.caindo.filter((c) => c.y < 300); if (!play) return;
    const v = vivos(); for (let i = 0; i < v.length; i++) for (let k = i + 1; k < v.length; k++) { const a = v[i], b = v[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 24) { const f = (24 - d) / 2; a.x -= dx / d * f; b.x += dx / d * f; a.y -= dy / d * f; b.y += dy / d * f; a.vx -= dx / d * 40; b.vx += dx / d * 40; } }
    J.dardos = J.dardos.filter((d) => {
      d.t += dt; d.vy += 45 * dt; d.x = (d.x + d.vx * dt + 480) % 480; d.y += d.vy * dt; if (d.t > 1.2 || d.y < 30 || d.y > this.CHAO || J.blocos.some(([x, y, n]) => d.x > x && d.x < x + n * 16 && d.y > y && d.y < y + 16)) { puff(d.x, d.y, 3, '#fff3df'); return false; }
      for (const q of vivos()) if (q !== d.by) {
        const b = BALAO.ONDE.slice(0, q.lives).find(([a, c]) => Math.hypot(q.x + a - d.x, q.y + c - d.y) < BALAO.R + 4);
        if (b) { if (q.safe > 0) { puff(d.x, d.y, 4, '#ffffff'); return false; } this.fura(J, q, d.by, b); return false; }
        if (Math.hypot(q.x - d.x, q.y - 4 - d.y) < 12) { q.vx += d.vx * .5; q.vy += d.vy * .3; q.stun = Math.max(q.stun, .15); sfx('stomp'); puff(d.x, d.y, 4, '#ffd23f'); return false; }
      } return true;
    });
    if (!J.bonus && (J.proximo -= dt) <= 0) { J.bonus = { x: 60 + Math.random() * 360, y: 262 }; J.proximo = 11; }
    if (J.bonus) { const b = J.bonus; b.y -= 26 * dt; b.x += Math.sin(clock * 2) * 14 * dt; const q = vivos().find((p) => Math.hypot(p.x - b.x, p.y - 8 - b.y) < 22); if (q) { J.bonus = null; sfx('crown'); if (q.lives < 3) { q.lives++; q.note = 'x' + q.lives; say(`${q.name} pegou mais um balão!`); } toPhone(q, { t: 'buzz', ms: 80 }); } else if (b.y < 40) J.bonus = null; }
    const r = vivos(); if (r.length <= 1) return J.finish(r[0] || null); if (J.t > this.TEMPO) J.finish(r.sort((a, b) => b.lives - a.lives || b.furou - a.furou)[0]);
  },
  // A mira ajuda um pouco: quase na direção de um balão, o dardo vai nele.
  alvo(p) { let m = null, melhor = .2; for (const q of vivos()) if (q !== p && q.safe <= 0) for (const [a, b] of BALAO.ONDE.slice(0, q.lives)) { const dx = q.x + a - p.x, dy = q.y + b - p.y + 6, d = Math.hypot(dx, dy); if (d > 165) continue; const e = Math.abs(Math.atan2(p.fx * dy - p.fy * dx, p.fx * dx + p.fy * dy)); if (e < melhor) { melhor = e; m = [dx / d, dy / d, q.x + a, q.y + b]; } } return m; },
  atira(J, p) { p.wantDash = p.jBuf = 0; p.cool = this.ESPERA; p.safe = 0; const m = this.alvo(p), l = Math.hypot(p.fx, p.fy) || 1, x = m ? m[0] : p.fx / l, y = m ? m[1] : p.fy / l; J.dardos.push({ x: p.x + x * 12, y: p.y - 6 + y * 12, vx: x * this.TIRO, vy: y * this.TIRO, t: 0, by: p }); p.vx -= x * 28; p.vy -= y * 20; sfx('throw'); },
  fura(J, q, by, [a, b]) {
    sfx('hit'); sfx('coin'); shake = 3; puff(q.x + a, q.y + b, 14, COLORS[q.skin].c); by.furou++; toPhone(by, { t: 'buzz', ms: 50 });
    if (q.lives <= 1) { J.caindo.push({ p: q, x: q.x, y: q.y, vy: -90, a: 0 }); return J.kill(q, 'ficou sem balão', by); } q.lives--; q.note = 'x' + q.lives; q.safe = 1.1; q.vy = 40; toPhone(q, { t: 'buzz', ms: [60, 40, 120] }); say(`${by.name} furou um balão de ${q.name}!`);
  },
  bot(J, p) {
    const b = J.bonus; if (b && p.lives < 3 && Math.hypot(b.x - p.x, b.y - p.y) < 150) { const l = Math.hypot(b.x - p.x, b.y - p.y) || 1; p.ix = (b.x - p.x) / l; p.iy = (b.y - p.y) / l; return; }
    if (!p.goal || !p.goal.alive || p.goalT < clock) { p.goal = perto(p, vivos().filter((q) => q !== p).sort(() => Math.random() - .5).slice(0, 3)); p.goalT = clock + 2 + Math.random() * 2; } const q = p.goal; if (!q) return;
    const dx = q.x - p.x, dy = q.y - 34 - p.y, d = Math.hypot(dx, dy) || 1, giro = Math.sin(clock * 1.3 + p.num * 2) * .7;
    if (d < 105 || (p.cool > .12 && d < 150)) { p.ix = -dx / d * .5 + giro; p.iy = -dy / d * .5 - .2 + Math.cos(clock * 1.7 + p.num) * .5; } else { p.ix = dx / d; p.iy = dy / d; if (d < 150 && Math.random() < .28) { const a = (Math.random() - .5) * .9; [p.ix, p.iy] = [p.ix * Math.cos(a) - p.iy * Math.sin(a), p.ix * Math.sin(a) + p.iy * Math.cos(a)]; p.wantDash = .1; } } const l = Math.hypot(p.ix, p.iy); if (l > 1) { p.ix /= l; p.iy /= l; }
  },
  pinta(J) {
    g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0); palco(J, this.CHAO);
    if (J.t > 40) { g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < 12; i++) g.fillRect(((i * 47 + J.t * 60 * Math.sign(Math.sin(J.t * .7))) % 520 + 520) % 520 - 20 | 0, 50 + i * 41 % 170, 18, 1); }
    for (const [x, y, n] of J.blocos) { g.fillStyle = '#1d1430'; g.fillRect(x - 1, y - 1, n * 16 + 2, 18); for (let i = 0; i < n; i++) g.drawImage(J.tile.top[i % 3], x + i * 16, y); }
    if (J.bonus) { const b = J.bonus; g.fillStyle = 'rgba(255,210,63,.3)'; g.beginPath(); g.arc(b.x, b.y, 17 + Math.sin(clock * 6) * 2, 0, 7); g.fill(); BALAO.um(g, b.x, b.y, { c: '#ffd23f', d: '#e8951f' }, 1.2); letreiro('+1', b.x, b.y + 4, '#ffffff', 8); }
    for (const p of vivos()) {
      const n = Math.min(3, p.lives); if (phase === 'play') { const m = this.alvo(p), l = Math.hypot(p.fx, p.fy) || 1, x = m ? m[0] : p.fx / l, y = m ? m[1] : p.fy / l, on = p.cool <= 0; g.fillStyle = on ? COLORS[p.skin].c : 'rgba(255,255,255,.35)'; for (let i = 0; i < 4; i++) { const X = Math.round(p.x + x * (22 + i * 9)), Y = Math.round(p.y - 6 + y * (22 + i * 9)); if (on) { g.fillStyle = '#1d1430'; g.fillRect(X - 2, Y - 2, 5, 5); g.fillStyle = COLORS[p.skin].c; } g.fillRect(X - 1, Y - 1, 3, 3); } }
      if (!(p.safe > 0 && Math.floor(clock * 12) % 2)) BALAO.gente(g, p.skin, p.x, p.y, n, spriteOf(p), COLORS[p.skin]);
    }
    for (const c of J.caindo) { g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.drawImage(spriteOf(c.p), -17, -20); g.restore(); } for (const d of J.dardos) BALAO.dardo(g, d.x, d.y, d.vx, d.vy, COLORS[d.by.skin].c); g.restore();
  },
  regra: { dura: 4.4, topo: true, golpe: 'ATIRA', acao: 'para onde você aponta', seta: 'voa e mira', dicas: ['O dardo vai para o lado que você está indo', 'Com menos balões você fica mais pesado', 'O balão dourado devolve um dos seus', 'Sem balão nenhum, já era'], cena(t) {
    const g = D.g, x = vai(t, .2, 1, 24, 38), y = 60 + Math.sin(t * 3) * 2, q = 64 + Math.sin(t * 3 + 2) * 2 + (t > 3.4 ? (t - 3.4) ** 2 * 90 : 0), n = t < 1.6 ? 2 : t < 3.2 ? 1 : 0, sp = (k) => makeSprite(...D.quem[k], k === 'rival', 0); D.chao();
    BALAO.gente(g, 1, x, y, 3, sp('eu'), COLORS[1]); BALAO.gente(g, 0, 118, q, n, sp('rival'), COLORS[0]); for (const a of [1.2, 2.8]) if (durante(t, a, a + .4)) BALAO.dardo(g, vai(t, a, a + .4, x + 14, a < 2 ? 105 : 118), vai(t, a, a + .4, y - 8, a < 2 ? q - 36 : q - 45), 80, a < 2 ? -22 : -30, COLORS[1].c);
    D.bum(105, q - 36, (t - 1.6) / .3); if (t < 3.6) D.bum(118, q - 45, (t - 3.2) / .3); D.aperta('setas', durante(t, .2, 1)); D.aperta('acao', durante(t, 1.1, 1.4) || durante(t, 2.7, 3));
  } },
});

// ---------- ROUBA-MONTE ----------
const MONTE = {
  BOM: [['nota', 1, 6], ['maco', 2, 3], ['ouro', 3, 1.4]], RUIM: ['bomba', 'botijao'], im: {},
  arte(k) {
    if (this.im[k]) return this.im[k]; if (k === 'botijao') return this.im[k] = REI.gas; const P = { k: '#1d1430', g: '#4fae5c', G: '#8fe08a', d: '#2f7d42', y: '#ffd23f', o: '#e8951f', w: '#fff3df', b: '#34305a', B: '#5a5490', r: '#ff5a4e' };
    return this.im[k] = pixels({
      nota: ['kkkkkkkkkkkkkkkkkk', 'kGGGGGGGGGGGGGGGGk', 'kGggggggkkggggggGk', 'kGgdggkwwwwkggdgGk', 'kGggggkwddwkggggGk', 'kGggggkwddwkggggGk', 'kGgdggkwwwwkggdgGk', 'kGggggggkkggggggGk', 'kGGGGGGGGGGGGGGGGk', 'kkkkkkkkkkkkkkkkkk'],
      maco: ['..kkkkkkkkkkkkkk..', '.kGGGGGyyyyGGGGGk.', 'kGggggGyyyyGggggGk', 'kGggggGyyyyGggggGk', 'kGGGGGGyyyyGGGGGGk', 'kddddddooooddddddk', 'kGGGGGGyyyyGGGGGGk', 'kddddddooooddddddk', 'kGGGGGGyyyyGGGGGGk', 'kddddddooooddddddk', '.kkkkkkkkkkkkkkkk.'],
      ouro: ['.....kkkkkkkk.....', '....kwwwyyyyyk....', '...kwyyyyyyyyyk...', '...kyyyyyyyyyok...', '..kooooooooooook..', '.kkkkkkkkkkkkkkkk.', 'kwwwyyyykkwwwyyyyk', 'kwyyyyyokkwyyyyyok', 'kyyyyyyokkyyyyyyok', 'koooooookkoooooook', '.kkkkkkk..kkkkkkk.'],
      bomba: ['.........kkk....', '........kwwkrr..', '.......kwk.kryr.', '......kkkk..rr..', '....kkbbbbkk....', '...kbbbbbbbbk...', '..kbBBbbbbbbbk..', '..kbBBbbbbbbbk..', '.kbBBbbbbbbbbbk.', '.kbbbbbbbbbbbbk.', '.kbbbbbbbbbbbbk.', '..kbbbbbbbbbbk..', '..kbbbbbbbbbbk..', '...kbbbbbbbbk...', '....kkbbbbkk....', '......kkkk......'],
    }[k], P);
  },
  poe(g, k, x, y, z) { const im = this.arte(k); if (k === 'botijao') z *= .95; const w = im.width * z, h = im.height * z; g.drawImage(im, Math.round(x - w / 2), Math.round(y - h / 2), w, h); },
  // Braço de borracha até o monte.
  braco(g, x0, y0, x, y, c) { for (const [q, w] of [['#1d1430', 9], [c, 5]]) { g.strokeStyle = q; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); } g.lineWidth = 1; bolota(g, '#1d1430', x, y, 8); bolota(g, '#fff3df', x, y, 6); },
  gesso(g, x, y, k = 1) { const R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(Math.round(x + a * k), Math.round(y + b * k), w * k, h * k); }; R('#1d1430', -1, -1, 11, 8); R('#ffffff', 0, 0, 9, 6); R('#cfd6e6', 0, 4, 9, 2); R('#ff5a4e', 3, 1, 3, 1); R('#ff5a4e', 4, 0, 1, 3); },
};
PROVAS.push({
  id: 'monte', long: true, larga: true, clock: true, so: 'botao', golpe: 'PEGA', botao: 'PEGA', name: 'ROUBA-MONTE', tip: 'Apareceu dinheiro? Pega! Se for bomba, não encosta!', maps: [ARENA_RETA],
  TEMPO: 55, META: 12, JANELA: .1, GESSO: 2.7, PE: 236, MX: 240, MY: 104, // JANELA: espera o toque de quem está com o Wi-Fi mais lento
  init(J) { const v = players.slice().sort(() => Math.random() - .5); v.forEach((p, i) => Object.assign(p, { x: Math.round(480 * (i + .5) / v.length), y: this.PE - 16, note: '0', stun: 0, mao: 0, toque: null })); J.monte = { faz: 'espera', t: 0, dura: 1.2, item: null, ruins: 0, vez: 0 }; },
  sorteia(J) {
    const M = J.monte, ruim = M.vez++ > 0 && M.ruins < 2 && Math.random() < .4; M.ruins = ruim ? M.ruins + 1 : 0; let k, vale = 0; if (ruim) k = MONTE.RUIM[Math.random() * 2 | 0]; else { let r = Math.random() * 10.4; [k, vale] = MONTE.BOM.find((q) => (r -= q[2]) < 0) || MONTE.BOM[0]; }
    if (J.t > this.TEMPO - 15) vale *= 2; M.item = { k, vale, ruim }; M.faz = 'item'; M.t = 0; M.dura = ruim ? 1 + Math.random() * .7 : 2.4; M.quem = null; sfx('roda'); for (const p of players) { p.toque = null; if (p.bot) p.reage = ruim ? (Math.random() < .13 ? .3 + Math.random() * .3 : 99) : .3 + Math.random() * .38; }
  },
  passo(J, dt) {
    const M = J.monte; for (const p of players) { p.mao -= dt; p.stun -= dt; } if (phase !== 'play') return; relogio(this.TEMPO - J.t); M.t += dt;
    if (!players.some((p) => p.online)) return J.finish(null);
    if (M.faz === 'espera' && M.t > M.dura) this.sorteia(J);
    for (const p of players) {
      if (p.bot && M.faz === 'item' && p.stun <= 0 && p.toque === null && M.t > p.reage) p.wantDash = .1; if (p.bot && M.faz === 'espera' && Math.random() < dt * .025) p.wantDash = .1;
      if (p.bot && M.faz === 'fim' && M.quem && p.toque === null && p.stun <= 0 && M.levou + M.t > p.reage) p.wantDash = .1;
      const bateu = p.wantDash > 0 || p.jBuf > 0; p.wantDash = p.jBuf = 0; if (!bateu || !p.online || p.stun > 0) continue;
      if (M.faz === 'item' && p.toque === null) { p.toque = M.t - Math.min(.12, p.lag || 0); if (!M.quem) { M.quem = p; M.fecha = M.t + this.JANELA; } }
      else if (M.faz === 'fim' && M.quem && M.t < .35 && p.toque === null) { p.toque = 99; p.mao = .5; sfx('tick'); } // chegou tarde: o braço vai igual, para todo mundo ver quem tentou
      else if (M.faz === 'espera' && M.t > .15) { p.stun = .8; p.mao = .4; sfx('tick'); p.note = `${p.pts}`; toPhone(p, { t: 'buzz', ms: 60 }); say(`${p.name} foi com muita sede ao pote`); }
    }
    if (M.faz === 'item' && M.quem && M.t >= M.fecha) this.pega(J, players.filter((p) => p.toque !== null).sort((a, b) => a.toque - b.toque)[0]);
    else if (M.faz === 'item' && !M.quem && M.t > M.dura) this.passa(J, M.item.ruim ? .5 : .4);
    else if (M.faz === 'fim' && M.t > M.dura) { M.faz = 'espera'; M.t = 0; M.item = null; M.dura = (.45 + Math.random() * 1.5) * (1 - J.t / 160); }
    if (phase === 'play' && J.t > this.TEMPO && M.faz !== 'item') J.finish(maisPontos()[0]);
  },
  passa(J, d) { const M = J.monte; M.faz = 'fim'; M.t = 0; M.dura = d; },
  pega(J, p) {
    const M = J.monte, I = M.item; M.quem = p; M.levou = M.t; for (const q of players) if (q.toque !== null) q.mao = .55; this.passa(J, .75);
    if (I.ruim) { p.stun = this.GESSO; shake = 7; sfx('boom'); puff(this.MX, this.MY, 26, '#ffb02e'); puff(p.x, p.y - 10, 12, '#fff3df'); say(`${p.name} pegou a bomba e quebrou o braço!`); marca(p, 'quedas'); toPhone(p, { t: 'buzz', ms: [120, 40, 300] }); return; }
    p.pts += I.vale; p.note = String(p.pts); sfx(I.vale > 1 ? 'crown' : 'coin'); puff(p.x, p.y - 20, 10, '#ffd23f'); toPhone(p, { t: 'buzz', ms: 50 }); if (p.pts >= this.META) J.finish(p);
  },
  pinta(J) {
    const M = J.monte, I = M.item, X = this.MX, Y = this.MY, R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(X + a, Y + b, w, h); }, fim = M.faz === 'fim'; g.save(); if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), 0); palco(J, this.PE);
    bolota(g, 'rgba(255,243,223,.12)', X, Y, 78, 62); R('#1d1430', -57, 33, 114, 16); R('#a4623a', -55, 35, 110, 12); R('#c98352', -55, 35, 110, 3); for (const a of [-44, 36]) { R('#1d1430', a, 48, 9, 86); R('#7a4a28', a + 2, 48, 5, 84); }
    if (I && (!fim || M.t < .55)) {
      const nasce = Math.min(1, M.t / .09), pego = fim && M.quem, k = pego ? Math.max(0, M.t - .15) / .4 : 0, x = pego && !I.ruim ? X + (M.quem.x - X) * k : X, y = pego && !I.ruim ? Y + (M.quem.y - 20 - Y) * k : Y;
      if (!fim) { bolota(g, I.ruim ? 'rgba(255,90,78,.35)' : 'rgba(125,255,138,.3)', X, Y, 46); letreiro(I.ruim ? 'NÃO ENCOSTA!' : `VALE ${I.vale}`, X, Y - 47, I.ruim ? '#ff5a4e' : '#7dff8a', 8); }
      if (!fim || (pego && !I.ruim)) MONTE.poe(g, I.k, x, y + (I.ruim ? Math.sin(clock * 40) : 0), 4 * (fim ? 1 - k * .6 : .4 + nasce * .6)); if (pego && I.ruim) { D.g = g; for (const q of [0, .15]) { g.save(); g.translate(X, Y); g.scale(3, 3); D.bum(0, 0, (M.t - q) / .4); g.restore(); } }
    } else if (M.faz === 'espera' && phase === 'play') letreiro('.'.repeat(1 + Math.floor(M.t * 4) % 3), X, Y + 6, '#cfc4e2');
    if (phase === 'play' && J.t > this.TEMPO - 15) letreiro('VALE DOBRADO!', X, 52, Math.floor(clock * 4) % 2 ? '#ffd23f' : '#ffffff', 8);
    for (const p of players) {
      const quebrou = p.stun > .8 || (p.stun > 0 && p.gesso), c = COLORS[p.skin].c, y = this.PE; p.gesso = quebrou; g.globalAlpha = p.online ? 1 : .35;
      if (p.mao > 0) { const k = Math.min(1, p.mao / .4); if (k > .05) MONTE.braco(g, p.x, y - 24, p.x + (X - p.x) * k, y - 24 + (Y + 14 - y + 24) * k, c); }
      g.drawImage(makeSprite(p.fant, p.skin, p.x > X, 0), p.x - 34, y - 58 + (p.stun > 0 ? 2 : Math.round(Math.sin(clock * 5 + p.skin)) ), 68, 62);
      if (quebrou) { MONTE.gesso(g, p.x - 9, y - 21, 2); for (let i = 0; i < 3; i++) { const a = clock * 5 + i * 2.1; g.fillStyle = '#1d1430'; g.fillRect(p.x + Math.cos(a) * 22 - 3 | 0, y - 62 + Math.sin(a) * 5 - 3 | 0, 6, 6); g.fillStyle = '#ffd23f'; g.fillRect(p.x + Math.cos(a) * 22 - 2 | 0, y - 62 + Math.sin(a) * 5 - 2 | 0, 4, 4); } } else if (p.stun > 0) letreiro('CALMA!', p.x, y - 62, '#ff9d94', 8);
      g.globalAlpha = 1;
    }
    g.restore();
  },
  regra: { dura: 5, golpe: 'PEGA', acao: 'quem aperta primeiro leva', so: 'botao', dicas: ['Primeiro a 12 pontos, ou quem tiver mais no fim', 'Pegou a bomba? Braço engessado e fora por um tempo', 'Apertar antes da hora também atrapalha', 'Nos últimos 15 segundos tudo vale o dobro'], cena(t) {
    const g = D.g, b = t > 2.4; D.chao(); g.fillStyle = '#1d1430'; g.fillRect(57, 41, 46, 8); g.fillStyle = '#c98352'; g.fillRect(58, 42, 44, 6);
    const eu = durante(t, 1, 1.5), ele = durante(t, 3.1, 3.4); if (eu) MONTE.braco(g, 26, CHAO - 12, vai(t, 1, 1.5, 78, 30), vai(t, 1, 1.5, 28, CHAO - 16), COLORS[1].c); if (ele) MONTE.braco(g, 134, CHAO - 12, 84, 30, COLORS[0].c);
    D.boneco('eu', 24, CHAO); D.boneco('rival', 136, CHAO, { esq: true }); if (durante(t, .5, 1.5)) MONTE.poe(g, 'nota', eu ? vai(t, 1, 1.5, 80, 30) : 80, eu ? vai(t, 1, 1.5, 26, CHAO - 18) : 26, 1.6); if (durante(t, 2.5, 3.3)) MONTE.poe(g, 'bomba', 80, 26, 1.6);
    if (durante(t, 1.5, 2.4)) D.texto('+1', 24, 34, '#7dff8a'); if (b) D.texto('NÃO!', 24, 34, '#ff5a4e'); D.bum(80, 26, (t - 3.3) / .5); if (t > 3.4) { MONTE.gesso(g, 131, CHAO - 11); D.texto('AI!', 136, 34, '#ff5a4e'); } D.aperta('acao', durante(t, .9, 1.2));
  } },
});
