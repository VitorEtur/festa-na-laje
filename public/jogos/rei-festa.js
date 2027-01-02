'use strict';
// Provas da leva 0.25: Pinta a Laje, Parou o Baile, Guerra de Pipa e Golzinho.
// Mapa de 30x17 casas (480x270) a partir das linhas que têm alguma coisa.
const telao = (linhas) => ({ linhas: Array.from({ length: 17 }, (_, i) => linhas[i] || '.'.repeat(30)) });
const maisPontos = () => players.slice().sort((a, b) => b.pts - a.pts);

// ---------- PINTA A LAJE ----------
PROVAS.push({
  id: 'pinta', long: true, name: 'PINTA A LAJE', tip: 'Pise para pintar. Quem tiver mais chão da sua cor ganha!', respawn: 1, clock: true, maps: arena,
  TEMPO: 40, LATA: 6, RAIO: 46, // duração / de quanto em quanto tempo cai uma lata / alcance do balde
  init(J) { J.tinta = new Map(); J.lata = null; this.falta = 4; J.novas = []; },
  cor(J, p, c, r) {
    c = (c + J.cols) % J.cols; const k = r * J.cols + c, q = J.tinta.get(k); if (q && q.p === p) return false;
    if (q) { q.p.pts--; q.p.note = String(q.p.pts); }
    J.tinta.set(k, { p, c, r, t: clock }); p.pts++; p.note = String(p.pts); return true;
  },
  landed(J, p, c, r) { if (J.cell(c, r) !== 'B' && Math.floor(p.x / 16) === c && this.cor(J, p, c, r) && Math.random() < .5) parts.push({ x: p.x, y: p.y + 5, vx: (Math.random() - .5) * 50, vy: -50, g: 260, life: .3, color: COLORS[p.skin].c }); },
  // Balde: pinta todo chão em volta de uma vez.
  balde(J, p, x, y, raio) {
    for (let r = 1; r < J.grid.length; r++) for (let c = 0; c < J.cols; c++) if ('#='.includes(J.grid[r][c]) && J.cell(c, r - 1) !== '#' && Math.hypot(c * 16 + 8 - x, r * 16 - y) < raio) this.cor(J, p, c, r);
    puff(x, y, 26, COLORS[p.skin].c); shake = 4; sfx('boom');
  },
  stomped(J, up, down) { down.stun = .8; this.balde(J, up, down.x, down.y + 6, 30); say(`${up.name} esborrachou ${down.name}!`); },
  step(J, dt) {
    relogio(this.TEMPO - J.t);
    if (!J.lata && (this.falta -= dt) <= 0) { const s = J.spots[Math.random() * J.spots.length | 0]; J.lata = { x: s.x, y: -8, chao: s.y }; this.falta = this.LATA; sfx('tick'); }
    const L = J.lata;
    if (L) {
      L.y = Math.min(L.chao, L.y + 95 * dt); const p = vivos().find((q) => Math.abs(q.x - L.x) < 12 && Math.abs(q.y - L.y) < 13);
      if (p) { J.lata = null; this.balde(J, p, L.x, L.y + 6, this.RAIO); say(`${p.name} estourou a lata de tinta!`); toPhone(p, { t: 'buzz', ms: 80 }); }
    }
    if (J.t < this.TEMPO) return;
    const s = maisPontos(); if (s[0].pts > s[1].pts || J.t > this.TEMPO + 15) J.finish(s[0]); else say('Empate! O próximo pedaço decide');
  },
  under(J) {
    for (const { p, c, r, t } of J.tinta.values()) {
      const x = c * 16, y = r * 16, q = COLORS[p.skin], novo = clock - t < .15;
      g.fillStyle = q.c; g.fillRect(x, y - 1, 16, 5); g.fillStyle = q.d; for (const [a, h] of [[(c * 5) % 6, 3], [7 + (c * 3 + r) % 6, 2]]) g.fillRect(x + a, y + 4, 2, h);
      g.fillStyle = novo ? '#ffffff' : 'rgba(255,255,255,.45)'; g.fillRect(x, y - 1, 16, novo ? 3 : 1);
    }
  },
  desenhaLata(x, y) {
    if (!this.arte) this.arte = pixels(['..kkkkkkk..', '.kwwwwwwwk.', 'kkrryyccbkk', 'kskkkkkkksk', 'ksrssssssdk', 'ksrsyssssdk', 'kssrsyscsdk', 'ksssssscsdk', 'kssssssssdk', '.kkkkkkkkk.'], { k: '#1d1430', w: '#ffffff', s: '#e4ecf7', d: '#a9b4cc', r: '#ff5a4e', y: '#ffd23f', c: '#3fa7ff', b: '#58d05a' });
    REI.img(this.arte, x, y);
  },
  over(J) { if (J.lata) { g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.arc(J.lata.x, J.lata.y + 1, 11 + Math.sin(clock * 6) * 2, 0, 7); g.fill(); this.desenhaLata(J.lata.x, J.lata.y + 1); } },
  bot(J, p) {
    const L = J.lata; if (L && Math.hypot(L.x - p.x, L.chao - p.y) < 90) { p.goal = null; return J.goTo(p, L.x, L.chao); }
    const dele = (s) => { const q = J.tinta.get((s.r + 1) * J.cols + s.c); return q && q.p === p; };
    if (!p.goal || dele(p.goal) || p.goalT < clock) { const v = J.spots.filter((s) => !dele(s)); p.goal = v.length ? perto(p, v.sort(() => Math.random() - .5).slice(0, 9)) : J.spots[0]; p.goalT = clock + 3; }
    J.goTo(p, p.goal.x, p.goal.y); J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .05);
  },
  speed(J, p) { return p.bot ? .85 : 1; },
});

