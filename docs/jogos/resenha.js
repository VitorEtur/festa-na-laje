'use strict';
// O que faz a galera pedir mais uma: fantasma, aposta de quem saiu, replay do lance final, prêmios e placar da resenha.

// Quem manda na sala liga e desliga cada um no celular. Fica guardado nesta TV.
const EXTRAS = {
  nomes: { fantasma: 'Fantasma', aposta: 'Aposta', roleta: 'Roleta', replay: 'Replay', premios: 'Prêmios', cenario: 'Home nova' }, fora: new Set(),
  on(k) { return !this.fora.has(k); },
  ler() { try { for (const k of JSON.parse(localStorage.getItem('extras')) || []) if (this.nomes[k]) this.fora.add(k); } catch {} },
  troca(k) { if (!this.nomes[k]) return; if (!this.fora.delete(k)) this.fora.add(k); try { localStorage.setItem('extras', JSON.stringify([...this.fora])); } catch {} },
  ui() { return Object.entries(this.nomes).map(([k, n]) => [k, n, this.on(k)]); },
};
const foraDeVez = (p) => !p.alive && !(p.back > 0) && !p.longe && p.online; // morreu e não volta mais nesta rodada
// Uma vida a mais nesta prova (carta da Fase Maluca ou prêmio da aposta). Devolve false onde não faz sentido.
function vidaExtra(p, m = REI.mode) {
  if (!cabeVida(m)) return false;
  if (m.lives) { p.lives++; p.note = 'x' + p.lives; } else { p.salva = true; p.note = '+1'; } return true;
}
const cabeVida = (m) => !!m.last && !m.respawn && !!(m.lives || !m.passo);

// ---------- fantasma ----------
// Quem morre cedo voa pela tela e solta casca de banana. Só nas provas de plataforma em que não se volta.
const FANTASMA = {
  ESPERA: 4, VEL: 150, DURA: 9, // segundos entre bananas / velocidade do voo / quanto a casca fica no chão
  cascas: [], im: null,
  pode(m) { return EXTRAS.on('fantasma') && this.cabe(m); },
  cabe(m) { return !!m && !m.passo && !m.dupla && !!(m.last || m.lives); },
  e(p) { return phase === 'play' && this.pode(REI.mode) && foraDeVez(p); },
  limpa() { this.cascas = []; for (const p of players) p.voo = null; },
  passo(J, dt) {
    if (!this.pode(J.mode)) return;
    for (const p of players) if (foraDeVez(p)) {
      if (!p.voo) { p.voo = { x: Math.max(20, Math.min(J.W - 20, p.x - J.camX || J.W / 2)), y: Math.max(50, Math.min(J.H - 60, p.y - J.cam)), t: 1.5 }; p.wantDash = p.jBuf = 0; refresh(); }
      const f = p.voo; f.t -= dt; p.wantDash -= dt; p.jBuf -= dt;
      if (p.bot && (p.think -= dt) <= 0) { p.think = .3; const a = perto({ x: f.x + J.camX, y: f.y + J.cam }, players.filter((q) => q.alive && !q.longe)); if (a) { const dx = a.x - J.camX + a.vx * .5 - f.x, dy = a.y - J.cam - 34 - f.y, l = Math.hypot(dx, dy) || 1; p.ix = dx / l * .7; p.iy = dy / l * .7; if (l < 26 && Math.random() < .3) p.wantDash = .1; } }
      f.x = Math.max(12, Math.min(J.W - 12, f.x + p.ix * this.VEL * dt)); f.y = Math.max(44, Math.min(J.H - 20, f.y + p.iy * this.VEL * dt)); if (Math.abs(p.ix) > .3) p.fx = Math.sign(p.ix);
      if ((p.wantDash > 0 || p.jBuf > 0) && f.t <= 0) { p.wantDash = p.jBuf = 0; f.t = this.ESPERA; this.cascas.push({ x: f.x + J.camX, y: f.y + J.cam, vy: 0, t: 0, by: p }); sfx('throw'); }
    }
    this.cascas = this.cascas.filter((c) => {
      c.t += dt; const chao = J.at(c.x, c.y + 4); if (!'#=B'.includes(chao) || c.vy < 0) { c.vy = Math.min(230, c.vy + 600 * dt); c.y += c.vy * dt; if ('#=B'.includes(J.at(c.x, c.y + 4))) { c.y = Math.floor((c.y + 4) / 16) * 16 - 4; c.vy = 0; } } else c.vy = 0;
      const p = players.find((q) => q.alive && !q.longe && q.safe <= 0 && q.stun <= 0 && Math.abs(q.x - c.x) < 9 && Math.abs(q.y + 3 - c.y) < 9);
      if (p) { p.stun = .55; p.dash = 0; p.vx = (Math.sign(p.vx) || p.fx) * 190; p.vy = -90; p.grounded = false; p.hitBy = c.by; p.hitT = 2; marca(c.by, 'banana'); sfx('fall'); say(`${p.name} escorregou na banana de ${c.by.name}!`); toPhone(p, { t: 'buzz', ms: [60, 30, 90] }); toPhone(c.by, { t: 'buzz', ms: 40 }); return false; }
      return c.t < this.DURA && c.y < J.cam + J.H + 20;
    });
  },
  pinta(J) {
    if (!this.im) this.im = pixels(['....kk....', '...kyok...', '...kyyk...', '.kkyyyykk.', 'kyykyykyyk', 'kykkyykkyk', '.k.kyyk.k.', '....kk....'], { k: '#1d1430', y: '#ffd23f', o: '#8a5a30' });
    for (const c of this.cascas) if (c.t < this.DURA - 1.5 || Math.floor(clock * 10) % 2) J.img(this.im, c.x, c.y);
    if (phase === 'play') for (const p of players) if (p.voo && foraDeVez(p)) { const x = Math.round(p.voo.x + J.camX), y = Math.round(p.voo.y + J.cam + Math.sin(clock * 4 + p.skin) * 3); g.globalAlpha = .5; g.drawImage(spriteOf(p), x - 17, y - 20); g.globalAlpha = 1; if (p.voo.t <= 0) J.img(this.im, x, y + 14); }
  },
};

