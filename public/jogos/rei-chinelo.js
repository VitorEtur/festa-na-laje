'use strict';
// Guerra de Chinelo. Mapa de 30x17 casas (480x270), aberto dos lados e nos buracos: quem cai volta pelo céu.
// Só a metade esquerda está desenhada; a direita é o espelho.
const CHINELO = {
  mapas: [
    { 3: '....====.......', 6: '===.......=====', 9: '.....#####.....', 12: '##..........===', 15: '####...#####...', 16: '####...#####...' },
    { 3: '===........====', 6: '.....====......', 9: '##.........####', 12: '....======.....', 15: '######...######', 16: '######...######' },
    { 3: '......====.....', 6: '==..........===', 9: '...####........', 10: '...#...........', 12: '.........######', 15: '#####..BB......', 16: '#####..##......' },
  ],
  ultimo: null,
  mapa() {
    const v = this.mapas.filter((m) => m !== this.ultimo), m = this.ultimo = v[Math.random() * v.length | 0];
    return { linhas: Array.from({ length: 17 }, (_, i) => { const l = m[i] || '.'.repeat(15); return l + [...l].reverse().join(''); }) };
  },
  // Distância contando a volta pelos lados. Na mesma altura conta bem menos: o chinelo voa reto.
  longe(J, a, b) { const x = Math.abs(a.x - b.x), y = Math.abs(a.y - b.y); return Math.hypot(Math.min(x, J.W - x), y) * (y < 20 ? .3 : 1); },
  // Um lugar para cada um, em alturas diferentes e longe dos outros.
  lugares(J, n) {
    let melhor = null, nota = -1;
    for (let i = 0; i < 160; i++) {
      const v = Array.from({ length: n }, () => J.spots[Math.random() * J.spots.length | 0]); let d = 1e9;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) d = Math.min(d, this.longe(J, v[a], v[b]));
      if (d > nota) { nota = d; melhor = v; }
    }
    return melhor;
  },
  secos(J) { const v = J.spots.filter((s) => J.flood === null || s.y < J.flood - 34); return v.length ? v : J.spots; },
  // Chinelo que vem do céu, em cima de um lugar onde dá para pegar.
  cai(J, perto) {
    const v = this.secos(J).slice().sort((a, b) => perto ? Math.abs(a.x - perto.x) - Math.abs(b.x - perto.x) : 0), s = v[Math.random() * (perto ? Math.min(6, v.length) : v.length) | 0];
    return { x: s.x, y: -8, vx: 0, vy: 0, stuck: true, by: null, t: 0 };
  },
};