// ---------- PAROU O BAILE ----------
// Sobe em zigue-zague: chão, dois andares e o palco do DJ lá em cima.
const BAILE = {
  mapas: [
    { 4: '##########################....', 6: '..........................===.', 8: '....##########################', 10: '.===..........................', 11: '...........#.......#..........', 12: '##########################....', 14: '..........................===.', 15: '.............#.......#........', 16: '##############################' },
    { 4: '##########################....', 6: '..........................===.', 7: '............##.....#..........', 8: '....##########################', 10: '.===..........................', 11: '.......##.....................', 12: '##########################....', 14: '..........................===.', 15: '..........#......##...........', 16: '##############################' },
    { 4: '##########################....', 6: '..........................===.', 7: '........#........#............', 8: '....##########################', 10: '.===..........................', 12: '##########################....', 14: '..........................===.', 15: '...........##......#..........', 16: '##############################' },
  ],
  andar: (y) => (y > 194 ? 0 : y > 130 ? 1 : y > 66 ? 2 : 3),
  volta: [[20, 250], [446, 186], [36, 122], [446, 58]], // começo de cada andar
  quanto(p) { const a = this.andar(p.y); return a * 480 + (a % 2 ? 480 - p.x : p.x); },
};
PROVAS.push({
  id: 'baile', long: true, larga: true, walls: true, name: 'PAROU O BAILE', tip: 'Ande com a música. Parou, congela! Chegue no DJ primeiro', clock: true, maps: () => telao(BAILE.mapas[Math.random() * 3 | 0]),
  TEMPO: 80, CHEGADA: 54, AVISO: .5, // o som some / tempo para frear antes de o DJ olhar
  init(J) { const v = players.slice().sort(() => Math.random() - .5); v.forEach((p, i) => { p.x = 18 + i * 13; p.y = 250; p.fx = 1; p.voa = 0; p.reage = 0; }); J.som = { faz: 'toca', t: 2.6 }; },
  step(J, dt) {
    relogio(this.TEMPO - J.t); const S = J.som;
    if ((S.t -= dt) <= 0) {
      if (S.faz === 'toca') { S.faz = 'aviso'; S.t = this.AVISO; sfx('dash'); for (const p of players) { p.reage = Math.random() < .13 ? .75 : Math.random() * .3; toPhone(p, { t: 'buzz', ms: 60 }); } }
      else if (S.faz === 'aviso') { S.faz = 'parou'; S.t = 1 + Math.random() * 1.1; sfx('crack'); for (const p of vivos()) p.voa = p.grounded ? 0 : 9; }
      else { S.faz = 'toca'; S.t = Math.max(1, 1.5 + Math.random() * 2.4 - J.t * .012); sfx('go'); }
    }
    MUSICA.quieta = S.faz !== 'toca';
  },
  after(J, dt) {
    for (const p of vivos()) {
      if (J.som.faz === 'parou') {
        // Quem já estava no ar pode terminar o pulo e pousar.
        if (p.voa > 1 && p.grounded) p.voa = .18; else if (p.voa > 0 && p.voa <= 1) p.voa -= dt;
        if (p.voa <= 0 && (Math.abs(p.vx) > 18 || p.vy < -60)) this.pego(J, p);
      }
      if (phase === 'play' && BAILE.andar(p.y) === 3 && p.grounded && p.x < this.CHEGADA) return J.finish(p);
    }
    if (J.t > this.TEMPO) J.finish(players.slice().sort((a, b) => BAILE.quanto(b) - BAILE.quanto(a))[0]);
  },
  pego(J, p) {
    puff(p.x, p.y, 16, '#ff5a4e'); const by = p.hitT > 0 && p.hitBy !== p ? p.hitBy : null, [x, y] = BAILE.volta[BAILE.andar(p.y)];
    say(by ? `${by.name} fez ${p.name} se mexer!` : `${p.name} se mexeu!`); if (by) by.abates = (by.abates || 0) + 1;
    J.body(p); p.x = x; p.y = y; p.voa = .3; p.safe = 1; sfx('fall'); shake = 2; toPhone(p, { t: 'buzz', ms: [60, 40, 160] });
  },
  // Som, DJ e pista. olha: 0 de costas, tocando; 1 virado para a turma.
  dj(g, x, y, olha, k = 1) {
    for (const s of [-1, 1]) { const b = !olha && Math.floor(clock * 4) % 2, X = x + s * 19 * k - 7 * k; g.fillStyle = '#1d1430'; g.fillRect(X - 1, y - 24 * k - 1, 14 * k + 2, 24 * k + 1); g.fillStyle = '#3a3158'; g.fillRect(X, y - 24 * k, 14 * k, 24 * k); for (const h of [18, 7]) { g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(X + 7 * k, y - h * k, (4 + b) * k, 0, 7); g.fill(); g.fillStyle = '#1d1430'; g.beginPath(); g.arc(X + 7 * k, y - h * k, 2 * k, 0, 7); g.fill(); } }
    const pula = olha ? 0 : Math.floor(clock * 4) % 2; g.drawImage(makeSprite(1, olha ? 0 : 4, false, 0, !olha), x - 17, y - 29 - pula); g.fillStyle = '#1d1430'; g.fillRect(x - 11, y - 7, 22, 7); g.fillStyle = olha ? '#ff5a4e' : '#4fe3dc'; g.fillRect(x - 10, y - 6, 20, 2);
  },
  under(J) {
    const S = J.som, par = S.faz === 'parou', av = S.faz === 'aviso'; this.dj(g, 28, 64, par || (av && S.t < .15));
    if (!par && !av) { g.font = '8px Pixel, monospace'; for (let i = 0; i < 3; i++) { const k = (clock * .6 + i / 3) % 1; g.globalAlpha = 1 - k; g.fillStyle = COLORS[(i * 3 + 1) % 8].c; g.fillRect(58 + i * 12 + Math.sin(k * 6) * 3, 56 - k * 12, 3, 3); g.fillRect(60 + i * 12 + Math.sin(k * 6) * 3, 50 - k * 12, 1, 7); } g.globalAlpha = 1; }
  },
  over(J) {
    const S = J.som; if (phase !== 'play') return;
    const par = S.faz === 'parou', q = par ? '#ff5a4e' : S.faz === 'aviso' ? '#ffd23f' : '#58d05a';
    g.fillStyle = q; for (const r of [[0, 27, 480, 4], [0, 266, 480, 4], [0, 27, 4, 243], [476, 27, 4, 243]]) g.fillRect(...r);
    if (par) { g.fillStyle = 'rgba(255,60,60,.13)'; g.fillRect(0, 26, 480, 244); }
    const t = par ? 'PAROU!' : S.faz === 'aviso' ? 'FREIA!' : 'ANDA!'; g.font = '16px Pixel, monospace'; g.textAlign = 'center'; g.fillStyle = '#1d1430'; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) g.fillText(t, 240 + a, 173 + b); g.fillStyle = q; g.fillText(t, 240, 173);
  },
  bot(J, p) {
    const S = J.som; if (S.faz !== 'toca' && (S.faz === 'parou' ? S.t > 0 && p.reage < .6 : this.AVISO - S.t > p.reage)) { p.ix = 0; p.jBuf = 0; return; }
    if (S.faz === 'parou') p.reage -= .12;
    J.goTo(p, 30, 58); J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .03);
  },
  speed(J, p) { return p.bot ? .9 : 1; },
});