// ---------- aposta ----------
// Nas provas em que o fantasma não cabe, quem saiu aposta em quem vence. Acertou: começa com uma vida a mais assim que der.
const APOSTA = {
  aberta(p) { const m = REI.mode; return EXTRAS.on('aposta') && phase === 'play' && !!m && !FANTASMA.pode(m) && !m.dupla && foraDeVez(p) && !p.palpite && vivos().length > 1; },
  ui(p) { return this.aberta(p) ? vivos().map((q) => [q.num, q.name, q.fant, q.skin]) : undefined; },
  faz(p, num) { const q = vivos().find((o) => o.num === num); if (!q || !this.aberta(p)) return; p.palpite = q; sfx('join'); say(`${p.name} apostou em ${q.name}`); refresh(); },
  // Fim da rodada: vs = quem venceu.
  confere(vs) { const v = players.filter((p) => p.palpite && vs.includes(p.palpite)); for (const p of v) { p.premio = true; marca(p, 'aposta'); toPhone(p, { t: 'buzz', ms: [80, 40, 160] }); } if (v.length) say(`${v.map((p) => p.name).join(' e ')} acertou a aposta: vida extra!`); },
};

// ---------- replay ----------
// Guarda os 2 últimos segundos de toda rodada. Passa no fim da prova (curto) e antes da coroa (inteiro).
const REPLAY = {
  N: 40, CURTO: 26, FPS: 20, LENTO: 13, quadros: [], n: 0, ultimo: 0, de: null, fim: null,
  vale() { return phase === 'play' && EXTRAS.on('replay'); },
  limpa() { this.n = 0; this.de = this.fim = null; }, // as telas ficam para a próxima rodada: criar de novo custa caro na TV
  // Lance que vale ver de novo: não serve o que acabou porque o tempo zerou, nem prova de memória e de contar ponto.
  merece() { return this.tem() && !['passinho', 'monte'].includes(REI.mode.id) && !(REI.mode.clock && $('clock').textContent === '0'); },
  grava() {
    if (!this.vale() || clock - this.ultimo < 1 / this.FPS && clock >= this.ultimo) return; this.ultimo = clock;
    const i = this.n++ % this.N, c = this.quadros[i] || (this.quadros[i] = document.createElement('canvas')); if (c.width !== game.W) { c.width = game.W; c.height = game.H; } c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height);
  },
  tem() { return this.n > 12 && !this.de; },
  comeca(p, fim = null) { this.de = p; this.fim = fim; sfx('go'); setPhase('replay'); },
  total() { return Math.min(this.n, this.fim ? this.CURTO : this.N); },
  step() { return phaseT > this.total() / this.LENTO + (this.fim ? .5 : .9); },
  pinta() {
    const t = this.total(), i = Math.min(t - 1, Math.floor(phaseT * this.LENTO)), c = this.quadros[(this.n - t + i) % this.N]; g.drawImage(c, 0, 0, game.W, game.H);
    g.fillStyle = '#1d1430'; g.fillRect(0, 0, game.W, game.H * .1); g.fillRect(0, game.H * .92, game.W, game.H * .08);
  },
};