PROVAS.push({
  id: 'chinelo', long: true, larga: true, ceu: true, name: 'GUERRA DE CHINELO', tip: 'Acerte os outros! Cada um tem 3 vidas', last: true, lives: 3, maps: () => CHINELO.mapa(),
  // ---------- ajustes ----------
  floodAt: 50, SECO: 2.5, LONGE: 6, // água sobe / segundos sem chinelo até cair um do céu: sem nenhum no chão / com algum longe
  VO: 6, CADA: 12, VOA: 1.7, // primeiro chinelão da vó / intervalo / quanto tempo ele voa
  ESC: 15, ESC_CADA: 26, // primeiro escudo / quanto tempo depois de quebrar ou sumir cai outro. Só existe um por vez.
  init(J) {
    const v = CHINELO.lugares(J, players.length);
    players.forEach((p, i) => { p.x = v[i].x; p.y = v[i].y; p.fx = p.x < J.W / 2 ? 1 : -1; p.ammo = 3; p.seco = 0; p.vo = false; p.esc = false; p.safe = 2; });
    J.vo = null; J.voando = []; this.falta = this.VO; J.esc = null; this.faltaEsc = this.ESC;
  },
  home(J, p) {
    const o = vivos(), v = CHINELO.secos(J), nota = (s) => Math.min(200, ...o.map((q) => CHINELO.longe(J, s, q)));
    p.seco = 0; p.vo = false; p.esc = false; return v.slice().sort(() => Math.random() - .5).slice(0, 14).sort((a, b) => nota(b) - nota(a))[0];
  },
  act(J, p) {
    if (p.cool > .5 || (!p.vo && !p.ammo)) return false;
    p.cool = .75; if (!p.vo) { J.throwShoe(p); return true; }
    let x = Math.abs(p.ix) > .35 ? Math.sign(p.ix) : 0; const y = p.iy < -.5 ? -1 : p.iy > .5 && !p.grounded ? 1 : 0; if (!x && !y) x = p.fx;
    const l = Math.hypot(x, y); J.voando.push({ x: p.x, y: p.y, vx: x / l * 250, vy: y / l * 250, by: p, t: 0 });
    p.vo = false; p.safe = 0; shake = 4; sfx('boom'); say(`${p.name} soltou o chinelão da vó!`); refresh(); return true;
  },
  step(J, dt) {
    // Ninguém fica de mão vazia: se não tem chinelo por perto, cai um do céu.
    const chao = J.shoes.filter((s) => s.stuck);
    for (const p of vivos()) {
      p.seco = p.ammo || p.vo ? 0 : p.seco + dt;
      if (p.seco > (chao.length ? this.LONGE : this.SECO)) { p.seco = 0; J.shoes.push(CHINELO.cai(J, p)); sfx('tick'); }
    }
    if (!J.vo && !J.voando.length && !vivos().some((p) => p.vo) && (this.falta -= dt) <= 0) { J.vo = CHINELO.cai(J); this.falta = this.CADA; say('Caiu o chinelão da vó!'); sfx('go'); }
    const v = J.vo;
    if (v) {
      if (J.at(v.x, v.y + 10) === '.') { v.vy = Math.min(130, v.vy + 300 * dt); v.y += v.vy * dt; }
      if (v.y > J.H + 8 || (J.flood !== null && v.y > J.flood)) J.vo = CHINELO.cai(J);
      const p = vivos().find((q) => Math.abs(q.x - v.x) < 14 && Math.abs(q.y - v.y) < 15);
      if (p) { p.vo = true; J.vo = null; sfx('crown'); say(`${p.name} pegou o chinelão da vó!`); toPhone(p, { t: 'buzz', ms: 90 }); refresh(); }
    }
    if (!J.esc && !vivos().some((p) => p.esc) && (this.faltaEsc -= dt) <= 0) { J.esc = CHINELO.cai(J); this.faltaEsc = this.ESC_CADA; say('Caiu um escudo!'); sfx('go'); }
    const e = J.esc;
    if (e) {
      if (J.at(e.x, e.y + 9) === '.') { e.vy = Math.min(70, e.vy + 200 * dt); e.y += e.vy * dt; }
      if (e.y > J.H + 8 || (J.flood !== null && e.y > J.flood)) J.esc = CHINELO.cai(J);
      const p = vivos().find((q) => Math.abs(q.x - e.x) < 13 && Math.abs(q.y - e.y) < 14);
      if (p) { p.esc = true; J.esc = null; sfx('crown'); say(`${p.name} pegou o escudo!`); toPhone(p, { t: 'buzz', ms: 90 }); refresh(); }
    }
    J.voando = J.voando.filter((s) => {
      s.t += dt; s.x = (s.x + s.vx * dt + J.W) % J.W; s.y = (s.y + s.vy * dt + J.H) % J.H;
      for (const q of vivos()) if (q !== s.by && q.safe <= 0 && Math.abs(q.x - s.x) < 15 && Math.abs(q.y - s.y) < 14 && !this.defende(J, q, s.by)) J.kill(q, 'levou o chinelão da vó', s.by);
      return s.t < this.VOA;
    });
  },
  // O escudo aguenta uma chinelada (até a da vó) e quebra.
  defende(J, p, by) {
    if (!p.esc) return false;
    p.esc = false; p.safe = .7; this.faltaEsc = this.ESC_CADA; shake = 3; sfx('hit'); sfx('boing'); puff(p.x, p.y - 2, 12, '#7fd0ff'); puff(p.x, p.y - 2, 6, '#ffffff');
    say(`O escudo salvou ${p.name}!`); toPhone(p, { t: 'buzz', ms: [40, 30, 90] }); if (by) toPhone(by, { t: 'buzz', ms: 30 }); refresh(); return true;
  },
  // Quem sai do jogo deixa os chinelos no lugar.
  died(J, p) {
    if (p.esc) { p.esc = false; this.faltaEsc = this.ESC_CADA; }
    const n = (p.ammo || 0) + (p.hitT > 0 ? 0 : 1);
    for (let i = 0; i < Math.min(3, n) && J.shoes.length < players.length * 3; i++) J.shoes.push({ x: (p.x + (i - 1) * 9 + J.W) % J.W, y: Math.min(p.y - 4, J.H - 8), vx: 0, vy: -60, stuck: true, by: null, t: 0 });
    p.ammo = 0; if (p.vo) { p.vo = false; this.falta = 4; }
  },
  under(J) {
    if (J.flood !== null) return;
    // Setas: por onde se cai e por onde se volta.
    const pisca = Math.floor(clock * 4) % 2; g.fillStyle = J.theme === 2 ? 'rgba(20,96,110,.8)' : 'rgba(79,227,220,.75)';
    for (let c = 0; c < J.cols; c += 2) if (J.grid[16][c] === '.' && J.grid[16][c + 1] === '.') for (const y of [J.H - 9 + pisca, 28 + pisca]) for (let i = 0; i < 4; i++) g.fillRect(c * 16 + 12 + i, y + i, 8 - i * 2, 1);
  },
  chinelao(x, y, a) {
    if (!this.arte) this.arte = pixels([
      '..kkkkkkkkkkkkkkkkkk..', '.kyyyyyyyyrryyyyyyyyk.', 'kyyyyyyyrrrryyyyyyyyyk', 'kyyyyyrrrryyyyyyyyyyyk', 'kyyrrrrryyyyyyyyyyyyyk', 'kywrrryyyyyyyyyyyyyyyk',
      'kyyrrrrryyyyyyyyyyyyyk', 'kyyyyyrrrryyyyyyyyyyyk', 'kyyyyyyyrrrryyyyyyyyyk', '.kyyyyyyyyrryyyyyyyyk.', '.kookookookookookookk.', '..kkkkkkkkkkkkkkkkkk..'], { k: '#1d1430', y: '#ffd23f', o: '#e08a1e', r: '#e63b5a', w: '#ffffff' });
    REI.spin(this.arte, x, y, a);
  },
  escudo(x, y) {
    if (!this.arteEsc) this.arteEsc = pixels(['kkkkkkkkkkk', 'kwwwwwwwwwk', 'kwbbbybbbdk', 'kwbbbybbbdk', 'kwbyyyyybdk', 'kwbbbybbbdk', 'kwbbbybbbdk', '.kwbbybbdk.', '.kwbbbbbdk.', '..kwbbbdk..', '...kwbdk...', '....kkk....'], { k: '#1d1430', w: '#e4f4ff', b: '#3fa7ff', d: '#2361b8', y: '#ffd23f' });
    REI.img(this.arteEsc, x, y);
  },
  over(J) {
    if (J.esc) {
      const { x, y } = J.esc, cai = J.at(x, y + 9) === '.'; g.fillStyle = 'rgba(150,215,255,.3)'; g.beginPath(); g.arc(x, y, 11 + Math.sin(clock * 6) * 2, 0, 7); g.fill();
      if (cai) { g.fillStyle = '#1d1430'; g.fillRect(x - 9, y - 17, 18, 5); g.fillRect(x - 6, y - 19, 12, 3); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#ff5a4e'; g.fillRect(x - 8 + i * 4, y - 16 - (i % 3 ? 2 : 0), 4, i % 3 ? 5 : 3); } g.fillStyle = '#1d1430'; g.fillRect(x - 7, y - 12, 1, 6); g.fillRect(x + 6, y - 12, 1, 6); }
      this.escudo(x, y + (cai ? 0 : Math.sin(clock * 4)));
    }
    for (const p of vivos()) if (p.esc) this.escudo(p.x + p.fx * 9, p.y + 1);
    if (J.vo) { if (Math.floor(clock * 6) % 2) { g.fillStyle = 'rgba(255,240,160,.35)'; g.beginPath(); g.arc(J.vo.x, J.vo.y, 15, 0, 7); g.fill(); } this.chinelao(J.vo.x, J.vo.y + Math.sin(clock * 5) * 1.5, 0); }
    for (const p of vivos()) if (p.vo) this.chinelao(p.x, p.y - 25, 0);
    for (const s of J.voando) this.chinelao(s.x, s.y, s.t * 16);
  },
  bot(J, p) {
    const outros = vivos().filter((q) => q !== p), foe = outros.sort((a, b) => CHINELO.longe(J, a, p) - CHINELO.longe(J, b, p))[0];
    if (!foe) return;
    const alvo = perto(p, vivos().filter((q) => q !== p)), shoe = perto(p, J.shoes.filter((s) => s.stuck && s.y > 0)), armado = p.ammo || p.vo;
    if (J.vo && J.vo.y > 0 && (p.skin % 2 || !armado)) J.goTo(p, J.vo.x, J.vo.y); else if (J.esc && J.esc.y > 0 && CHINELO.longe(J, J.esc, p) < 110) J.goTo(p, J.esc.x, J.esc.y); else if (!armado && shoe) J.goTo(p, shoe.x, shoe.y); else if (!armado) J.flee(p, [alvo]); else J.goTo(p, alvo.x + (p.skin % 2 ? 40 : -40), alvo.y);
    const s = J.shoes.find((q) => !q.stuck && q.by !== p && Math.hypot(q.x - p.x, q.y - p.y) < 55) || J.voando.find((q) => q.by !== p && Math.hypot(q.x - p.x, q.y - p.y) < 75);
    if (s && Math.random() < .45) J.press(p);
    if (!armado || p.cool > 0) return;
    for (const f of outros) {
      let dx = f.x - p.x; const dy = f.y - p.y; if (Math.abs(dx) > J.W / 2) dx -= Math.sign(dx) * J.W; // mira também pela volta
      if (Math.abs(dy) < 13 && Math.abs(dx) < 170 && Math.random() < .22) { p.ix = Math.sign(dx); p.iy = 0; p.wantDash = .1; return; }
      if (Math.abs(dx) < 11 && dy < 0 && dy > -110 && Math.random() < .2) { p.ix = 0; p.iy = -1; p.wantDash = .1; return; }
    }
  },
});
