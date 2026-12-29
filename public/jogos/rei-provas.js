'use strict';
// As provas do Rei da Laje. J é o motor (rei.js).
// last: último vivo ganha. respawn: volta depois de X segundos. floodAt: quando a água começa a subir para ninguém enrolar.
const vivos = () => players.filter((p) => p.alive);
const perto = (p, list) => list.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
const relogio = (s) => { const t = String(Math.max(0, Math.ceil(s))); if ($('clock').textContent !== t) $('clock').textContent = t; };

const PROVAS = [
  {
    id: 'chuva', name: 'CHUVA DE BOTIJÃO', tip: 'Desvie! O botijão arrebenta a laje', last: true, floodAt: 45, maps: arena,
    init(J) { J.rain = []; this.next = .6; },
    step(J, dt) {
      if ((this.next -= dt) <= 0) {
        this.next = Math.max(.15, 1.15 - J.t * .024) * (.7 + Math.random() * .6);
        const v = vivos(), aim = Math.random() < .4 && v.length ? v[Math.random() * v.length | 0].x : 10 + Math.random() * 364;
        J.rain.push({ x: Math.max(8, Math.min(376, aim)), y: -12, vy: 0, wait: .75 });
      }
      J.rain = J.rain.filter((b) => {
        if ((b.wait -= dt) > 0) return true;
        b.vy = Math.min(230, b.vy + 420 * dt); b.y += b.vy * dt;
        if (players.some((p) => p.alive && p.safe <= 0 && Math.abs(p.x - b.x) < 10 && Math.abs(p.y - b.y) < 11) || (b.y > 0 && '#=B'.includes(J.at(b.x, b.y + 6)))) { J.boom(b.x, b.y, 19, 'explodiu com o botijão'); J.quebra(b.x, b.y + 8); return false; }
        return b.y < 240;
      });
    },
    over(J) {
      for (const b of J.rain) {
        if (b.wait > 0) { if (Math.floor(clock * 12) % 2) { g.fillStyle = '#ff5a4e'; g.fillRect(b.x - 1 | 0, 20, 3, 8); g.fillRect(b.x - 1 | 0, 30, 3, 3); } } else J.img(J.gas, b.x, b.y);
      }
    },
    bot(J, p) {
      const b = J.rain.filter((q) => Math.abs(q.x - p.x) < 27 && q.y < p.y + 5).sort((a, c) => c.y - a.y)[0];
      if (b && Math.random() < .85) { const d = Math.sign(p.x - b.x) || 1; J.goTo(p, Math.max(10, Math.min(374, p.x + d * 40)), p.y); if (Math.random() < .8) p.ix = d; } else J.flee(p, J.rain);
    },
  },
  {
    id: 'chinelo', name: 'GUERRA DE CHINELO', tip: 'Acerte os outros! Cada um tem 2 vidas', last: true, lives: 2, floodAt: 42, maps: arena,
    init() { for (const p of players) p.ammo = 3; },
    act(J, p) { if (!p.ammo || p.cool > .5) return false; p.cool = .75; J.throwShoe(p); return true; },
    bot(J, p) {
      const foe = perto(p, vivos().filter((q) => q !== p));
      if (!foe) return;
      const shoe = perto(p, J.shoes.filter((s) => s.stuck));
      if (!p.ammo && shoe) J.goTo(p, shoe.x, shoe.y); else if (!p.ammo) J.flee(p, [foe]); else J.goTo(p, foe.x + (p.skin % 2 ? 40 : -40), foe.y);
      const s = J.shoes.find((q) => !q.stuck && q.by !== p && Math.hypot(q.x - p.x, q.y - p.y) < 55);
      if (s && Math.random() < .45) J.press(p);
      if (!p.ammo || p.cool > 0) return;
      const dx = foe.x - p.x, dy = foe.y - p.y;
      if (Math.abs(dy) < 13 && Math.abs(dx) < 170 && Math.random() < .22) { p.ix = Math.sign(dx); p.iy = 0; p.wantDash = .1; }
      else if (Math.abs(dx) < 11 && dy < 0 && dy > -110 && Math.random() < .2) { p.ix = 0; p.iy = -1; p.wantDash = .1; }
    },
  },
  {
    id: 'enchente', name: 'ENCHENTE', tip: 'A água está subindo, suba! São 2 vidas', last: true, lives: 2, climb: true, maps: () => mapaSubida(420),
    step(J, dt) {
      // Quem volta aparece numa tábua acima da água.
      const r = Math.floor(J.cam / 16), acima = J.standing(r + 3, r + 9); if (acima.length) J.spots = acima;
      if (J.t < 2.5) return;
      const v = vivos(), top = Math.min(...v.map((p) => p.y));
      J.cam -= Math.min(62, 11 + J.t * .7) * dt;
      if (top - J.cam < 60) J.cam += (top - 60 - J.cam) * Math.min(1, 3 * dt);
      J.flood = J.cam + 212;
    },
    bot(J, p) {
      // Mira na tábua de cima e só escolhe outra depois de pousar.
      if (!p.goal || p.grounded || p.goal.y > p.y + 20) {
        const r = Math.floor(p.y / 16), far = (a) => Math.min(Math.abs(a.x - p.x), 384 - Math.abs(a.x - p.x));
        p.goal = J.standing(r - 4, r - 1).sort((a, b) => far(a) - far(b))[0] || p.goal;
      }
      if (p.goal && Math.random() < .96) J.goTo(p, p.goal.x, p.goal.y);
      J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .06);
    },
  },
  {
    id: 'rojao', name: 'ROJÃO ACESO', tip: 'Encoste em alguém para passar o rojão!', last: true, maps: arena,
    init(J) { J.bombs = []; this.round = 0; },
    fuse() { return Math.max(5.5, 10 - this.round++ * .5); },
    step(J, dt) {
      const v = vivos(), want = Math.max(1, Math.round(v.length / 4));
      while (J.bombs.length < want && v.length > 1) {
        const free = v.filter((p) => !J.bombs.some((b) => b.by === p)), p = free[Math.random() * free.length | 0], max = this.fuse();
        J.bombs.push({ by: p, t: max, max }); say(`${p.name} está com o rojão!`); toPhone(p, { t: 'buzz', ms: [60, 30, 60] });
      }
      J.bombs = J.bombs.filter((b) => {
        if (!b.by.alive) return false;
        const old = Math.ceil(b.t * 2); b.t -= dt;
        if (b.t < 3 && Math.ceil(b.t * 2) !== old) sfx('tick');
        if (b.t > 0) return true;
        J.boom(b.by.x, b.by.y, 8, 'estourou junto com o rojão'); return false;
      });
    },
    touch(J, a, b) {
      const ba = J.bombs.find((q) => q.by === a), bb = J.bombs.find((q) => q.by === b);
      if (!!ba === !!bb) return;
      const bomb = ba || bb, from = ba ? a : b, to = ba ? b : a;
      if (to.lock > 0 || from.lock > 0) return;
      bomb.by = to; from.lock = .8; to.lock = .35; to.stun = .2; sfx('hit'); say(`${from.name} passou o rojão para ${to.name}!`); toPhone(to, { t: 'buzz', ms: [60, 30, 60] });
    },
    speed(J, p) { return J.bombs.some((b) => b.by === p) ? 1.15 : p.bot ? .92 : 1; },
    over(J) { for (const b of J.bombs) { J.img(J.rocket, b.by.x, b.by.y - 18); g.fillStyle = Math.floor(clock * 20) % 2 ? '#ffd23f' : '#ff5a2e'; const h = 2 + Math.ceil(b.t / b.max * 6); g.fillRect((b.by.x | 0) + 1, (b.by.y | 0) - 17 - h, 1, h); g.fillRect((b.by.x | 0), (b.by.y | 0) - 19 - h, 3, 3); } },
    bot(J, p) {
      const mine = J.bombs.some((b) => b.by === p), others = vivos().filter((q) => q !== p);
      if (mine) { const t = perto(p, others.filter((q) => !J.bombs.some((b) => b.by === q))); if (t) { J.goTo(p, t.x, t.y); J.botPush(p, t, .2); } } else J.flee(p, J.bombs.map((b) => b.by));
    },
  },
  {
    id: 'segura', long: true, name: 'SEGURA A COROA', tip: 'Fique 15 segundos com ela. Cuidado com as armadilhas!', respawn: 1.2, maps: salao,
    META: 15, TEMPO: 75, // segundos com a coroa para ganhar / duração máxima clock: true,
    init(J) { J.prize = { x: 192, y: 40, vx: 0, vy: 0, by: null, lock: 0 }; },
    // Churrasqueira: 0 apagada, 1 soltando fumaça (aviso), 2 pegando fogo.
    fogo(J, i) { const t = (J.t + i * 2) % 4.4; return J.t < 2 ? 0 : t < 2.2 ? 0 : t < 3 ? 1 : 2; },
    armadilhas(J) {
      for (const p of vivos()) {
        if (Math.abs(p.x - (p.antes ?? p.x)) > 200) { puff(p.antes, p.y, 6, '#4fe3dc'); puff(p.x, p.y, 8, '#4fe3dc'); sfx('dash'); } // atravessou o túnel
        p.antes = p.x;
        if (p.safe <= 0 && J.fogos.some(([c, r, n], i) => this.fogo(J, i) === 2 && p.x > c * 16 - 2 && p.x < (c + n) * 16 + 2 && p.y + 6 > r * 16 - 20 && p.y + 6 < r * 16 + 4)) J.kill(p, 'passou do ponto na grelha');
      }
    },
    // Volta longe da coroa e das armadilhas.
    home(J) {
      const c = J.prize, s = J.spots.filter((q) => Math.hypot(q.x - c.x, q.y - c.y) > 110 && !J.fogos.some(([a, r, n]) => q.r === r - 1 && q.c >= a - 1 && q.c <= a + n));
      return s.length ? J.freeSpotIn(s) : J.freeSpot();
    },
    loose(J, vx) { const c = J.prize; Object.assign(c, { by: null, vx, vy: -170, lock: .35 }); },
    step(J, dt) {
      const c = J.prize; relogio(this.TEMPO - J.t); this.armadilhas(J);
      if (c.by) {
        const p = c.by; c.x = p.x; c.y = p.y - 13; p.pts += dt; p.note = Math.floor(p.pts) + 's';
        if (p.pts >= this.META) return J.finish(p);
      } else {
        c.lock -= dt; c.vy = Math.min(260, c.vy + 600 * dt); c.vx *= 1 - dt;
        const x = (c.x + c.vx * dt + 384) % 384; if (J.at(x, c.y) === '#') c.vx *= -.6; else c.x = x; // bate na parede e volta
        if (c.vy < 0 && J.at(c.x, c.y - 5) === '#') c.vy = 0;
        const y = c.y + c.vy * dt; if (c.vy > 0 && '#=B'.includes(J.at(c.x, y + 4))) { c.y = Math.floor((y + 4) / 16) * 16 - 4; c.vy = 0; c.vx *= .8; } else c.y = y;
        if (c.y > 225) Object.assign(c, { x: 192, y: 30, vx: (Math.random() - .5) * 80, vy: 0 });
        const p = c.lock <= 0 && vivos().find((q) => q.stun <= 0 && Math.abs(q.x - c.x) < 12 && Math.abs(q.y - c.y) < 13);
        if (p) { c.by = p; sfx('crown'); say(`${p.name} pegou a coroa!`); toPhone(p, { t: 'buzz', ms: 60 }); }
      }
      if (J.t > this.TEMPO) { const s = players.slice().sort((a, b) => b.pts - a.pts); if (s[0].pts > s[1].pts || J.t > this.TEMPO + 15) J.finish(s[0]); }
    },
    pushed(J, by, to) { if (J.prize.by === to) this.loose(J, Math.sign(to.vx) * 90); },
    stomped(J, up, down) { down.stun = .3; if (J.prize.by === down) this.loose(J, (Math.random() - .5) * 160); },
    died(J, p) { if (J.prize.by === p) { this.loose(J, 0); if (p.y > 205) Object.assign(J.prize, { x: 192, y: 30 }); } },
    speed(J, p) { return J.prize.by === p ? .9 : 1; },
    under(J) {
      // Túneis: boca escura com setas acesas apontando para fora.
      for (const r of J.tuneis) for (const d of [-1, 1]) {
        const y = (r - 1) * 16, x = d < 0 ? 0 : 384;
        for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(29,20,48,${.7 - i * .16})`; g.fillRect(d < 0 ? i * 5 : 379 - i * 5, y, 5, 32); }
        for (let k = 0; k < 2; k++) { g.fillStyle = (Math.floor(clock * 5) + k) % 2 ? '#4fe3dc' : '#1f8d95'; for (let i = 0; i < 5; i++) g.fillRect(d < 0 ? 4 + k * 8 + i : 379 - k * 8 - i, y + 15 - i, 1, 2 + i * 2); }
      }
      J.fogos.forEach(([c, r, n], i) => {
        const x = c * 16, y = r * 16, w = n * 16, q = this.fogo(J, i);
        g.fillStyle = '#1d1430'; g.fillRect(x, y - 2, w, 6); g.fillStyle = q === 2 ? '#ff5a2e' : q ? '#c9452e' : '#4a3348'; g.fillRect(x + 1, y, w - 2, 3);
        g.fillStyle = '#aab2c5'; g.fillRect(x, y - 2, w, 1); for (let k = 2; k < w; k += 5) g.fillRect(x + k, y - 2, 2, 3);
        if (q === 1) { g.fillStyle = 'rgba(240,235,245,.7)'; for (let k = 4; k < w; k += 9) { const h = (clock * 26 + k * 7) % 20; g.fillRect(x + k + Math.round(Math.sin(clock * 6 + k) * 2), y - 5 - h | 0, 4, 4); } }
        if (q === 2) for (let k = 0; k < w; k += 6) { const h = 13 + Math.round(Math.sin(clock * 17 + k) * 4) + (k % 4); g.fillStyle = '#ff5a2e'; g.fillRect(x + k, y - h, 6, h - 2); g.fillStyle = '#ffb02e'; g.fillRect(x + k + 1, y - h + 5, 4, h - 7); g.fillStyle = '#fff3a0'; g.fillRect(x + k + 2, y - 7, 2, 5); }
      });
    },
    over(J) { J.img(J.gold, J.prize.x, J.prize.y); },
    bot(J, p) {
      const c = J.prize;
      if (c.by === p) J.flee(p, vivos().filter((q) => q !== p)); else { J.goTo(p, c.x, c.by ? c.by.y : c.y); if (c.by) J.botPush(p, c.by, .25); }
      // Grelha quente no caminho: pula; se já está em cima, corre.
      J.fogos.forEach(([a, r, n], i) => { if (this.fogo(J, i) && Math.abs(p.y + 6 - r * 16) < 8 && p.x > a * 16 - 22 && p.x < (a + n) * 16 + 22 && Math.random() < .7) { p.ix = p.ix || (p.x < (a + n / 2) * 16 ? -1 : 1); J.press(p); } });
    },
  },
  {
    id: 'piso', name: 'PISO DE ISOPOR', tip: 'Onde você pisa, quebra! Pule para subir de andar', last: true, mais: 1, isopor: true, maps: () => (players.length <= 3 ? ANDARES_PATIO : ARENA_ANDARES),
    FRAGIL: 1.15, VOLTA: 7, FINAL: 26, // segundos: até quebrar, até nascer de novo, e quando para de nascer
    init(J) { J.weak = new Map(); J.novo = new Map(); J.avisou = false; },
    landed(J, p, c, r) { c = (c + 24) % 24; const k = r * 24 + c; if (J.grid[r][c] === '=' && !J.weak.has(k)) { J.weak.set(k, this.FRAGIL); if (Math.random() < .3) sfx('crack'); } },
    step(J, dt) {
      if (J.t > this.FINAL && Math.random() < dt * (J.t - this.FINAL + 2) * .45) { const r = [3, 6, 9, 12][Math.random() * 4 | 0], c = Math.random() * 24 | 0; if (J.grid[r][c] === '=' && !J.weak.has(r * 24 + c)) J.weak.set(r * 24 + c, .6); }
      for (const [k, t] of J.weak) {
        if (t - dt > 0) { J.weak.set(k, t - dt); continue; }
        J.weak.delete(k); const r = k / 24 | 0, c = k % 24; J.grid[r][c] = '.'; J.crumbs.push({ x: c * 16, y: r * 16, vy: 0 }); J.stale = true;
        if (J.t < this.FINAL) J.novo.set(k, this.VOLTA);
      }
      if (J.t > this.FINAL && !J.avisou) { J.avisou = true; J.novo.clear(); say('O isopor acabou! Agora não nasce mais'); }
      for (const [k, t] of J.novo) {
        if (t - dt > 0) { J.novo.set(k, t - dt); continue; }
        J.novo.delete(k); J.grid[k / 24 | 0][k % 24] = '='; J.stale = true;
      }
      if (J.stale) { J.stale = false; const s = J.standing(); if (s.length) J.spots = s; }
    },
    // Contorno piscando onde o piso está para voltar.
    under(J) { g.fillStyle = 'rgba(255,255,255,.55)'; for (const [k, t] of J.novo) if (t < 1.2 && Math.floor(clock * 8) % 2) { const x = k % 24 * 16, y = (k / 24 | 0) * 16; g.fillRect(x, y, 16, 1); g.fillRect(x, y + 5, 16, 1); } },
    shaking(J, c, r) { return J.weak.has(r * 24 + c); },
    bot(J, p) {
      if (!p.goal || p.goalT < clock || Math.abs(p.goal.x - p.x) < 8) {
        const d = Math.random() < .8 ? p.fx : -p.fx, sobe = p.y > 60 && Math.random() < .55 ? 48 : 0;
        p.goal = perto({ x: (p.x + d * 70 + 384) % 384, y: p.y - sobe }, J.spots.filter((s) => !J.weak.has((s.r + 1) * 24 + s.c))) || p.goal; p.goalT = clock + .8;
      }
      if (p.goal) J.goTo(p, p.goal.x, p.goal.y);
      if (!p.ix) p.ix = p.fx;
      if (p.grounded && J.at(p.x + p.ix * 12, p.y + 8) === '.') J.press(p);
      J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .05);
    },
  },
  {
    id: 'moedas', long: true, name: 'CAÇA AO TROCO', tip: 'Pegue mais moedas em 40 segundos!', respawn: .9, maps: arena, clock: true,
    init(J) { J.coins = []; for (let i = 0; i < 5; i++) this.add(J); },
    add(J) { let s, n = 0; do s = J.spots[Math.random() * J.spots.length | 0]; while (n++ < 20 && J.coins.some((c) => Math.hypot(c.x - s.x, c.y - s.y) < 40)); J.coins.push({ x: s.x, y: s.y - (Math.random() < .4 ? 26 : 2), v: Math.random() < .15 ? 3 : 1 }); },
    step(J) {
      relogio(40 - J.t);
      J.coins = J.coins.filter((c) => {
        const p = vivos().find((q) => Math.abs(q.x - c.x) < 11 && Math.abs(q.y - c.y) < 12);
        if (!p) return true;
        p.pts += c.v; p.note = String(p.pts); sfx('coin'); puff(c.x, c.y, 5, '#ffd23f'); return false;
      });
      while (J.coins.length < 6) this.add(J);
      if (J.t < 40) return;
      const s = players.slice().sort((a, b) => b.pts - a.pts);
      if (s[0].pts > s[1].pts || J.t > 60) J.finish(s[0]); else say('Empate! A próxima moeda decide');
    },
    pushed(J, by, to) { if (to.pts > 0) { to.pts--; by.pts++; to.note = String(to.pts); by.note = String(by.pts); sfx('coin'); say(`${by.name} roubou uma moeda de ${to.name}!`); } },
    over(J) { for (const c of J.coins) { const y = c.y + Math.round(Math.sin(clock * 5 + c.x)); if (c.v > 1) { g.drawImage(J.coin, c.x - 6, y - 6, 12, 12); } else J.img(J.coin, c.x, y); } },
    bot(J, p) { const c = perto(p, J.coins); if (c && Math.random() < .9) J.goTo(p, c.x, c.y); J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .06); },
    speed(J, p) { return p.bot ? .88 : 1; },
  },
  {
    id: 'pisao', name: 'GUERRA DE PISÃO', tip: 'Pule na cabeça dos outros! Cada um tem 3 vidas', last: true, lives: 3, floodAt: 42, maps: arena,
    stomped(J, up, down) { J.kill(down, 'foi pisoteado', up); },
    bot(J, p) {
      const foe = perto(p, vivos().filter((q) => q !== p)); if (!foe) return;
      if (foe.y < p.y - 14 && Math.abs(foe.x - p.x) < 34 && Math.random() < .7) return J.flee(p, [foe]);
      J.goTo(p, foe.x, foe.y - 14);
      if (p.grounded && Math.abs(foe.x - p.x) < 46 && Math.random() < .35) J.press(p);
      if (!p.grounded && Math.abs(foe.x - p.x) < 60) p.ix = Math.abs(foe.x - p.x) > 3 ? Math.sign(foe.x - p.x) : 0;
      J.botPush(p, foe, .06);
    },
  },
  {
    id: 'varal', name: 'VARAL ELÉTRICO', tip: 'Pule os fios que vêm dos lados! São 3 vidas', last: true, lives: 3, walls: true, maps: [ARENA_RETA],
    init(J) { J.wires = []; this.next = .8; },
    step(J, dt) {
      if ((this.next -= dt) <= 0) {
        this.next = Math.max(.5, 1.8 - J.t * .028) * (.8 + Math.random() * .4);
        const d = Math.random() < .5 ? 1 : -1, floor = Math.random() < .68 ? 192 : [96, 144][Math.random() * 2 | 0], h = Math.random() < Math.min(.4, J.t * .012) ? 34 : 18;
        J.wires.push({ x: d > 0 ? -4 : 388, d, floor, h, v: 75 + Math.min(100, J.t * 2.4), wait: .7 });
      }
      J.wires = J.wires.filter((w) => {
        if ((w.wait -= dt) > 0) return true;
        w.x += w.d * w.v * dt;
        for (const p of vivos()) if (p.safe <= 0 && Math.abs(p.x - w.x) < 6 && p.y + 5 > w.floor - w.h && p.y - 5 < w.floor) J.kill(p, 'levou um choque');
        return w.x > -10 && w.x < 394;
      });
    },
    over(J) {
      for (const w of J.wires) {
        if (w.wait > 0) { if (Math.floor(clock * 12) % 2) { const x = w.d > 0 ? 3 : 375; if (J.theme === 2) { g.fillStyle = '#1d1430'; g.fillRect(x - 3, w.floor - w.h / 2 - 8 | 0, 12, 17); } g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) g.fillRect(w.d > 0 ? x + i : x + 5 - i, w.floor - w.h / 2 - 5 + i | 0, 1, 11 - i * 2); } continue; }
        const x = w.x | 0, dia = J.theme === 2; // no mapa de dia, o fio ganha fundo escuro e amarelo
        if (dia) { g.fillStyle = '#1d1430'; g.fillRect(x - 5, w.floor - w.h - 2, 10, w.h + 1); }
        g.fillStyle = '#1d1430'; g.fillRect(x - 3, w.floor - w.h - 3, 6, 4); g.fillRect(x - 3, w.floor - 3, 6, 3);
        for (let y = 0; y < w.h; y += 3) { g.fillStyle = (y + Math.floor(clock * 30)) % 2 ? '#fff' : dia ? '#ffe14a' : '#6ff0ff'; g.fillRect(x - 1 - (dia ? 1 : 0) + Math.round(Math.sin(clock * 40 + y) * 2), w.floor - w.h + y, dia ? 4 : 2, 3); }
      }
    },
    bot(J, p) {
      if (!p.goal || p.goalT < clock) { p.goal = J.spots[Math.random() * J.spots.length | 0]; p.goalT = clock + 2 + Math.random() * 2; }
      if (Math.abs(p.goal.x - p.x) > 8) J.goTo(p, p.goal.x, p.goal.y); else p.ix = 0;
      const w = J.wires.find((q) => q.wait <= 0 && (p.x - q.x) * q.d > 0 && Math.abs(p.x - q.x) < q.v * .3 + 6 && p.y + 5 > q.floor - q.h - 4 && p.y - 5 < q.floor);
      if (w && Math.random() < .82) { p.ix = -w.d; p.iy = 0; if (p.grounded || p.vy > 0) J.press(p); }
    },
  },
];