// ---------- prêmios e placar da resenha ----------
function marca(p, k) { if (!p) return; p.est = p.est || {}; p.est[k] = (p.est[k] || 0) + 1; }
const PREMIOS = {
  DURA: 9,
  lista: [
    ['abates', 'Mão Pesada', (n) => `derrubou ${n} vezes`], ['sozinho', 'Caiu Sozinho', (n) => `${n} vezes, sem ninguém encostar`], ['pisao', 'Rei do Pisão', (n) => `pisou em ${n} cabeças`],
    ['banana', 'Assombração', (n) => `${n} escorregões de banana`], ['aposta', 'Vidente', (n) => `acertou ${n} apostas`], ['tranco', 'Sem Freio', (n) => `deu ${n} empurrões`], ['quedas', 'Pé Frio', (n) => `morreu ${n} vezes`],
  ],
  // Até 4 prêmios, um por pessoa enquanto der. Só entra quem tem pelo menos 2.
  escolhe() {
    const v = [], usados = new Set(); for (const volta of [0, 1]) for (const [k, nome, txt] of this.lista) { if (v.length >= Math.min(4, players.length + 1) || v.some((q) => q.nome === nome)) continue; const p = players.filter((q) => q.est && q.est[k] > 1 && (volta || !usados.has(q))).sort((a, b) => b.est[k] - a.est[k])[0]; if (!p || players.some((q) => q !== p && q.est && q.est[k] > p.est[k])) continue; usados.add(p); v.push({ p, nome, txt: txt(p.est[k]) }); } return v;
  },
  comeca() {
    const v = EXTRAS.on('premios') ? this.escolhe() : []; if (!v.length) return toLobby(); const box = $('p-lista'); box.textContent = '';
    for (const { p, nome, txt } of v) { const d = document.createElement('div'), n = document.createElement('b'), q = document.createElement('span'), t = document.createElement('small'); n.textContent = nome; q.textContent = p.name; q.style.color = COLORS[p.skin].c; t.textContent = txt; d.append(corpo(p.fant, p.skin), n, q, t); box.append(d); }
    $('p-resenha').textContent = [RESENHA.placar(4), RESENHA.fregues()].filter(Boolean).join('   |   '); sfx('win'); setPhase('premios');
  },
};
// Guardado nesta TV, pelo nome. Robô não entra.
const RESENHA = {
  d: { c: {}, v: {} },
  ler() { try { const q = JSON.parse(localStorage.getItem('resenha')); if (q && q.c && q.v) this.d = q; } catch {} this.mostra(); },
  venceu(vs) {
    const gente = players.filter((p) => !p.bot), nome = (p) => p.name.trim(); if (gente.length < 2) return;
    for (const w of vs) if (!w.bot) { this.d.c[nome(w)] = (this.d.c[nome(w)] || 0) + 1; for (const l of gente) if (!vs.includes(l)) { const k = JSON.stringify([nome(w), nome(l)]); this.d.v[k] = (this.d.v[k] || 0) + 1; } }
    try { localStorage.setItem('resenha', JSON.stringify(this.d)); } catch {} this.mostra();
  },
  placar(n) { const v = Object.entries(this.d.c).sort((a, b) => b[1] - a[1]).slice(0, n); return v.length ? 'Coroas: ' + v.map(([q, c]) => `${q} ${c}`).join(', ') : ''; },
  // A maior freguesia entre quem está na sala.
  fregues() { let m = 1, r = ''; const na = new Set(players.map((p) => p.name.trim())); for (const [k, n] of Object.entries(this.d.v)) { const [a, b] = JSON.parse(k), volta = this.d.v[JSON.stringify([b, a])] || 0; if (na.has(a) && na.has(b) && n - volta > m) { m = n - volta; r = `Freguesia: ${a} ${n} x ${volta} ${b}`; } } return r; },
  mostra() { $('resenha').textContent = this.placar(3); },
  zera() { this.d = { c: {}, v: {} }; try { localStorage.removeItem('resenha'); } catch {} this.mostra(); },
};
