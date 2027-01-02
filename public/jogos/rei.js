'use strict';
// Rei da Laje: plataforma vista de lado. Cada rodada sorteia uma prova (rei-provas.js) e um mapa (rei-mapas.js).
// Quem vence a prova ganha um pedaço da coroa; com 5 pedaços, é o rei.
const REI = {
  id: 'rei', name: 'Rei da Laje', side: true, tip: '', pieces: 5, countTime: 5, endTime: 3,
  rounds: 2, // vitórias na mesma prova para ganhar o pedaço (as provas longas valem 1)
  W: 384, H: 216, S: 16,
  // ---------- ajustes ----------
  run: 100, ground: 14, air: 8, gravity: 900, fallMax: 320,
  jump: 285, jump2: 250, bounce: 430, coyote: .09, buffer: .13,
  dashSpeed: 265, dashTime: .13, dashCool: .8, shove: 230, stunTime: .3,
  fora: new Set(), // provas que ficaram de fora do sorteio
  bag: [], last: null, only: null, series: null, // only: id da prova escolhida no celular (vazio = sorteio)

  // ---------- modos ----------
  // coroa: o primeiro a juntar 5 pedaços. todas: cada prova uma vez, quem tiver mais coroas ganha. Com `only`, é uma prova só.
  modo: 'coroa', vez: 0, total: 0, extra: false, ordem: 0,
  // maluca: igual ao da coroa, mas quem está em último escolhe uma carta antes de cada prova (sorteio.js).
  todas() { return this.modo === 'todas' && !this.only; },
  // duplas: parceiro fixo do começo ao fim. As provas de dupla se alternam com as outras; nas outras, a vitória de um vale para os dois.
  duplas() { return this.modo === 'duplas' && !this.only; },
  // Provas que podem sair no sorteio. As de dupla só no modo Duplas (ou escolhidas em "uma prova").
  valem() { return PROVAS.filter((q) => !this.fora.has(q.id) && (this.modo === 'duplas' || !q.dupla)); },
  disponiveis() { const v = this.valem(); return v.length ? v : PROVAS.filter((q) => !q.dupla); },
  embaralha() {
    const mistura = (v) => v.slice().sort(() => Math.random() - .5), v = mistura(this.disponiveis()); if (!this.duplas()) return v;
    const d = v.filter((q) => q.dupla), s = v.filter((q) => !q.dupla); if (!d.length || !s.length) return v; const out = []; let i = 0;
    for (const q of s) { out.push(q, d[i++ % d.length]); if (i % d.length === 0) { const u = d[d.length - 1]; d.sort(() => Math.random() - .5); if (d[0] === u && d.length > 1) d.push(d.shift()); } } return out; // a fila sai de trás para a frente: começa por uma de dupla
  },
  // Garante que todo mundo tem par. Quem fica sozinho pega o lugar do robô de reserva ou ganha um.
  ajeitaDuplas() {
    const robo = () => { const p = newPlayer('bot' + Math.random(), BOT_NAMES.find((n) => !players.some((q) => q.name === n)), true); if (p) p.reserva = true; return p; };
    const casado = (p) => p.par && players.includes(p.par) && p.par.par === p; let so = players.filter((p) => !casado(p));
    if (so.length % 2) { const r = players.find((p) => p.reserva && casado(p)); if (r) { players.splice(players.indexOf(r), 1); so.push(r.par); } else { const p = robo(); if (p) so.push(p); } }
    while (players.length < 4) { const p = robo(); if (!p) break; so.push(p); }
    so.sort(() => Math.random() - .5); for (let i = 0; i + 1 < so.length; i += 2) { const [a, b] = [so[i], so[i + 1]]; a.par = b; b.par = a; a.score = b.score = Math.max(a.score, b.score); }
    let t = 0; for (const p of players) p.time = -1; for (const p of players) if (p.time < 0 && p.par) p.time = p.par.time = t++;
  },
  // Fim do modo "todas": sem mais provas na fila, decide quem ganhou. Empate vale uma prova extra; se continuar, leva quem chegou primeiro ao placar.
  acabou() {
    if (!this.todas() || !this.playing || this.series || this.bag.length) return false;
    const s = this.placar(), topo = s.filter((p) => p.score === s[0].score);
    if (!s[0].score) { toLobby(); return true; }
    if (topo.length > 1 && !this.extra) {
      const v = this.disponiveis(), w = v.filter((q) => q !== this.last);
      this.extra = true; this.bag = [(w.length ? w : v)[Math.random() * (w.length || v.length) | 0]]; return false;
    }
    this.playing = false; champion(s[0]); return true;
  },
  placar() { return players.slice().sort((a, b) => b.score - a.score || (a.chegou || 0) - (b.chegou || 0)); },
  andamento() { return !this.todas() ? '' : this.extra ? 'Desempate' : `Prova ${this.vez} de ${this.total}`; },

  // ---------- começo da rodada ----------
  start() {
    if (players.every((p) => !p.score)) { if (!this.playing) { this.bag = []; this.series = null; this.vez = 0; this.extra = false; } this.playing = true; }
    if (this.series && this.only && this.series.mode.id !== this.only) this.series = null;
    const fresh = this.nova = !this.series;
    MALUCA.limpa(); REPLAY.limpa(); this.reis = null;
    if (fresh && !this.only && !this.bag.length) {
      this.bag = this.embaralha();
      if (this.bag[this.bag.length - 1] === this.last && !this.duplas()) this.bag.reverse();
      this.total = this.bag.length; this.saiu = new Set(); // fila nova: todas voltam a valer
    }
    if (fresh) {
      this.series = { mode: this.only ? PROVAS.find((q) => q.id === this.only) : this.bag.pop(), round: 0 }; this.vez++; (this.saiu = this.saiu || new Set()).add(this.series.mode.id); // as que já saíram ficam cinza na roleta
      for (const p of players) p.wins = 0;
    }
    const m = this.mode = this.series.mode;
    // Prova em dupla precisa de 4 ou 6: robôs de reserva completam e vão embora depois.
    if (this.duplas()) { this.ajeitaDuplas(); for (const p of players) p.wins = p.wins || 0; } else if (!m.dupla) { for (const p of players.filter((q) => q.reserva)) if (players.length > 2) players.splice(players.indexOf(p), 1); } else while (players.length < 4 || players.length % 2) { const p = newPlayer('bot' + Math.random(), BOT_NAMES.find((n) => !players.some((q) => q.name === n)), true); if (!p) break; p.reserva = true; p.wins = 0; }
    this.series.round++; this.need = m.long || this.todas() || MALUCA.on() || this.duplas() ? 1 : this.rounds; this.limite = this.need * 2 - 1; // melhor de 3 (ou de 5): a última rodada possível decide
    this.countTime = 3.6; this.W = m.campo ? 640 : m.larga ? 480 : 384; this.H = m.campo ? 360 : m.larga ? 270 : 216; // campo: câmera mais longe
    this.last = m; this.tip = m.tip;
    const list = m.maps, map = typeof list === 'function' ? m.maps() : list[Math.floor(Math.random() * list.length)];
    this.cols = map.linhas[0].length; this.camX = 0; this.becos = map.becos || []; // pista comprida: mais de 24 colunas, com camX andando
    const flip = this.cols === 24 && Math.random() < .5, turn = (s) => flip ? [...s].reverse().join('') : s;
    this.grid = map.linhas.map((l) => [...turn(l)]);
    this.saws = (map.serras || []).map(([a, b, c, d, v]) => ({ x0: (flip ? 23 - a : a) * 16 + 8, y0: b * 16 + 8, x1: (flip ? 23 - c : c) * 16 + 8, y1: d * 16 + 8, v, k: 0 }));
    this.wrap = !m.walls; this.cam = m.climb ? (this.grid.length - Math.ceil(this.H / 16)) * 16 : 0;
    this.fogos = map.fogos || []; this.tuneis = map.tuneis || [];
    this.flood = null; this.shoes = []; this.booms = []; this.crumbs = []; this.t = 0;
    this.theme = Math.floor(Math.random() * 4);
    this.moveSaws(0);
    this.spots = m.climb ? this.standing(this.grid.length - 3) : this.standing(); // na subida, todos largam do chão
    let from = null;
    this.grid.forEach((row, r) => row.forEach((ch, c) => { if (ch === 'S') { from = { x: c * 16 + 8, y: r * 16 + 10 }; row[c] = '.'; } if (ch === 'F') { this.goal = { x: c * 16 + 8, y: r * 16 + 8 }; row[c] = '.'; } }));
    this.from = from;
    const lugar = from ? null : this.largada(players.length).sort(() => Math.random() - .5);
    for (const p of players) { this.body(p); const s = from || lugar.pop(); p.x = s.x; p.y = s.y; p.fx = p.x < this.W / 2 ? 1 : -1; p.pts = 0; p.lives = m.lives || 1; p.salva = false; p.note = m.lives ? 'x' + p.lives : ''; }
    if (m.init) m.init(this);
  },
  // Largada justa: todo mundo na mesma altura (o andar mais baixo em que cabe a turma) e bem espalhado.
  largada(n) {
    if (this.tuneis.length) { // em volta do túnel de baixo, que liga os dois lados: todos à mesma distância do meio
      const y = this.tuneis[this.tuneis.length - 1] * 16 + 10; return players.map((_, i) => ({ x: ((i - (n - 1) / 2) * 15 + this.W) % this.W, y }));
    }
    const andares = new Map(); for (const s of this.spots) { if (!andares.has(s.r)) andares.set(s.r, []); andares.get(s.r).push(s); }
    const v = [...andares.values()], fila = v.filter((a) => a.length >= n * 2).sort((a, b) => b[0].r - a[0].r)[0] || v.sort((a, b) => b.length - a.length)[0];
    return players.map((_, i) => fila[Math.floor((i + .5) * fila.length / n)]);
  },
  body(p) { resetBody(p); Object.assign(p, { grounded: false, coy: 0, jBuf: 0, left: 1, drop: 0, hold: false, back: 0, lock: 0, squash: 0, longe: false, goal: null, fy: 0 }); },
  cell(c, r) {
    if (this.wrap) c = (c + this.cols) % this.cols; else if (c < 0 || c >= this.cols) return '#';
    const row = this.grid[r]; return row ? row[c] : '.';
  },
  at(x, y) { return this.cell(Math.floor(x / 16), Math.floor(y / 16)); },
  // Lugares onde dá para ficar em pé.
  standing(r0 = 2, r1 = this.grid.length - 1, c0 = 0, c1 = this.cols) {
    const out = [];
    for (let r = Math.max(1, r0); r < r1; r++) for (let c = Math.max(0, c0); c < Math.min(c1, this.cols); c++) {
      if (!'#='.includes(this.cell(c, r + 1)) || this.cell(c, r) !== '.' || this.cell(c, r - 1) === '#') continue;
      out.push({ x: c * 16 + 8, y: r * 16 + 10, c, r });
    }
    return out;
  },
  freeSpotIn(lista) { const todos = this.spots; this.spots = lista; const s = this.freeSpot(); this.spots = todos; return s; },
  freeSpot(used = players.filter((p) => p.alive)) {
    let best = null, score = -1;
    for (let i = 0; i < 14; i++) {
      const s = this.spots[Math.floor(Math.random() * this.spots.length)];
      let d = 200;
      for (const u of used) d = Math.min(d, Math.hypot(u.x - s.x, u.y - s.y));
      if (this.saws.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 40)) d = 0;
      if (d > score) { score = d; best = s; }
    }
    return best;
  },

  // ---------- cada passo ----------
  step(dt) {
    const play = phase === 'play', m = this.mode;
    if (play) MALUCA.passo(dt);
    for (const p of players) { // conta que deu errado não pode travar a TV: volta para um lugar que existe
      if (Number.isNaN(p.ix + p.iy)) p.ix = p.iy = 0;
      if (Number.isNaN(p.x + p.y + p.vx + p.vy)) { const s = this.spots[Math.random() * this.spots.length | 0] || { x: this.W / 2, y: this.H / 2 }; p.x = s.x; p.y = s.y; p.vx = p.vy = 0; }
    }
    if (m.passo) { if (play) this.t += dt; return m.passo(this, dt); } // prova com motor próprio (a fuga em 3D)
    this.moveSaws(dt);
    if (play) {
      this.t += dt;
      if (m.floodAt && this.t > m.floodAt) this.flood = (this.flood || this.H + 4) - 11 * dt;
      if (m.step) m.step(this, dt);
    }
    if (phase === 'count') return;
    for (const p of players) if (p.alive && !p.longe) this.move(p, dt); // longe: participa, mas não está no mapa (a vizinha do chinelão)
    this.contact();
    this.stepShoes(dt, play);
    for (const b of this.booms) b.t += dt;
    this.booms = this.booms.filter((b) => b.t < .35);
    for (const c of this.crumbs) { c.vy += 700 * dt; c.y += c.vy * dt; }
    this.crumbs = this.crumbs.filter((c) => c.y < this.cam + this.H + 20);
    if (!play) return;
    for (const p of players) {
      if (!p.alive) { if (p.online && p.back > 0 && (p.back -= dt) <= 0) this.comeBack(p); continue; }
      if (!p.online) { this.kill(p, 'saiu de fininho'); continue; }
      if (p.longe) continue;
      if (m.ceu && this.flood === null && p.y > this.H + 10) { p.y = -8; p.vy = Math.min(p.vy, 90); p.left = 1; } // caiu pelo buraco, volta pelo céu
      if (p.y > this.cam + this.H + 10) this.kill(p, 'caiu da laje');
      else if (this.flood !== null && p.y > this.flood) this.kill(p, 'se afogou na enchente');
      else if (p.safe <= 0 && this.saws.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 13)) this.kill(p, 'encontrou a maquita');
    }
    if (m.after) m.after(this, dt);
    if (phase === 'play' && m.last) {
      const live = players.filter((p) => p.alive || (p.back > 0 && p.online));
      if (live.length <= 1) this.finish(live[0] || null);
      else if (this.t > 90) this.finish(null);
    }
  },
  finish(p) {
    this.piece = false; this.recado = '';
    let par = p && (this.mode.dupla || this.duplas()) ? p.par : null; if (par && par.score > p.score) [p, par] = [par, p]; // os dois ganham; quem está mais perto da coroa vai na frente
    if (p) {
      p.wins = (p.wins || 0) + 1; toPhone(p, { t: 'buzz', ms: [80, 40, 160] });
      if (p.wins >= this.need || this.series.round >= this.limite) {
        for (const q of [par, p]) if (q) { q.score += MALUCA.vale('dobro', q) ? 2 : 1; if (!this.todas()) q.score = Math.min(this.pieces, q.score); q.chegou = ++this.ordem; }
        this.recado = MALUCA.conta(p); this.piece = true; this.series = null;
      }
    } else if (this.todas() && this.series.round > 1) this.series = null; // ninguém ganhou duas vezes: segue o baile
    for (const q of players) { feito(q, { k: 'rodada', prova: this.mode.id, venceu: !!p && (q === p || q === par), pedaco: !!p && (q === p || q === par) && this.piece, abates: q.abates || 0 }); q.abates = 0; }
    if (p && p.score >= this.pieces && !this.todas()) { this.playing = false; this.reis = par && par.score >= this.pieces ? [p, par] : null; return champion(p); }
    this.endTime = this.piece ? 4.2 : 2.6;
    const fim = () => { result = p; setPhase('end'); sfx(p ? 'win' : 'fall'); };
    if (p && this.piece && REPLAY.merece()) REPLAY.comeca(p, fim); else fim();
  },
  kill(p, how, by) {
    if (!p.alive) return;
    if (p.salva && p.online) { // carta da vida extra
      p.salva = false; p.note = ''; const todos = this.spots, seco = this.flood === null ? todos : todos.filter((s) => s.y < this.flood - 12); if (seco.length) this.spots = seco; this.comeBack(p); this.spots = todos; p.safe = 2; say(`${p.name} usou a vida extra!`); sfx('crown'); return;
    }
    p.alive = false; p.back = this.mode.respawn || 0;
    if (this.mode.lives) { p.lives--; p.back = p.lives > 0 ? 1 : 0; p.note = 'x' + p.lives; }
    puff(p.x, p.y, 16, COLORS[p.skin].c); shake = 3; sfx('fall');
    toPhone(p, { t: 'buzz', ms: [60, 40, 220] });
    by = by || (p.hitT > 0 ? p.hitBy : null);
    marca(p, 'quedas'); if (by && by !== p) { by.abates = (by.abates || 0) + 1; marca(by, 'abates'); } else marca(p, 'sozinho');
    say(by && by !== p ? `${by.name} acabou com ${p.name}` : `${p.name} ${how}`);
    if (this.mode.died) this.mode.died(this, p, by);
    refresh();
  },
  comeBack(p) {
    const s = this.mode.home ? this.mode.home(this, p) : this.freeSpot(); this.body(p);
    p.x = s.x; p.y = s.y; p.safe = this.mode.lives ? 1.6 : 1; if (this.mode.id === 'chinelo') p.ammo = 2; puff(p.x, p.y, 8, COLORS[p.skin].c); refresh();
  },
  moveSaws(dt) {
    for (const s of this.saws) {
      s.k = (s.k + dt * s.v / Math.hypot(s.x1 - s.x0, s.y1 - s.y0)) % 2;
      const k = s.k < 1 ? s.k : 2 - s.k;
      s.x = s.x0 + (s.x1 - s.x0) * k; s.y = s.y0 + (s.y1 - s.y0) * k;
    }
  },

  // ---------- corpo ----------
  press(p) { p.jBuf = this.buffer; },
  move(p, dt) {
    if (p.bot && phase === 'play' && (p.think -= dt) <= 0) { p.think = .08 + Math.random() * .09; this.botMove(p); if (MALUCA.vale('trocado', p) && Math.random() < .35) p.ix = -p.ix; }
    for (const k of ['cool', 'stun', 'dash', 'hitT', 'wantDash', 'safe', 'jBuf', 'coy', 'drop', 'lock', 'squash']) p[k] -= dt;
    const dir = p.stun > 0 ? 0 : p.ix > .35 ? 1 : p.ix < -.35 ? -1 : 0;
    if (dir) p.fx = dir;
    if (p.wantDash > 0 && p.stun <= 0) {
      if (this.mode.act && this.mode.act(this, p)) p.wantDash = 0;
      else if (p.cool <= 0) {
        p.wantDash = 0; p.safe = 0; p.dash = this.dashTime; p.cool = this.dashCool;
        const up = p.iy < -.5 ? -1 : p.iy > .5 && !p.grounded ? 1 : 0, side = up && !dir ? 0 : p.fx, l = Math.hypot(up, side) || 1;
        p.vx = side / l * this.dashSpeed; p.vy = up / l * this.dashSpeed * .85;
        puff(p.x, p.y + 3, 4, '#fff3df'); sfx('dash');
      }
    }
    const chumbo = MALUCA.vale('chumbo', p), mola = MALUCA.vale('mola', p), lua = MALUCA.vale('lua', p), alto = chumbo ? .93 : mola ? 1.14 : lua ? .86 : 1;
    if (p.dash <= 0) {
      const top = this.run * (this.mode.speed ? this.mode.speed(this, p) : 1) * (chumbo ? .74 : mola ? 1.18 : MALUCA.vale('turbo', p) ? 1.4 : 1);
      p.vx += (dir * top - p.vx) * Math.min(1, (p.stun > 0 ? 1.5 : MALUCA.vale('sabao', p) ? 2.2 : p.grounded ? this.ground : this.air) * dt);
      if (this.mode.voa) this.mode.voa(this, p, dt);
      p.vy = Math.min(this.fallMax * (lua ? .6 : 1), p.vy + this.gravity * (lua ? .5 : 1) * dt);
      if (p.jBuf > 0 && p.stun <= 0) {
        const below = this.at(p.x, p.y + 8);
        if (p.iy > .5 && p.grounded && below === '=') { p.drop = .16; p.jBuf = 0; p.grounded = false; p.coy = 0; }
        else if (p.coy > 0) this.leap(p, this.jump * alto);
        else if (p.left > 0) { p.left--; this.leap(p, this.jump2 * alto); puff(p.x, p.y + 6, 4, '#fff3df'); }
      }
      if (!p.hold && p.cut && p.vy < -90) { p.vy *= .5; p.cut = false; } // soltou cedo: pulo baixo
    }
    this.moveX(p, p.vx * dt); this.moveY(p, p.vy * dt);
    if (this.wrap) p.x = (p.x + this.W) % this.W;
    if (phase === 'play' && p.safe <= 0 && (this.at(p.x - 3, p.y + 5) === '^' || this.at(p.x + 3, p.y + 5) === '^') && (p.y + 6) % 16 > 7) this.kill(p, 'pisou no caco de vidro');
  },
  leap(p, v) { p.vy = -v; p.jBuf = 0; p.coy = 0; p.grounded = false; p.cut = true; sfx('jump'); },
  moveX(p, d) {
    p.x += d;
    const e = p.x + Math.sign(d) * 5;
    if (d && (this.at(e, p.y - 5) === '#' || this.at(e, p.y + 5) === '#')) {
      p.x = d > 0 ? Math.floor(e / 16) * 16 - 5.01 : Math.floor(e / 16) * 16 + 21.01; p.vx = 0;
    }
  },
  moveY(p, d) {
    const feet = p.y + 6; p.y += d; p.grounded = false;
    if (d < 0) {
      if (this.at(p.x - 4, p.y - 6) === '#' || this.at(p.x + 4, p.y - 6) === '#') { p.y = Math.floor((p.y - 6) / 16) * 16 + 22.01; p.vy = 0; }
      return;
    }
    const row = Math.floor((p.y + 6) / 16), top = row * 16;
    for (const x of [p.x - 4, p.x + 4]) {
      const c = Math.floor(x / 16), ch = this.cell(c, row);
      const lands = ch === '#' || ((ch === '=' || ch === 'B') && feet <= top + .5 && p.drop <= 0);
      if (!lands) continue;
      p.y = top - 6;
      if (ch === 'B') { p.vy = -this.bounce; p.left = 1; p.cut = false; p.squash = .15; sfx('boing'); return; }
      if (p.vy > 200) p.squash = .1;
      p.vy = 0; p.grounded = true; p.coy = this.coyote; p.left = 1;
      if (this.mode.landed && phase === 'play') this.mode.landed(this, p, c, row);
    }
  },
  contact() {
    const m = this.mode, live = players.filter((p) => p.alive && !p.longe);
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], b = live[j];
      if (!a.alive || !b.alive) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      if (Math.abs(dx) > 11 || Math.abs(dy) > 12) continue;
      if (phase === 'play' && m.touch) m.touch(this, a, b);
      if (a.safe > 0 || b.safe > 0) continue;
      const up = dy > 5 ? a : dy < -5 ? b : null, down = up === a ? b : a;
      if (up && up.vy > 40 && up.vy > down.vy) { this.stomp(up, down); continue; }
      const s = Math.sign(dx) || (Math.random() < .5 ? 1 : -1);
      const ad = a.dash > 0, bd = b.dash > 0;
      if (ad) this.push(a, b, s); if (bd) this.push(b, a, -s);
      if (ad) a.dash = 0; if (bd) b.dash = 0;
      if (!ad && !bd && !m.ghost) { this.moveX(a, -s * .7); this.moveX(b, s * .7); }
    }
  },
  stomp(up, down) {
    if (phase === 'play') marca(up, 'pisao');
    up.vy = -235; up.left = 1; up.cut = false; down.squash = .2; sfx('stomp');
    down.hitBy = up; down.hitT = 2; down.vy = Math.max(down.vy, 60);
    if (this.mode.stomped && phase === 'play') this.mode.stomped(this, up, down); else down.stun = .25;
  },
  push(by, to, s) {
    if (phase === 'play') marca(by, 'tranco');
    to.vx = s * this.shove; to.vy = -120; to.stun = this.stunTime; to.hitBy = by; to.hitT = 2; to.grounded = false;
    shake = 3; puff(to.x - s * 5, to.y, 7, '#ffd23f'); sfx('hit');
    toPhone(to, { t: 'buzz', ms: 90 }); toPhone(by, { t: 'buzz', ms: 30 });
    if (this.mode.pushed && phase === 'play') this.mode.pushed(this, by, to);
  },

  // ---------- chinelos e explosões ----------
  throwShoe(p) {
    let x = Math.abs(p.ix) > .35 ? Math.sign(p.ix) : 0, y = p.iy < -.5 ? -1 : p.iy > .5 && !p.grounded ? 1 : 0;
    if (!x && !y) x = p.fx;
    const l = Math.hypot(x, y); p.ammo--; p.safe = 0;
    this.shoes.push({ x: p.x + x / l * 8, y: p.y + y / l * 8, vx: x / l * 300, vy: y / l * 300, by: p, t: 0 });
    sfx('throw'); refresh();
  },
  stepShoes(dt, play) {
    const ceu = this.mode.ceu;
    this.shoes = this.shoes.filter((s) => {
      if (ceu && (s.y > this.H + 8 || (this.flood !== null && s.y > this.flood))) Object.assign(s, CHINELO.cai(this)); // chinelo não se perde: volta do céu
      if (s.stuck) {
        if (this.at(s.x, s.y + 8) === '.' && this.at(s.x, s.y) === '.') { s.vy = Math.min(200, s.vy + 500 * dt); s.y += s.vy * dt; }
        const p = players.find((q) => q.alive && q.ammo < 3 && Math.abs(q.x - s.x) < 11 && Math.abs(q.y - s.y) < 12);
        if (p && play) { p.ammo++; sfx('join'); refresh(); return false; }
        return s.y < this.cam + this.H + 10;
      }
      s.t += dt; if (s.t > .22) s.vy += 320 * dt;
      s.x += s.vx * dt; s.y += s.vy * dt; if (this.wrap) s.x = (s.x + this.W) % this.W;
      if (play) {
        const q = players.find((o) => o.alive && o.safe <= 0 && (o !== s.by || s.t > .35) && Math.abs(o.x - s.x) < 9 && Math.abs(o.y - s.y) < 9);
        if (q && this.mode.defende && this.mode.defende(this, q, s.by)) { Object.assign(s, { x: (s.x - Math.sign(s.vx) * 16 + this.W) % this.W, vx: 0, vy: -60, stuck: true, by: null }); return true; }
        if (q) { this.kill(q, 'tomou uma chinelada', s.by); return false; }
      }
      const ch = this.at(s.x, s.y);
      if (ch === '#' || (ch === '=' && s.vy > 0)) { s.x -= s.vx * dt * 1.5; s.y = ch === '#' && Math.abs(s.vx) > Math.abs(s.vy) ? s.y : Math.floor(s.y / 16) * 16 + (s.vy > 0 ? -3 : 19); s.stuck = true; s.vx = s.vy = 0; }
      return s.y < this.cam + this.H + 20 && s.y > this.cam - 60;
    });
  },
  boom(x, y, r, how, skip) {
    this.booms.push({ x, y, r, t: 0 }); shake = 6; sfx('boom'); puff(x, y, 16, '#ffb02e');
    for (const p of players) if (p !== skip && p.alive && p.safe <= 0 && Math.hypot(p.x - x, p.y - y) < r + 4) this.kill(p, how);
  },

  // Arranca pedaços da laje em volta do ponto: tábua perde 3 casas; tijolo, 2.
  quebra(x, y) {
    const r = Math.floor(y / 16), c = Math.floor(x / 16), lado = x % 16 < 8 ? -1 : 1; let foi = false;
    for (const d of this.cell(c, r) === '#' ? [0, lado] : [0, -1, 1]) {
      const k = c + d, ch = k >= 0 && k < this.cols && this.grid[r] ? this.grid[r][k] : '.'; if (ch === '.') continue;
      this.grid[r][k] = '.'; this.crumbs.push({ x: k * 16, y: r * 16, vy: -70 - Math.random() * 70, ch }); foi = true;
    }
    if (foi) { const s = this.standing(); if (s.length) this.spots = s; }
  },

  // ---------- robôs ----------
  // Procura o caminho pelas casas livres e devolve um ponto alguns passos à frente.
  path(p, tx, ty) {
    const r0 = Math.max(0, Math.floor(this.cam / 16) - 3), rows = Math.min(this.grid.length, r0 + Math.max(18, Math.ceil(this.H / 16))) - r0;
    const tela = this.cols <= 40 && this.W === this.cols * 16, c0 = tela ? 0 : Math.max(0, Math.min(this.cols - 24, Math.floor(this.camX / 16) - 2)), n = tela ? this.cols : Math.min(30, this.cols - c0), cN = c0 + n - 1; // só as colunas da tela
    const B = this.busca = this.busca || { dist: new Int16Array(0), cost: null, livre: null, fila: [] };
    if (B.dist.length !== rows * n) { B.dist = new Int16Array(rows * n); B.cost = new Uint8Array(rows * n); B.livre = new Uint8Array(rows * n); }
    const { dist, cost, livre, fila } = B, id = (c, r) => (r - r0) * n + c - c0; dist.fill(-1);
    const inside = (r) => r >= r0 && r < r0 + rows;
    const tc = Math.max(c0, Math.min(cN, Math.floor(tx / 16))), tr = Math.max(r0, Math.min(r0 + rows - 1, Math.floor(ty / 16)));
    // Passar por cima de buraco, vidro ou alto demais custa caro: o caminho prefere onde há apoio embaixo.
    for (let c = c0; c <= cN; c++) for (let r = r0 + rows - 1, gap = 9; r >= r0; r--) {
      const ch = this.grid[r][c], k = id(c, r); gap = ch === '^' ? 9 : ch === '#' || ch === '=' || ch === 'B' ? 0 : gap + 1;
      cost[k] = gap <= 4 ? 1 : 5; livre[k] = ch === '#' || ch === '^' ? 0 : 1;
    }
    // Uma lista só, reaproveitada, com o número de cada casa: isso roda várias vezes por segundo para cada robô.
    const volta = this.wrap && n === this.cols; let fim = 0; fila[fim++] = id(tc, tr); dist[fila[0]] = 0;
    for (let i = 0; i < fim; i++) {
      const k0 = fila[i], x = k0 % n, y = (k0 - x) / n, d = dist[k0];
      for (let z = 0; z < 4; z++) {
        let nx = x + (z === 0 ? 1 : z === 1 ? -1 : 0); const ny = y + (z === 2 ? 1 : z === 3 ? -1 : 0);
        if (nx < 0 || nx >= n) { if (!volta) continue; nx = (nx + n) % n; }
        if (ny < 0 || ny >= rows) continue;
        const k = ny * n + nx; if (!livre[k]) continue;
        const nd = d + cost[k]; if (dist[k] >= 0 && dist[k] <= nd) continue;
        dist[k] = nd; fila[fim++] = k;
      }
    }
    let c = Math.max(c0, Math.min(cN, Math.floor(p.x / 16))), r = Math.max(r0, Math.min(r0 + rows - 1, Math.floor(p.y / 16)));
    const here = dist[id(c, r)];
    let sx = 0, sy = 0;
    for (let k = 0; k < 4; k++) {
      let best = dist[id(c, r)], go = null;
      for (const [a, b] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
        const nc = this.wrap ? (c + a + this.cols) % this.cols : c + a, nr = r + b;
        if (nc < c0 || nc > cN || !inside(nr)) continue;
        const d = dist[id(nc, nr)];
        if (d >= 0 && (best < 0 || d < best)) { best = d; go = [nc, nr, a, b]; }
      }
      if (!go) break;
      c = go[0]; r = go[1]; sx += go[2]; sy += go[3];
    }
    return { dx: sx, dy: sy, dist: here < 0 ? 999 : here };
  },
  goTo(p, tx, ty) {
    const n = this.path(p, tx, ty), near = n.dist < 2;
    const raw = near ? tx - p.x : n.dx;
    p.ix = Math.abs(raw) > (near ? 4 : 0) ? Math.sign(raw) : 0; p.iy = 0; p.hold = true;
    const d = p.ix || p.fx, ahead = p.x + d * 13;
    const holeAhead = () => { for (let y = p.y + 8; y < this.cam + this.H; y += 16) { const ch = this.at(ahead, y); if (ch === '^') return true; if (ch !== '.') return false; } return true; };
    const wall = this.at(p.x + d * 11, p.y) === '#';
    if (p.grounded) {
      if ((n.dy < 0 && (n.dx === 0 || n.dy <= -2 || Math.random() < .5)) || (p.ix && (wall || holeAhead()))) this.press(p);
      else if (n.dy > 1 && this.at(p.x, p.y + 8) === '=') { p.iy = 1; this.press(p); }
    } else if (p.vy > -30 && p.left > 0 && (n.dy < 0 || holeAhead())) this.press(p);
    return n.dist;
  },
  // Foge para o lugar mais longe de tudo que assusta.
  flee(p, scary) {
    if (!p.goal || p.goalT < clock) {
      let best = -1e9; p.goal = this.spots[Math.floor(Math.random() * this.spots.length)];
      for (let i = 0; i < 9; i++) {
        const s = this.spots[Math.floor(Math.random() * this.spots.length)];
        let v = -Math.hypot(s.x - p.x, s.y - p.y) * .35 + Math.random() * 20;
        for (const q of scary) v += Math.min(130, Math.hypot(s.x - q.x, s.y - q.y));
        if (v > best) { best = v; p.goal = s; }
      }
      p.goalT = clock + .7 + Math.random() * .7;
    }
    this.goTo(p, p.goal.x, p.goal.y);
  },
  botMove(p) {
    p.hold = true;
    this.mode.bot(this, p);
    // Serra chegando: pula.
    for (const s of this.saws) if (p.grounded && Math.abs(s.x - p.x) < 30 && Math.abs(s.y - p.y) < 18 && Math.random() < .5) this.press(p);
  },
  botPush(p, foe, chance) {
    if (foe && p.cool <= 0 && Math.abs(foe.y - p.y) < 9 && Math.abs(foe.x - p.x) < 34 && Math.random() < chance) { p.ix = Math.sign(foe.x - p.x) || p.fx; p.fx = p.ix; p.wantDash = .1; }
  },

  // ---------- celular e placar ----------
  ui(p) {
    const m = this.mode, par = this.duplas() && p.par ? ` | dupla com ${p.par.name}` : '', info = phase === 'play' && !p.alive ? (p.back > 0 ? 'já volta!' : 'fora! espera a próxima') : this.todas() ? `coroas: ${p.score} | ${this.andamento().toLowerCase()}` : `coroa: ${p.score} de ${this.pieces}${par}`;
    const act = m && m.rotulo ? m.rotulo(p) : p.vo ? 'CHINELÃO' : p.ammo ? `CHINELO x${p.ammo}` : m && m.golpe || 'EMPURRÃO', pulo = m && m.topo ? m.golpe || 'EMPURRÃO' : m && m.botao || 'PULO';
    return { side: true, info, act, pulo, um: act === pulo, so: m && m.so || '', cruz: !!(m && m.cruz) }; // um: os dois botões fariam a mesma coisa, então aparece um só
  },
  hud(p) {
    const copia = (o) => { const c = document.createElement('canvas'); c.width = o.width; c.height = o.height; c.getContext('2d').drawImage(o, 0, 0); return c; };
    if (!this.todas()) return copia(this.coroaDe(p));
    const f = document.createDocumentFragment(), c = copia(this.crown(5)); c.className = 'mini'; f.append(c, 'x' + p.score); return f;
  },
  hudChave(p) { return this.todas() ? 't' + p.score : `${p.score}/${this.need}/${this.piece ? '' : p.wins || 0}`; }, // muda quando a coroa do placar precisa ser refeita
  coroaDe(p) { return this.crown(p.score, this.need > 1 && !this.piece ? p.wins || 0 : 0, this.need); },
  // Coroa de verdade, partida em 5 pedaços que se encaixam. n: quantos já tem; so: desenha só aquele pedaço.
  coroas: new Map(),
  crown(n, wins = 0, need = 0, so = -1) {
    const chave = `${n}/${wins}/${need}/${so}`, pronta = this.coroas.get(chave); if (pronta) return pronta;
    const cv = document.createElement('canvas'); cv.width = 27; cv.height = need > 1 ? 20 : 16; const s = cv.getContext('2d');
    const pontas = [[2, 5], [7, 3], [13, 1], [19, 3], [24, 5]], de = (x) => (x < 5 ? 0 : x < 10 ? 1 : x < 17 ? 2 : x < 22 ? 3 : 4), cheio = new Map();
    for (let y = 1; y < 15; y++) for (let x = 1; x < 26; x++) {
      const i = de(x), [px, py] = pontas[i], lado = y > 11 ? 2 : y > 8 ? 1 : 0, bola = Math.abs(x - px) < 2 && y >= py && y < py + 2;
      const dente = y >= py + 2 && Math.abs(x - px) <= (y - py - 1) * .5, corpo = y >= 10;
      if ((bola || dente || corpo) && x > lado && x < 26 - lado) cheio.set(y * 27 + x, bola ? 'b' : y === 11 || y === 14 ? 'e' : y > 11 && Math.abs(x - [4, 8, 13, 18, 22][i]) < 1 ? 'j' : x < px ? 'l' : 'o');
    }
    for (const [k, t] of cheio) {
      const x = k % 27, y = k / 27 | 0, i = de(x), on = so >= 0 || i < n; if (so >= 0 && i !== so) continue;
      s.globalCompositeOperation = 'destination-over'; s.fillStyle = '#1d1430'; s.fillRect(x - 1, y, 3, 1); s.fillRect(x, y - 1, 1, 3);
      s.globalCompositeOperation = 'source-over'; s.fillStyle = on ? { b: '#fff3b0', e: '#c97716', j: i % 2 ? '#4fe3dc' : '#ff5a4e', l: '#ffe27a', o: '#ffc02e' }[t] : t === 'e' ? '#43395a' : t === 'b' ? '#7a6d90' : '#5d5170'; s.fillRect(x, y, 1, 1);
    }
    // Bolinhas: rodadas vencidas nesta prova.
    if (need > 1) for (let i = 0; i < need; i++) { const x = 14 - need * 3 + i * 6; s.fillStyle = '#1d1430'; s.fillRect(x, 16, 5, 4); s.fillStyle = i < wins ? '#7dff8a' : '#5d5170'; s.fillRect(x + 1, 17, 3, 2); }
    this.coroas.set(chave, cv); return cv;
  },
  big() {
    const m = this.mode;
    if (this.todas()) {
      const lista = () => this.placar().map((p) => `${p.name} ${p.score}`).join('  ');
      if (phase === 'count') return [m.name, `${m.tip}\n${this.andamento()}: vale uma coroa`];
      if (phase === 'end' && result) return [result.name, `ganhou uma coroa!\n${lista()}`];
      if (phase === 'champ') return [result.name, `GANHOU COM ${result.score} COROA${result.score > 1 ? 'S' : ''}!\n${lista()}`];
    }
    if (phase === 'count' && MALUCA.carta) return [m.name, `${m.tip}\n${MALUCA.carta.nome}${MALUCA.alvo ? ' para ' + MALUCA.alvo.name : ' para todo mundo'}!`];
    if (phase === 'end' && result && this.piece && result.par && (m.dupla || this.duplas())) return [`${result.name} e ${result.par.name}`, `a dupla ${DUPLA.cores[result.time][2]} levou um pedaço da coroa` + (this.recado && '\n' + this.recado)];
    if (phase === 'end' && result && this.piece && (this.recado || MALUCA.vale('dobro', result))) return [result.name, `${MALUCA.vale('dobro', result) ? 'levou 2 pedaços' : 'ganhou um pedaço'} da coroa: ${result.score} de ${this.pieces}` + (this.recado && '\n' + this.recado)];
    if (phase === 'champ' && this.reis) return [this.reis.map((p) => p.name).join(' e '), 'VIRARAM OS REIS DA LAJE!'];
    if (phase === 'count') return [m.name, `${m.tip}\n${this.need > 1 && this.series && this.series.round >= this.limite ? 'Rodada decisiva: quem vencer leva o pedaço!' : this.need > 1 ? `Rodada ${this.series ? this.series.round : 1}: vença ${this.need} para levar o pedaço` : 'Vale um pedaço da coroa'}`];
    if (phase === 'end') return !result ? ['NINGUÉM!', 'Essa rodada não valeu'] : this.piece ? [result.name, `ganhou um pedaço da coroa: ${result.score} de ${this.pieces}`] : [result.name, `venceu a rodada: ${result.wins} de ${this.need}`];
    if (phase === 'champ') return [result.name, 'VIROU O REI DA LAJE!'];
    return ['', ''];
  },

  // ---------- desenho ----------
  art() {
    this.ceus = this.ceus || {}; if ((this.sky = this.ceus[this.W]) || this.W > 480 && this.tile && (!this.mode || this.mode.pinta)) return; // um fundo para cada largura de tela
    const cvs = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; };
    const rng = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Entardecer, noite, manhã e chuva: morro com casas ao fundo.
    const themes = [
      { sky: ['#40245c', '#7c3468', '#c9505c', '#f08a4b'], hill: '#4a2350', far: ['#5d2c5c', '#6b3263', '#55295a'], near: ['#3a1d47', '#43214d', '#331a42'], win: '#ffc65c', sun: '#ffd98a', haze: 'rgba(52,28,72,.72)' },
      { sky: ['#0f1030', '#171a45', '#222861', '#2f3a7a'], hill: '#141736', far: ['#1e2350', '#242a5c', '#1a1f47'], near: ['#11132e', '#151837', '#0e1028'], win: '#ffd23f', sun: '#e8ecff', haze: 'rgba(16,18,46,.62)' },
      { sky: ['#4aa8e0', '#78c4ea', '#a8dcef', '#d8f0ee'], hill: '#4f9a78', far: ['#e0a07a', '#d98a6c', '#e8bd8a'], near: ['#b8685a', '#c67a5c', '#a85a56'], win: '#6b4458', sun: '#fff6c8', haze: 'rgba(188,224,238,.74)' },
      { sky: ['#3a4258', '#4a546c', '#5d6980', '#74808f'], hill: '#38414f', far: ['#4f5668', '#575f70', '#474e60'], near: ['#343a4b', '#3c4354', '#2e3443'], win: '#ffcf73', sun: null, haze: 'rgba(44,52,70,.7)' },
    ];
    this.sky = this.ceus[this.W] = themes.map((t, k) => cvs(this.W, this.H, (s) => {
      const rnd = rng(31 + k * 97);
      t.sky.forEach((c, i) => { s.fillStyle = c; s.fillRect(0, i * 42, this.W, 120); });
      for (let i = 1; i < 4; i++) { s.fillStyle = t.sky[i]; for (let x = 0; x < this.W; x += 4) if ((x / 4) % 2) s.fillRect(x, i * 42 - 3, 4, 3); }
      if (t.sun) { s.fillStyle = t.sun; for (let y = -14; y <= 14; y++) { const w = Math.floor(Math.sqrt(196 - y * y)); s.fillRect(300 - w, 46 + y, w * 2, 1); } }
      if (k === 1) for (let i = 0; i < 60; i++) { s.fillStyle = i % 4 ? '#8f98d8' : '#fff'; s.fillRect(rnd() * this.W | 0, rnd() * 110 | 0, 1, 1); }
      s.fillStyle = t.hill; for (let x = 0; x < this.W; x += 2) s.fillRect(x, 104 - Math.sin(x / 70 + k) * 22 - Math.sin(x / 23) * 4 | 0, 2, 200);
      const houses = (cols, base, spread, size) => { for (let y = base; y < this.H + 20; y += spread) for (let x = -8 - rnd() * 12; x < this.W; ) {
        const w = size + rnd() * size | 0, h = size + rnd() * 10 | 0, X = x | 0, Y = y - rnd() * 10 | 0;
        s.fillStyle = cols[rnd() * 3 | 0]; s.fillRect(X, Y, w, h + 30);
        s.fillStyle = 'rgba(0,0,0,.18)'; s.fillRect(X, Y, w, 2);
        for (let i = 4; i < w - 4; i += 8) if (rnd() < .45) { s.fillStyle = t.win; s.fillRect(X + i, Y + 7, 3, 4); }
        const r = rnd(); if (r < .2) { s.fillStyle = '#3f7fc4'; s.fillRect(X + 3, Y - 6, 8, 6); s.fillStyle = '#6aa5e0'; s.fillRect(X + 3, Y - 6, 8, 1); }
        else if (r < .35) { s.fillStyle = '#1d1430'; s.fillRect(X + w / 2 | 0, Y - 9, 1, 9); s.fillRect((X + w / 2 | 0) - 3, Y - 8, 7, 1); }
        x += w + rnd() * 5;
      } };
      houses(t.far, 100, 22, 13); houses(t.near, 160, 26, 20);
      // Névoa: apaga o fundo para os bonecos e as plataformas saltarem.
      s.fillStyle = t.haze; s.fillRect(0, 0, this.W, this.H);
    }));
    const brick = (top, k) => cvs(16, 16, (s) => {
      const rnd = rng(7 + k * 13), reds = ['#c4583f', '#b84e3a', '#cf6647', '#ad4636'];
      s.fillStyle = '#8a3b34'; s.fillRect(0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4) for (let x = (y / 4) % 2 ? -4 : 0; x < 16; x += 8) { s.fillStyle = reds[rnd() * 4 | 0]; s.fillRect(x, y, 7, 3); }
      if (top) { s.fillStyle = '#e8dcc8'; s.fillRect(0, 0, 16, 3); s.fillStyle = '#b9a994'; s.fillRect(0, 3, 16, 1); }
    });
    this.tile = { top: [0, 1, 2].map((k) => brick(true, k)), in: [0, 1, 2].map((k) => brick(false, k)) };
    this.tile['='] = cvs(16, 16, (s) => { s.fillStyle = '#1d1430'; s.fillRect(0, 0, 16, 6); s.fillStyle = '#e0a24a'; s.fillRect(0, 0, 16, 4); s.fillStyle = '#f2c273'; s.fillRect(0, 0, 16, 1); s.fillStyle = '#a8702e'; s.fillRect(7, 1, 1, 3); s.fillRect(15, 0, 1, 4); });
    this.tile.I = cvs(16, 16, (s) => { s.fillStyle = '#1d1430'; s.fillRect(0, 0, 16, 7); s.fillStyle = '#e4ecf7'; s.fillRect(0, 0, 16, 6); s.fillStyle = '#ffffff'; s.fillRect(0, 0, 16, 2); s.fillStyle = '#b4c2d8'; s.fillRect(15, 0, 1, 6); for (const [x, y] of [[3, 3], [8, 4], [12, 3], [6, 2]]) s.fillRect(x, y, 1, 1); });
    this.tile['^'] = cvs(16, 16, (s) => { [[0, 9], [4, 5], [8, 8], [12, 4]].forEach(([x, y], i) => { for (let k = 0; k < 16 - y; k++) { const w = Math.min(4, 1 + (k >> 1)); s.fillStyle = i % 2 ? '#8ff0c8' : '#d8fff0'; s.fillRect(x + ((4 - w) >> 1), y + k, w, 1); } s.fillStyle = '#3aa884'; s.fillRect(x + 2, y + 4, 1, 12 - y + 4); }); });
    this.tile.B = cvs(16, 16, (s) => { s.fillStyle = '#1d1430'; s.fillRect(0, 0, 16, 16); s.fillStyle = '#7fd0f0'; s.fillRect(1, 1, 14, 6); s.fillStyle = '#fff'; for (let i = 2; i < 15; i += 4) s.fillRect(i, 1, 2, 6); s.fillStyle = '#c9cfdd'; for (let y = 8; y < 15; y += 2) s.fillRect(2 + (y % 4 ? 1 : 0), y, 11, 1); });
    this.shoe = pixels(['.kkkkkkk.', 'kwrwwwwwk', 'kwwrwwwwk', 'kwrwwwwwk', '.kkkkkkk.'], { k: '#1d1430', w: '#4fe3dc', r: '#ff5a4e' });
    this.gas = pixels(['...gggg...', '...g..g...', '.kkkkkkkk.', 'kbbbbbbbbk', 'kblbbbbbbk', 'kblbbbbbbk', 'kblwwwwbbk', 'kblwwwwbbk', 'kblbbbbbbk', 'kblbbbbbbk', 'kbbbbbbbbk', '.kkkkkkkk.'], { g: '#c9cfdd', k: '#1d1430', b: '#3f7fd6', l: '#9cc8ff', w: '#fff3df' });
    this.gold = pixels(['.k..kk..k.', 'kykkyykkyk', 'kyykyykyyk', 'kyyyyyyyyk', 'kyryyyyryk', 'kooooooook', '.kkkkkkkk.'], { k: '#1d1430', y: '#ffd23f', o: '#e08a1e', r: '#ff5a4e' });
    this.coin = pixels(['.kkkk.', 'kyyyyk', 'kywyok', 'kywyok', 'kyyook', '.kkkk.'], { k: '#1d1430', y: '#ffd23f', w: '#fff3df', o: '#e08a1e' });
    this.rocket = pixels(['..kk..', '.krrk.', 'krrrrk', 'kwwwwk', 'krrrrk', 'kwwwwk', 'krrrrk', '.kkkk.'], { k: '#1d1430', r: '#ff5a4e', w: '#fff3df' });
    this.disc = [0, 1].map((k) => cvs(22, 22, (s) => { s.translate(11, 11); for (let i = 0; i < 10; i++) { s.save(); s.rotate((i + k / 2) * .628); s.fillStyle = '#1d1430'; s.fillRect(-2, -11, 5, 6); s.fillStyle = '#e8ecf5'; s.fillRect(-1, -10, 3, 5); s.restore(); } for (let y = -8; y <= 8; y++) { const w = Math.floor(Math.sqrt(64 - y * y)); s.fillStyle = '#aab2c5'; s.fillRect(-w, y, w * 2, 1); } s.fillStyle = '#ff5a4e'; s.fillRect(-3, -3, 6, 6); }));
  },
  casa(g, c, r, ch, dx = 0) {
    const isopor = this.mode.isopor, im = ch === '#' ? (this.cell(c, r - 1) !== '#' ? this.tile.top : this.tile.in)[(c * 7 + r * 5) % 3] : this.tile[ch === '=' && isopor ? 'I' : ch], x = c * 16 + dx, y = r * 16;
    if (ch === '#') { // contorno só nas bordas expostas
      g.fillStyle = '#1d1430';
      if (this.cell(c - 1, r) !== '#') g.fillRect(x - 1, y - 1, 1, 18); if (this.cell(c + 1, r) !== '#') g.fillRect(x + 16, y - 1, 1, 18);
      if (this.cell(c, r - 1) !== '#') g.fillRect(x, y - 1, 16, 1); if (this.cell(c, r + 1) !== '#') g.fillRect(x, y + 16, 16, 1);
    } else if (ch === '=') { g.fillStyle = '#1d1430'; g.fillRect(x - 1, y - 1, 18, isopor ? 8 : 7); }
    g.drawImage(im, x, y);
  },
  tremendo: [],
  camada() {
    const L = this.mapa = this.mapa || { cv: document.createElement('canvas'), casas: [], modo: null }, G = this.grid, treme = this.mode.shaking, troca = []; let i = 0, tudo = L.modo !== this.mode || L.de !== G || L.casas.length !== G.length * this.cols;
    this.tremendo.length = 0;
    for (let r = 0; r < G.length; r++) for (let c = 0; c < this.cols; c++, i++) {
      let ch = G[r][c]; if (treme && ch !== '.' && treme.call(this.mode, this, c, r)) { this.tremendo.push([c, r, ch]); ch = '.'; }
      if (L.casas[i] !== ch) { L.casas[i] = ch; if (tudo) continue; troca.push(c, r); if (troca.length > 60 || (this.wrap && (c === 0 || c === this.cols - 1))) tudo = true; }
    }
    if (!tudo && !troca.length) return L.cv;
    if (troca.length && L.de === G) this.quebrou = G;
    L.casas.length = i; L.modo = this.mode; L.de = G; const w = this.cols * 16 + 2, h = G.length * 16 + 2, s = L.cv.getContext('2d');
    const poe = (c, r) => { const ch = c >= 0 && c < this.cols && r >= 0 && L.casas[r * this.cols + c]; if (ch && ch !== '.') this.casa(s, c, r, ch); };
    if (tudo) {
      if (L.cv.width !== w || L.cv.height !== h) { L.cv.width = w; L.cv.height = h; } else s.clearRect(0, 0, w, h);
      s.save(); s.translate(1, 1); for (let k = 0; k < i; k++) poe(k % this.cols, k / this.cols | 0); s.restore(); return L.cv;
    }
    // Quebrou só um pedaço: refaz aquela casa e a de baixo (que pode ganhar o acabamento de cima).
    for (let t = 0; t < troca.length; t += 2) for (const r of [troca[t + 1], troca[t + 1] + 1]) {
      const c = troca[t]; s.save(); s.translate(1, 1); s.beginPath(); s.rect(c * 16 - 1, r * 16 - 1, 18, 18); s.clip(); s.clearRect(c * 16 - 1, r * 16 - 1, 18, 18);
      for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) poe(x, y); s.restore();
    }
    return L.cv;
  },
  // Deixa prontos os fundos de uma largura sem mexer na prova atual.
  artDe(w, h) { const a = this.W, b = this.H; this.W = w; this.H = h; this.art(); this.W = a; this.H = b; this.art(); },
  img(im, x, y) { g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); },
  spin(im, x, y, a) { g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(a); g.drawImage(im, -im.width / 2 | 0, -im.height / 2 | 0); g.restore(); },
  draw() {
    this.art();
    if (this.mode.pinta) {
      this.mode.pinta(this);
      for (const q of parts) { g.fillStyle = q.color; if (this.mode.fina) { g.beginPath(); g.arc(q.x, q.y, 1.6, 0, 6.29); g.fill(); } else g.fillRect(Math.round(q.x), Math.round(q.y - this.cam), 2, 2); }
      const z = this.W / 480, W = this.W, H = this.H; if (z > 1) { g.save(); g.scale(z, z); this.W = 480; this.H = 270; } // coroa e campeão do mesmo tamanho em qualquer câmera
      if (phase === 'end' && result && this.piece) this.showPiece();
      if (phase === 'champ') this.showKing();
      if (z > 1) { g.restore(); this.W = W; this.H = H; }
      return;
    }
    const cx = Math.round(this.camX), m = cx * .25 % (this.W * 2);
    if (cx) for (let i = 0; i < 3; i++) { const x = Math.round(i * this.W - m); if (x > this.W || x < -this.W) continue; if (i % 2) { g.save(); g.translate(x + this.W, 0); g.scale(-1, 1); g.drawImage(this.sky[this.theme], 0, 0); g.restore(); } else g.drawImage(this.sky[this.theme], x, 0); }
    else g.drawImage(this.sky[this.theme], 0, 0);
    if (this.theme === 3) { g.fillStyle = 'rgba(200,220,255,.35)'; for (let i = 0; i < 36; i++) g.fillRect(((i * 53 * 2.4 + clock * -60) % this.W + this.W) % this.W | 0, (i * 37 + clock * 330) % this.H | 0, 1, 6); }
    if (this.mode.atras) this.mode.atras(this); // atrás do mapa
    g.save();
    const sx = shake > 0 ? Math.round((Math.random() - .5) * shake) : 0, cam = Math.round(this.cam);
    g.translate(sx - cx, -cam);
    // O mapa fica pronto numa imagem só; ela é refeita quando alguma casa muda. As casas tremendo vão por cima.
    if (this.cols > 30 && this.quebrou === this.grid) { // mapa comprido que está quebrando: sai mais barato desenhar só o que aparece
      this.tremendo.length = 0;
      for (let r = Math.max(0, Math.floor(cam / 16)), r1 = Math.min(this.grid.length, r + Math.ceil(this.H / 16) + 1); r < r1; r++) for (let c = Math.floor(cx / 16), c1 = Math.min(this.cols, c + Math.ceil(this.W / 16) + 1); c < c1; c++) if (this.grid[r][c] !== '.') this.casa(g, c, r, this.grid[r][c]);
    } else {
      const mapa = this.camada(), mx = Math.max(0, cx - 1), my = Math.max(0, cam - 1), mw = Math.min(mapa.width - mx, this.W + 3), mh = Math.min(mapa.height - my, this.H + 3);
      g.drawImage(mapa, mx, my, mw, mh, mx - 1, my - 1, mw, mh);
    }
    for (const [c, r, ch] of this.tremendo) this.casa(g, c, r, ch, Math.round(Math.sin(clock * 60 + c)));
    for (const c of this.crumbs) g.drawImage(this.mode.isopor ? this.tile.I : c.ch === '=' ? this.tile['='] : this.tile.in[0], c.x, c.y | 0);
    for (const s of this.saws) {
      g.strokeStyle = 'rgba(29,20,48,.5)'; g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.x1, s.y1); g.stroke();
      this.img(this.disc[Math.floor(clock * 20) % 2], s.x, s.y);
    }
    if (this.mode.under) this.mode.under(this);
    for (const s of this.shoes) s.stuck ? this.img(this.shoe, s.x, s.y) : this.spin(this.shoe, s.x, s.y, Math.floor(clock * 24) * Math.PI / 4);
    for (const p of players) if (p.alive && !p.longe) this.drawBody(p);
    if (this.mode.over) this.mode.over(this);
    for (const b of this.booms) { const k = b.t / .35, r = b.r * (.5 + k * .6); g.globalAlpha = 1 - k; for (const [c, z] of [['#ff5a2e', 1], ['#ffb02e', .7], ['#fff3df', .4]]) { g.fillStyle = c; g.beginPath(); g.arc(b.x, b.y, r * z, 0, 7); g.fill(); } g.globalAlpha = 1; }
    for (const q of parts) { g.fillStyle = q.color; g.fillRect(Math.round(q.x), Math.round(q.y), 2, 2); }
    if (this.flood !== null) {
      const y = Math.round(this.flood);
      g.fillStyle = 'rgba(63,150,230,.75)'; g.fillRect(0, y + 2, this.W, 400);
      g.fillStyle = '#d8f0ff'; for (let x = 0; x < this.W; x += 8) g.fillRect(x, y + Math.round(Math.sin(clock * 5 + x / 14) * 2), 8, 2);
    }
    g.restore();
    if (phase === 'end' && result && this.piece) this.showPiece();
    if (phase === 'champ') this.showKing();
  },
  drawBody(p) {
    const running = p.grounded && Math.abs(p.vx) > 20, im = spriteOf(p, running ? passoOf(p) : p.grounded ? 0 : 1), x = Math.round(p.x), y = Math.round(p.y);
    let w = BW, h = BH;
    if (p.squash > 0) { w += 5; h -= 5; } else if (!p.grounded && p.vy < -60) { w -= 4; h += 2; }
    if (p.dash > 0) { g.globalAlpha = .4; g.drawImage(im, x - BW / 2 - Math.sign(p.vx) * 8, y + 8 - BH); g.globalAlpha = 1; }
    for (const ox of this.wrap && (x < 17 || x > this.W - 17) ? [0, x < 17 ? this.W : -this.W] : [0]) g.drawImage(im, x - (w >> 1) + ox, y + 8 - h, w, h);
    if (p.safe > 0) bolha(g, x, y - 4, p);
    if (p.stun > 0) { g.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) g.fillRect(x + Math.round(Math.cos(clock * 9 + i * 2.1) * 8), y - 15 + Math.round(Math.sin(clock * 9 + i * 2.1) * 2), 2, 2); }
  },
  showPiece() {
    const n = result.score, k = Math.min(1, phaseT / .5), z = 5, w = 27 * z, h = 16 * z, x = (this.W - w) / 2 | 0, y = 126;
    g.fillStyle = 'rgba(29,20,48,.7)'; g.fillRect(x - 10, y - 8, w + 20, h + 16);
    if (this.todas()) return g.drawImage(this.crown(5), x, y - Math.round((1 - k * k) * 90), w, h);
    g.drawImage(this.crown(k < 1 ? n - 1 : n), x, y, w, h);
    if (k < 1) g.drawImage(this.crown(0, 0, 0, n - 1), x, y - Math.round((1 - k * k) * 90), w, h); // o pedaço novo desce e encaixa
  },
  showKing() {
    g.fillStyle = 'rgba(29,20,48,.72)'; g.fillRect(0, 0, this.W, this.H);
    const b = Math.abs(Math.sin(clock * 4)) * 8 | 0, x = this.W / 2;
    (this.reis || [result]).forEach((p, i, v) => { const X = x + (v.length > 1 ? i * 110 - 55 : 0), y = i ? 8 - b : b; g.drawImage(makeSprite(p.fant, p.skin), X - 59, 130 - y, 118, 108); g.drawImage(this.crown(5), X - 34, 119 - y, 68, 40); });
    for (const q of parts) { g.fillStyle = q.color; g.fillRect(Math.round(q.x * .8), Math.round(q.y * .8), 2, 2); }
  },
};
