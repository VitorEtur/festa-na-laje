'use strict';
// O que faz a galera pedir mais uma: replay do lance final, prêmios e placar da resenha.

// Quem manda na sala liga e desliga cada um no celular. Fica guardado nesta TV.
const EXTRAS = {
  nomes: { roleta: 'Roleta', replay: 'Replay', premios: 'Prêmios' }, fora: new Set(),
  on(k) { return !this.fora.has(k); },
  ler() { try { for (const k of JSON.parse(localStorage.getItem('extras')) || []) if (this.nomes[k]) this.fora.add(k); } catch {} },
  troca(k) { if (!this.nomes[k]) return; if (!this.fora.delete(k)) this.fora.add(k); try { localStorage.setItem('extras', JSON.stringify([...this.fora])); } catch {} },
  ui() { return Object.entries(this.nomes).map(([k, n]) => [k, n, this.on(k)]); },
};
// Uma vida a mais nesta prova (carta da Fase Maluca). Devolve false onde não faz sentido.
function vidaExtra(p, m = REI.mode) {
  if (!cabeVida(m)) return false;
  if (m.lives) { p.lives++; p.note = 'x' + p.lives; } else { p.salva = true; p.note = '+1'; } return true;
}
const cabeVida = (m) => !!m.last && !m.respawn && !!(m.lives || !m.passo);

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
    ['tranco', 'Sem Freio', (n) => `deu ${n} empurrões`], ['quedas', 'Pé Frio', (n) => `morreu ${n} vezes`],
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
