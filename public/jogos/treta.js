'use strict';
// Treta na Laje: empurre todo mundo; o piso vai caindo. Último em pé leva a rodada.
const TRETA = {
  id: 'treta', name: 'Treta na Laje', tip: 'Empurre todo mundo da laje!',
  winsNeeded: 3,
  crumbleStart: 5, crumbleSlow: 0.36, crumbleFast: 0.16, warnTime: 1.1,

  start() {
    buildArena(14, 8, 72, 42);
    this.order = tiles.map((t) => ({ t, key: Math.max(Math.abs(t.c - 6.5) / 6.5, Math.abs(t.r - 3.5) / 3.5) * 10 + Math.random() * 2 }))
      .sort((a, b) => a.key - b.key).map((o) => o.t); // pop() tira de fora para dentro
    this.next = this.crumbleStart;
    const spin = Math.random() * 6.28;
    players.forEach((p, i) => {
      const a = spin + (i / players.length) * 6.28;
      p.x = OX + COLS * T / 2 + Math.cos(a) * 105; p.y = OY + ROWS * T / 2 + Math.sin(a) * 62;
      p.fx = -Math.cos(a); p.fy = -Math.sin(a);
    });
  },
  before() {
    if (phaseT < this.next || !this.order.length) return;
    const t = this.order.pop();
    t.s = 1; t.t = this.warnTime;
    this.next = phaseT + (this.order.length < 6 ? 0.9 : this.crumbleFast + (this.crumbleSlow - this.crumbleFast) * this.order.length / tiles.length);
    sfx('crack');
  },
  after() {
    let fell = false;
    for (const p of players) {
      if (!p.alive || solid(p.x, p.y + 3)) continue;
      dropPlayer(p); fell = true;
      const by = p.hitT > 0 ? p.hitBy : null;
      say(by ? `${by.name} derrubou ${p.name}` : `${p.name} caiu da laje`);
    }
    const live = players.filter((p) => p.alive);
    if (live.length > 1) { if (fell) refresh(); return; }
    const w = live[0] || null;
    if (w) w.score++;
    if (w && w.score >= this.winsNeeded) return champion(w);
    result = w; setPhase('end'); sfx('win');
    if (w) toPhone(w, { t: 'buzz', ms: [80, 40, 160] });
  },
  bot(p) {
    // Alvo de segurança: centro dos blocos que ainda estão firmes.
    let sx = 0, sy = 0, n = 0;
    for (const t of tiles) if (t.s === 0) { sx += OX + (t.c + .5) * T; sy += OY + (t.r + .5) * T; n++; }
    if (n) { sx /= n; sy /= n; } else { sx = p.x; sy = p.y; }
    const foe = nearest(p), best = foe ? Math.hypot(foe.x - p.x, foe.y - p.y) : 1e9;
    const ax = p.x + p.vx * .25 + p.ix * 12, ay = p.y + p.vy * .25 + p.iy * 12;
    const here = tileAt(p.x, p.y + 3), risky = !solid(ax, ay) || !here || here.s > 0;
    const gx = risky || !foe ? sx : foe.x, gy = risky || !foe ? sy : foe.y;
    const d = Math.hypot(gx - p.x, gy - p.y) || 1, wob = (Math.random() - .5) * .7;
    const nx = (gx - p.x) / d, ny = (gy - p.y) / d, sp = risky ? 1 : .8;
    p.ix = (nx - ny * wob) * sp; p.iy = (ny + nx * wob) * sp;
    if (!risky && foe && best < 46 && Math.random() < .35 && solid(p.x + nx * 40, p.y + ny * 40)) p.wantDash = .1;
  },
};