// ---------- GOLZINHO ----------
const GOL = {
  mapas: [
    { 5: '...........========...........', 9: '....=====............=====....', 10: '##..........................##', 14: '##############################', 15: '##############################', 16: '##############################' },
    { 6: '......====..........====......', 10: '##.........========.........##', 14: '##############################', 15: '##############################', 16: '##############################' },
    { 7: '.............####.............', 10: '##....====..........====....##', 13: '.............####.............', 14: '##############################', 15: '##############################', 16: '##############################' },
  ],
  bola() { return this.arte || (this.arte = pixels(['....kkkkk....', '..kkwwwwwkk..', '.kwwwkkwwwwk.', '.kwwkkkkwwwk.', 'kwwwkkkkwwkkk', 'kwwwwkkwwwkkk', 'kkwwwwwwwwwkk', 'kkkwwwwwwwwwk', 'kkkwwwkkwwwwk', '.kwwwkkkkwwk.', '.kswwkkkkwsk.', '..kksswwskk..', '....kkkkk....'], { k: '#1d1430', w: '#ffffff', s: '#c3cbe0' })); },
  // Trave e rede. lado: -1 esquerda, 1 direita.
  trave(g, x, y, lado) { const w = 28; g.fillStyle = 'rgba(255,255,255,.4)'; for (let i = 0; i < w; i += 5) g.fillRect(lado < 0 ? x + i : x - i - 1, y - 47, 1, 47); for (let i = 0; i < 48; i += 5) g.fillRect(lado < 0 ? x : x - w, y - 47 + i, w, 1); g.fillStyle = '#1d1430'; g.fillRect(lado < 0 ? x + w - 1 : x - w - 4, y - 48, 5, 48); g.fillStyle = '#ffffff'; g.fillRect(lado < 0 ? x + w : x - w - 3, y - 48, 3, 48); },
};
PROVAS.push({
  id: 'gol', long: true, larga: true, walls: true, name: 'GOLZINHO', tip: 'Cada um por si! O gol é de quem tocou por último', clock: true, golpe: 'CHUTA', maps: () => telao(GOL.mapas[Math.random() * 3 | 0]),
  TEMPO: 70, META: 3, DUAS: 28, // vale quem fizer 3 gols primeiro / quando entra a segunda bola
  init(J) { players.slice().sort(() => Math.random() - .5).forEach((p, i, v) => { p.x = 80 + 320 * (i + .5) / v.length; p.y = 218; p.fx = p.x < 240 ? 1 : -1; p.note = '0'; }); J.bolas = [this.nova(0)]; J.gol = 0; },
  nova(espera = .9) { return { x: 240, y: 44, vx: (Math.random() - .5) * 50, vy: 0, by: null, espera, gira: 0, solto: 0 }; },
  toca(p, b) { b.by = p; },
  act(J, p) {
    const b = perto(p, J.bolas.filter((q) => q.espera <= 0)); if (!b || p.cool > .45 || Math.abs(b.x - p.x) > 25 || Math.abs(b.y - p.y) > 25) return false;
    const x = Math.abs(p.ix) > .35 ? Math.sign(p.ix) : p.iy < -.5 ? 0 : p.fx, y = p.iy < -.5 ? -1 : p.iy > .5 ? .35 : -.34, l = Math.hypot(x, y);
    b.vx = x / l * 345; b.vy = y / l * 345; b.solto = .14; p.cool = .5; p.safe = 0; this.toca(p, b); sfx('stomp'); puff(b.x, b.y, 8, '#ffffff'); toPhone(p, { t: 'buzz', ms: 35 }); return true;
  },
  step(J, dt) {
    relogio(this.TEMPO - J.t); J.gol = Math.max(0, J.gol - dt);
    if (J.bolas.length < 2 && J.t > this.DUAS) { J.bolas.push(this.nova(.5)); say('Mais uma bola!'); sfx('go'); }
    for (const b of J.bolas) {
      if (b.espera > 0) { b.espera -= dt; continue; }
      for (let i = 0; i < 2; i++) this.bola(J, b, dt / 2);
      if (phase !== 'play') return;
      if ((b.x < 21 || b.x > 459) && b.y > 172 && b.y < 224) {
        const p = b.by, lado = b.x < 240 ? 28 : 452; Object.assign(b, this.nova()); J.gol = 1.1; shake = 6; for (let i = 0; i < 22; i++) parts.push({ x: lado, y: 200, vx: (240 - lado) * (.2 + Math.random() * .7), vy: -60 - Math.random() * 150, g: 300, life: .8, color: COLORS[i % 8].c });
        if (!p) { say('Gol de ninguém!'); sfx('tick'); continue; }
        p.pts++; p.fez = J.t; p.note = String(p.pts); sfx('win'); say(`GOOOL de ${p.name}!`); toPhone(p, { t: 'buzz', ms: [80, 40, 160] });
        if (p.pts >= this.META) return J.finish(p);
      }
    }
    if (J.t < this.TEMPO) return; const s = maisPontos(); if (s[0].pts > s[1].pts) J.finish(s[0]); else if (J.t > this.TEMPO + 20) J.finish(s[0].pts ? s.filter((p) => p.pts === s[0].pts).sort((a, b) => a.fez - b.fez)[0] : null); // quem chegou antes a esse placar else say('Empate! O próximo gol decide');
  },
  bola(J, b, dt) {
    const R = 6, duro = (x, y) => J.at(x, y) === '#'; b.solto -= dt; b.vy = Math.min(380, b.vy + 560 * dt); b.vx *= 1 - .25 * dt; b.gira += b.vx * dt / R;
    b.x += b.vx * dt; const e = b.x + Math.sign(b.vx) * R;
    if (duro(e, b.y - 3) || duro(e, b.y + 3)) { b.x = b.vx > 0 ? Math.floor(e / 16) * 16 - R - .01 : Math.floor(e / 16) * 16 + 16 + R + .01; if (Math.abs(b.vx) > 90) sfx('tick'); b.vx *= -.78; }
    const pe = b.y + R; b.y += b.vy * dt;
    if (b.vy < 0 && (duro(b.x - 3, b.y - R) || duro(b.x + 3, b.y - R))) { b.y = Math.floor((b.y - R) / 16) * 16 + 16 + R + .01; b.vy *= -.6; }
    else if (b.vy > 0) for (const x of [b.x - 3, b.x + 3]) {
      const r = Math.floor((b.y + R) / 16), ch = J.at(x, b.y + R); if (ch !== '#' && !(ch === '=' && pe <= r * 16 + .5)) continue;
      b.y = r * 16 - R - .01; b.vy = b.vy > 70 ? b.vy * -.7 : 0; b.vx *= b.vy ? .97 : 1 - 1.1 * dt; break;
    }
    if (b.y < 32) { b.y = 32; b.vy = Math.abs(b.vy) * .6; }
    if (b.solto > 0) return;
    for (const p of vivos()) {
      const dx = b.x - p.x, dy = b.y - (p.y - 3), d = Math.hypot(dx, dy) || 1; if (d > 15) continue;
      const nx = dx / d, ny = dy / d, v = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny; b.x = p.x + nx * 15.1; b.y = p.y - 3 + ny * 15.1; if (duro(b.x, b.y)) { b.y = p.y - 20; b.vy = -120; }
      if (v < 0) { b.vx -= 1.55 * v * nx; b.vy -= 1.55 * v * ny; if (p.dash > 0) { b.vx *= 1.25; b.vy -= 60; } this.toca(p, b); }
    }
  },
  under(J) { GOL.trave(g, 0, 224, -1); GOL.trave(g, 480, 224, 1); },
  over(J) {
    for (const b of J.bolas) {
      if (b.espera > 0) { if (Math.floor(clock * 10) % 2) continue; } else if (Math.hypot(b.vx, b.vy) > 230) { g.fillStyle = b.by ? COLORS[b.by.skin].c : '#ffffff'; for (let i = 1; i < 5; i++) { g.globalAlpha = .5 - i * .1; g.beginPath(); g.arc(b.x - b.vx * i * .016, b.y - b.vy * i * .016, 6 - i, 0, 7); g.fill(); } g.globalAlpha = 1; }
      if (b.by) { g.fillStyle = COLORS[b.by.skin].c; g.beginPath(); g.arc(b.x, b.y, 8, 0, 7); g.fill(); } J.spin(GOL.bola(), b.x, b.y, Math.round(b.gira * 1.3) / 1.3);
    }
    if (J.gol > 0 && phase === 'play') { g.font = '32px Pixel, monospace'; g.textAlign = 'center'; const y = 120 - Math.sin(Math.min(1, (1.1 - J.gol) * 5) * 1.6) * 14; g.fillStyle = '#1d1430'; for (const [a, b] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) g.fillText('GOL!', 240 + a, y + b); g.fillStyle = '#ffd23f'; g.fillText('GOL!', 240, y); }
  },
  bot(J, p) {
    const b = perto(p, J.bolas.filter((q) => q.espera <= 0)); if (!b) return J.goTo(p, 170 + p.skin * 20, 218);
    const alvo = p.skin % 2 ? 1 : -1, atras = b.x - alvo * 13, bom = (b.x - p.x) * alvo > -2; // cada robô prefere um gol
    J.goTo(p, atras, Math.min(218, b.y)); if (bom && Math.abs(b.x - p.x) < 22 && Math.abs(b.y - p.y) < 22 && Math.random() < .45) { p.ix = alvo; p.fx = alvo; p.iy = 0; p.wantDash = .1; } else if (!bom && p.grounded && Math.abs(b.x - p.x) < 30 && Math.random() < .3) J.press(p);
    J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .03);
  },
  speed(J, p) { return p.bot ? .85 : 1; },
});
