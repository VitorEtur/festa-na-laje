'use strict';
// Pega a Coroa: leve a coroa até a base da sua cor 3 vezes, desviando das armadilhas.
const COROA = {
  id: 'coroa', name: 'Pega a Coroa', tip: 'Leve a coroa 3 vezes até a sua base!',
  // ---------- ajustes ----------
  goal: 3, timeLimit: 150,
  carrySpeed: 0.9, grabSafe: 1.3, respawnTime: 1.6, safeTime: 1.8,
  fireCycle: 3.4, fireWarn: 1.8, fireOn: 2.5, // no ciclo: apagada, avisando, pegando fogo
  gasSpeed: 70,
  ammo: 3, itemEvery: 5, itemMax: 2, shotSpeed: 250, shotLife: .8, shotForce: .85, // chinelo

  // Só metade de cada laje: a outra é a mesma girada, para ficar justo.
  maps: [
    { holes: [[4, 3], [4, 4]], fire: [[8, 2], [9, 2]], tanks: [[168, 112]], gas: [{ x0: 130, y0: 144, x1: 350, y1: 144 }], twinGas: false },
    { holes: [[8, 4]], fire: [[3, 3], [3, 4], [3, 5]], tanks: [[210, 98]], gas: [{ x0: 150, y0: 92, x1: 150, y1: 200 }], twinGas: true },
    { holes: [[6, 3], [6, 4]], fire: [[8, 4], [3, 5]], tanks: [[108, 112]], gas: [{ x0: 90, y0: 92, x1: 390, y1: 92 }], twinGas: true },
  ],
  bases: [[60, 54], [420, 234], [420, 54], [60, 234], [180, 54], [300, 234], [300, 54], [180, 234]],

  start() {
    buildArena(18, 9, 24, 36);
    const m = this.maps[Math.floor(Math.random() * this.maps.length)];
    const twin = (list) => list.concat(list.map(([c, r]) => [17 - c, 8 - r]));
    for (const [c, r] of twin(m.holes)) tiles[r * COLS + c].s = 3;
    this.fires = twin(m.fire).map(([c, r], i) => ({ c, r, x: OX + (c + .5) * T, y: OY + (r + .5) * T, off: i < m.fire.length ? 0 : this.fireCycle / 2 }));
    this.tanks = m.tanks.concat(m.tanks.map(([x, y]) => [480 - x, 288 - y]));
    this.gas = m.gas.map((g) => ({ ...g, k: 0 }));
    if (m.twinGas) this.gas.push(...m.gas.map((g) => ({ x0: 480 - g.x0, y0: 288 - g.y0, x1: 480 - g.x1, y1: 288 - g.y1, k: 0 })));
    this.moveGas(0);
    this.sudden = false; this.time = -1;
    this.crown = { x: 240, y: 144, vx: 0, vy: 0, by: null, lock: 0, wait: 0 };
    this.items = []; this.shots = []; this.nextItem = 3;
    this.newCrown(0);
    players.forEach((p, i) => { p.base = i; [p.x, p.y] = this.bases[i]; p.fx = 0; p.fy = p.y < 144 ? 1 : -1; p.respawn = 0; });
  },

  // ---------- regras ----------
  fireState(f) { const t = (clock + f.off) % this.fireCycle; return t > this.fireOn ? 2 : t > this.fireWarn ? 1 : 0; },
  moveGas(dt) {
    for (const g of this.gas) {
      const len = Math.hypot(g.x1 - g.x0, g.y1 - g.y0);
      g.k = (g.k + dt * this.gasSpeed / len) % 2;
      const k = g.k < 1 ? g.k : 2 - g.k;
      g.x = g.x0 + (g.x1 - g.x0) * k; g.y = g.y0 + (g.y1 - g.y0) * k;
    }
  },
  onFire(x, y) { return this.fires.find((f) => Math.abs(x - f.x) < 11 && Math.abs(y - f.y) < 11); },
  clearSpot(x, y) {
    for (const [dx, dy] of [[-13, -13], [13, -13], [-13, 13], [13, 13]]) if (!solid(x + dx, y + dy)) return false;
    if (this.fires.some((f) => Math.abs(x - f.x) < 22 && Math.abs(y - f.y) < 22)) return false;
    if (this.tanks.some(([a, b]) => Math.hypot(x - a, y - b) < 28)) return false;
    return !this.gas.some((g) => x > Math.min(g.x0, g.x1) - 24 && x < Math.max(g.x0, g.x1) + 24 && y > Math.min(g.y0, g.y1) - 24 && y < Math.max(g.y0, g.y1) + 24);
  },
  newCrown(wait) {
    const c = this.crown;
    for (let i = 0; i < 80; i++) {
      c.x = 110 + Math.random() * 260; c.y = 112 + Math.random() * 64;
      if (this.clearSpot(c.x, c.y)) break;
      c.x = 240; c.y = 120;
    }
    Object.assign(c, { vx: 0, vy: 0, by: null, lock: 0, wait });
  },
  dropCrown(vx, vy) { const c = this.crown; Object.assign(c, { by: null, vx, vy, lock: .35 }); refresh(); },
  respawn(p) {
    let x, y, i = 0;
    do { x = OX + 20 + Math.random() * (COLS * T - 40); y = OY + 50 + Math.random() * (ROWS * T - 100); }
    while (++i < 80 && (!this.clearSpot(x, y) || Math.hypot(x - this.crown.x, y - this.crown.y) < 70 || players.some((q) => q.alive && Math.hypot(x - q.x, y - q.y) < 32)));
    if (i >= 80) [x, y] = this.bases[p.base];
    resetBody(p); p.x = x; p.y = y; p.safe = this.safeTime;
    puff(x, y, 10, COLORS[p.skin].c); refresh();
  },
  die(p, how, fell) {
    const had = this.crown.by === p, by = p.hitT > 0 ? p.hitBy : null;
    if (had) this.dropCrown(0, 0);
    if (fell) dropPlayer(p); else { p.alive = false; puff(p.x, p.y, 18, COLORS[p.skin].c); sfx('fall'); toPhone(p, { t: 'buzz', ms: [60, 40, 220] }); }
    p.respawn = this.respawnTime;
    say(by ? `${by.name} mandou ${p.name} ${how[1]}` : `${p.name} ${how[0]}`);
    refresh();
  },
  onHit(by, to) {
    if (this.crown.by !== to) return;
    this.dropCrown(to.vx * .75 + (Math.random() - .5) * 90, to.vy * .75 + (Math.random() - .5) * 90);
    say(`${by.name} arrancou a coroa de ${to.name}!`);
  },
  // ---------- chinelo ----------
  action(p) {
    if (!p.ammo || this.crown.by === p) return false;
    // Mira com uma ajudinha: quem estiver quase na direção vira o alvo.
    let x = p.fx, y = p.fy, best = .94;
    for (const q of players) {
      if (q === p || !q.alive || q.safe > 0) continue;
      const dx = q.x + q.vx * .2 - p.x, dy = q.y + q.vy * .2 - p.y, d = Math.hypot(dx, dy) || 1, dot = (dx * p.fx + dy * p.fy) / d;
      if (d < 190 && dot > best) { best = dot; x = dx / d; y = dy / d; }
    }
    p.ammo--; p.safe = 0;
    this.shots.push({ x: p.x + x * 12, y: p.y + y * 12, vx: x * this.shotSpeed, vy: y * this.shotSpeed, by: p, life: this.shotLife });
    sfx('throw'); refresh();
    return true;
  },
  stepShots(dt) {
    if ((this.nextItem -= dt) <= 0) {
      this.nextItem = this.itemEvery;
      for (let i = 0; i < 40 && this.items.length < this.itemMax; i++) {
        const x = OX + 20 + Math.random() * (COLS * T - 40), y = OY + 50 + Math.random() * (ROWS * T - 100);
        if (this.clearSpot(x, y) && !players.some((p) => p.alive && Math.hypot(x - p.x, y - p.y) < 45)) { this.items.push({ x, y }); puff(x, y, 8, '#4fe3dc'); break; }
      }
    }
    this.items = this.items.filter((o) => {
      const p = players.find((q) => q.alive && !q.ammo && this.crown.by !== q && Math.hypot(q.x - o.x, q.y - o.y) < 18);
      if (!p) return true;
      p.ammo = this.ammo; sfx('join'); toPhone(p, { t: 'buzz', ms: 40 }); say(`${p.name} achou um chinelo!`); refresh();
      return false;
    });
    this.shots = this.shots.filter((s) => {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (this.tanks.some(([x, y]) => Math.hypot(s.x - x, s.y - y) < 15)) { puff(s.x, s.y, 5, '#fff3df'); return false; }
      const q = players.find((o) => o !== s.by && o.alive && o.safe <= 0 && Math.hypot(o.x - s.x, o.y - s.y) < 15);
      if (q) { shove(s.by, q, s.vx / this.shotSpeed, s.vy / this.shotSpeed, this.shotForce); q.dash = 0; return false; }
      return s.life > 0;
    });
  },
  canDash(p) { return this.crown.by !== p; },
  speed(p) { return this.crown.by === p ? this.carrySpeed : 1; },

  before(dt) { this.moveGas(dt); },
  after(dt) {
    const c = this.crown;
    for (const p of players) {
      if (p.base === undefined) { p.base = this.bases.findIndex((_, i) => !players.some((q) => q.base === i)); p.respawn = .5; } // chegou no meio
      if (!p.online) { if (p.alive) { p.alive = false; p.respawn = .5; if (c.by === p) this.dropCrown(0, 0); refresh(); } continue; }
      if (!p.alive) { if ((p.respawn -= dt) <= 0) this.respawn(p); continue; }
      this.bump(p, TUNE.radius);
      if (!solid(p.x, p.y + 3)) { this.die(p, ['caiu da laje', 'lá pra baixo'], true); continue; }
      if (p.safe > 0) continue;
      const f = this.onFire(p.x, p.y + 3);
      if (f && this.fireState(f) === 2) { this.die(p, ['virou churrasco', 'pra churrasqueira']); continue; }
      if (this.gas.some((g) => Math.hypot(g.x - p.x, g.y - p.y) < 15)) this.die(p, ['foi atropelado pelo botijão', 'pro botijão']);
    }
    this.stepShots(dt);
    this.stepCrown(dt);
    if (phase === 'play') this.stepTime();
  },
  // Caixa d'água é parede.
  bump(o, r) {
    for (const [x, y] of this.tanks) {
      const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) || 1, min = 13 + r;
      if (d < min) { o.x = x + dx / d * min; o.y = y + dy / d * min; }
    }
  },
  stepCrown(dt) {
    const c = this.crown;
    if (c.wait > 0) { if ((c.wait -= dt) <= 0) { sfx('join'); puff(c.x, c.y, 14, '#ffd23f'); } return; }
    if (c.by && (!players.includes(c.by) || !c.by.alive)) this.dropCrown(0, 0);
    if (c.by) {
      const p = c.by, [bx, by] = this.bases[p.base];
      c.x = p.x; c.y = p.y;
      if (Math.abs(p.x - bx) < 17 && Math.abs(p.y - by) < 17) this.capture(p);
      return;
    }
    c.lock -= dt; c.x += c.vx * dt; c.y += c.vy * dt;
    const k = Math.min(1, 4 * dt); c.vx -= c.vx * k; c.vy -= c.vy * k;
    this.bump(c, 6);
    if (!solid(c.x, c.y)) { puff(c.x, c.y, 8, '#ffd23f'); say('A coroa caiu! Já vem outra'); return this.newCrown(1); }
    if (c.lock > 0) return;
    const p = players.filter((q) => q.alive && q.stun <= 0 && Math.hypot(q.x - c.x, q.y - c.y) < 17)
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    if (!p) return;
    c.by = p; p.safe = this.grabSafe; p.dash = 0;
    sfx('crown'); toPhone(p, { t: 'buzz', ms: [40, 30, 40] }); say(`${p.name} pegou a coroa!`); refresh();
  },
  capture(p) {
    p.score++;
    for (let i = 0; i < 24; i++) puff(p.x, p.y, 1, COLORS[i % 8].c);
    if (p.score >= this.goal || this.sudden) return champion(p); // a coroa fica na cabeça de quem ganhou
    say(`${p.name} trouxe a coroa! ${p.score} de ${this.goal}`); sfx('win');
    toPhone(p, { t: 'buzz', ms: [80, 40, 160] });
    this.newCrown(1.2); refresh();
  },
  stepTime() {
    const left = Math.max(0, Math.ceil(this.timeLimit - phaseT));
    if (left === this.time) return;
    this.time = left;
    if (left) { $('clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; if (left <= 5) sfx('tick'); return; }
    const top = players.slice().sort((a, b) => b.score - a.score);
    if (top[0].score > top[1].score) return champion(top[0]);
    this.sudden = true; $('clock').textContent = 'ÚLTIMA!'; say('Empate! A próxima coroa vale o jogo'); sfx('go');
  },

  // ---------- robôs ----------
  danger(x, y) {
    if (!solid(x, y + 3)) return 3;
    let d = 0;
    const f = this.onFire(x, y + 3);
    if (f) d += this.fireState(f) ? 2 : .5;
    for (const g of this.gas) if (Math.hypot(g.x - x, g.y - y) < 27) d += 2;
    for (const [a, b] of this.tanks) if (Math.hypot(a - x, b - y) < 24) d += 1;
    return d;
  },
  bot(p) {
    const c = this.crown, mine = c.by === p;
    let gx = c.x, gy = c.y;
    const item = !p.ammo && !mine && this.items.find((o) => Math.hypot(o.x - p.x, o.y - p.y) < Math.min(90, Math.hypot(c.x - p.x, c.y - p.y)));
    if (item) { gx = item.x; gy = item.y; }
    else if (mine) [gx, gy] = this.bases[p.base];
    else if (c.by) { gx += c.by.vx * .3; gy += c.by.vy * .3; }
    const d = Math.hypot(gx - p.x, gy - p.y) || 1;
    let best = -1e9, bx = 0, by = 0;
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8, x = Math.cos(a), y = Math.sin(a);
      const s = (x * (gx - p.x) + y * (gy - p.y)) / d + (x * p.ix + y * p.iy) * .25 + Math.random() * .2
        - this.danger(p.x + x * 13, p.y + y * 13) * 1.5 - this.danger(p.x + x * 26, p.y + y * 26) * .7;
      if (s > best) { best = s; bx = x; by = y; }
    }
    const sp = d < 6 && !mine ? 0 : .86;
    p.ix = bx * sp; p.iy = by * sp;
    const foe = c.by && !mine ? c.by : nearest(p);
    if (mine || !foe || !foe.alive || foe.safe > 0) return;
    const fx = foe.x - p.x, fy = foe.y - p.y, fd = Math.hypot(fx, fy) || 1;
    if (p.ammo) { if (fd < 140 && Math.random() < (c.by ? .15 : .05)) { p.ix = fx / fd; p.iy = fy / fd; p.wantDash = .1; } return; }
    if (fd < 44 && Math.random() < (c.by ? .28 : .1) && this.danger(p.x + fx / fd * 34, p.y + fy / fd * 34) < 1.5) { p.ix = fx / fd; p.iy = fy / fd; p.wantDash = .1; }
  },

  // ---------- desenho ----------
  art() {
    if (this.crownArt) return;
    this.crownArt = pixels(['.k..kk..k.', 'kykkyykkyk', 'kyykyykyyk', 'kyyyyyyyyk', 'kyryyyyryk', 'kooooooook', '.kkkkkkkk.'], { k: '#1d1430', y: '#ffd23f', o: '#e08a1e', r: '#ff5a4e' });
    this.shoeArt = pixels(['..kkkkk...', '.kwwwwwkk.', 'kwrwwwwwwk', 'kwwrrwwwwk', 'kwrwwwwwwk', '.kwwwwwkk.', '..kkkkk...'], { k: '#1d1430', w: '#4fe3dc', r: '#ff5a4e' });
    const t = this.tankArt = document.createElement('canvas'); t.width = t.height = 30;
    const s = t.getContext('2d'), disc = (cx, cy, r, col) => { s.fillStyle = col; for (let y = -r; y <= r; y++) { const w = Math.floor(Math.sqrt(r * r - y * y)); s.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
    disc(14, 14, 14, '#1d1430'); disc(14, 14, 13, '#2f62a8'); disc(14, 13, 11, '#4b86cf'); disc(14, 13, 8, '#5f9ce2'); disc(14, 13, 3, '#2f62a8');
    s.fillStyle = '#a8d0ff'; s.fillRect(8, 6, 5, 2); s.fillRect(6, 8, 2, 3);
  },
  drawUnder() {
    this.art();
    for (const p of players) {
      if (p.base === undefined) continue;
      const [x, y] = this.bases[p.base], c = COLORS[p.skin], hot = this.crown.by === p && Math.floor(clock * 6) % 2;
      g.fillStyle = '#1d1430'; g.fillRect(x - 18, y - 18, 36, 36);
      g.fillStyle = hot ? '#fff3df' : c.c; g.fillRect(x - 17, y - 17, 34, 34);
      g.fillStyle = c.d; g.fillRect(x - 13, y - 13, 26, 26);
      for (let i = 0; i < this.goal; i++) { g.fillStyle = i < p.score ? '#ffd23f' : '#1d1430'; g.fillRect(x - 11 + i * 8, y - 3, 6, 6); }
    }
    for (const f of this.fires) {
      const st = this.fireState(f), x = f.x - 11, y = f.y - 11;
      g.fillStyle = '#1d1430'; g.fillRect(x, y, 22, 22);
      g.fillStyle = st === 2 ? '#ffb02e' : st === 1 ? (Math.floor(clock * 10) % 2 ? '#ff7a2e' : '#b5362b') : '#4a2430'; g.fillRect(x + 2, y + 2, 18, 18);
      g.fillStyle = '#8f8799'; for (let i = 0; i < 4; i++) g.fillRect(x + 3 + i * 5, y + 1, 2, 20);
    }
    for (const o of this.items) {
      g.fillStyle = 'rgba(79,227,220,.3)'; g.fillRect(o.x - 12 | 0, o.y - 12 | 0, 24, 24);
      this.drawShoe(o.x, o.y + Math.sin(clock * 5) * 2, -.5);
    }
    const c = this.crown;
    if (!c.by && c.wait <= 0) {
      const b = Math.round(Math.sin(clock * 5) * 2), glow = 13 + Math.round(Math.sin(clock * 5) * 2);
      g.fillStyle = 'rgba(255,210,63,.3)'; g.fillRect(c.x - glow | 0, c.y - glow | 0, glow * 2, glow * 2);
      g.drawImage(this.crownArt, Math.round(c.x) - 10, Math.round(c.y) - 9 + b, 20, 14);
    }
  },
  drawShoe(x, y, turn) {
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(turn); g.drawImage(this.shoeArt, -9, -6, 18, 13); g.restore();
  },
  drawOver() {
    for (const p of players) if (p.alive && p.ammo && this.crown.by !== p && !(p.safe > 0)) this.drawShoe(p.x + (p.fx < 0 ? -13 : 13), p.y + 3, p.fx < 0 ? 2.4 : .7);
    for (const s of this.shots) this.drawShoe(s.x, s.y, Math.floor(clock * 24) * Math.PI / 4);
    for (const [x, y] of this.tanks) { g.fillStyle = 'rgba(29,20,48,.35)'; g.fillRect(x - 13, y + 8, 30, 10); g.drawImage(this.tankArt, x - 15, y - 15); }
    for (const f of this.fires) {
      if (this.fireState(f) !== 2) continue;
      for (let i = 0; i < 6; i++) {
        const h = 9 + ((Math.sin(clock * 22 + i * 2.1 + f.c) + 1) * 7 | 0), x = f.x - 11 + i * 4 | 0;
        g.fillStyle = '#ff5a2e'; g.fillRect(x, f.y + 7 - h, 4, h);
        g.fillStyle = '#ffd23f'; g.fillRect(x + 1, f.y + 7 - (h >> 1), 2, h >> 1);
      }
    }
    for (const q of this.gas) {
      const x = Math.round(q.x), y = Math.round(q.y), up = q.x0 === q.x1, L = 13, W = 9; // deitado, atravessado ao caminho
      const w = up ? L : W, h = up ? W : L, r = Math.floor(clock * 14) % 6 * 3 - 9;
      g.fillStyle = 'rgba(29,20,48,.35)'; g.fillRect(x - w + 2, y - h + 5, w * 2, h * 2);
      g.fillStyle = '#1d1430'; g.fillRect(x - w, y - h, w * 2, h * 2);
      g.fillStyle = '#3f7fd6'; g.fillRect(x - w + 1, y - h + 1, w * 2 - 2, h * 2 - 2);
      g.fillStyle = '#9cc8ff';
      if (up) g.fillRect(x - w + 2, y + Math.max(-7, Math.min(5, r)), w * 2 - 4, 2); else g.fillRect(x + Math.max(-7, Math.min(5, r)), y - h + 2, 2, h * 2 - 4);
      g.fillStyle = '#c9cfdd'; if (up) g.fillRect(x + w - 1, y - 3, 4, 6); else g.fillRect(x - 3, y - h - 3, 6, 4);
    }
    const p = this.crown.by;
    if (p) g.drawImage(this.crownArt, Math.round(p.x) - 10, Math.round(p.y) - 26, 20, 14);
  },
};
