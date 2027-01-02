'use strict';
// Pipa Avoada: pipas cortadas caem do céu balançando no vento. Corre pela laje e pula para pegar; pela rabiola também vale.
// Mapa de 30x17 casas (480x270), aberto dos lados e nos buracos: quem cai volta pelo céu. Só a metade esquerda está desenhada.
const PIPA = {
  // Dois trechos retos se cruzam?
  cruza(ax, ay, bx, by, cx, cy, dx, dy) { const l = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px); return l(ax, ay, bx, by, cx, cy) * l(ax, ay, bx, by, dx, dy) < 0 && l(cx, cy, dx, dy, ax, ay) * l(cx, cy, dx, dy, bx, by) < 0; },
  linha(g, x0, y0, x, y, dupla) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.strokeStyle = '#1d1430'; g.lineWidth = dupla ? 4 : 3; g.stroke(); g.strokeStyle = dupla ? '#ffd23f' : '#ffffff'; g.lineWidth = dupla ? 2 : 1; g.stroke(); g.lineWidth = 1; },
  pipa(g, x, y, skin, gira = 0, k = 2) {
    const c = COLORS[skin]; for (let i = 1; i < 7; i++) { g.fillStyle = i % 2 ? c.c : '#fff3df'; g.fillRect(Math.round(x - k / 2 + Math.sin(clock * 6 - i * .8 + skin) * i * .55 * k), Math.round(y + (4 + i * 2) * k), k * 1.5, k * 1.5); }
    g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(gira); g.drawImage(LAJE.pipa(skin), -7 * k, -8 * k, 14 * k, 16 * k); g.restore();
  },
};
const AVOADA = {
  mapas: [
    { 5: '............===', 8: '===............', 11: '......====.....', 14: '#####......####', 15: '#####......####', 16: '#####......####' },
    { 5: '===............', 8: '........====...', 11: '##.............', 14: '####..####..###', 15: '####..####..###', 16: '####..####..###' },
    { 6: '.....====......', 9: '............===', 11: '===............', 14: '######.BB..####', 15: '######.##..####', 16: '######.##..####' },
  ],
  ultimo: null,
  mapa() { const v = this.mapas.filter((m) => m !== this.ultimo), m = this.ultimo = v[Math.random() * v.length | 0]; return { linhas: Array.from({ length: 17 }, (_, i) => { const l = m[i] || '.'.repeat(15); return l + [...l].reverse().join(''); }) }; },
};
PROVAS.push({
  id: 'avoada', long: true, larga: true, ceu: true, clock: true, name: 'PIPA AVOADA', tip: 'A pipa caiu, é de quem pegar! Pule e agarre pela rabiola', maps: () => AVOADA.mapa(),
  // ---------- ajustes ----------
  TEMPO: 50, CHUVA: 13, DESCE: 27, SOBE: 120, FUNDO: 206, // duração / chuva de pipa nos últimos segundos / velocidades / altura em que o vento leva de volta
  init(J) { J.pipas = []; J.falta = .2; J.vento = 0; J.choveu = false; J.decide = false; for (const p of players) { p.rabo = []; p.note = '0'; } },
  solta(J, x, y, skin, de = null, ouro = false) { J.pipas.push({ x, y, skin, ouro, de, t: 0, f: Math.random() * 6, sobe: !!de }); },
  // Conta os pontos e guarda as cores: elas voam atrás do dono.
  pega(J, p, k) {
    p.pts += k.ouro ? 3 : 1; for (let i = 0; i < (k.ouro ? 3 : 1); i++) p.rabo.push(k.skin); p.note = String(p.pts);
    sfx(k.ouro ? 'crown' : 'coin'); puff(k.x, k.y, k.ouro ? 16 : 8, COLORS[k.skin].c); toPhone(p, { t: 'buzz', ms: 60 }); if (k.ouro) say(`${p.name} pegou a pipa de ouro: vale 3!`);
  },
  perde(J, by, p) { if (!p.pts || p.mole > clock) return; p.mole = clock + .6; p.pts--; p.note = String(p.pts); this.solta(J, p.x, p.y - 14, p.rabo.pop(), p); sfx('crack'); say(`${by.name} soltou uma pipa de ${p.name}!`); },
  step(J, dt) {
    const resta = this.TEMPO - J.t, chuva = resta < this.CHUVA; relogio(resta); J.vento = Math.sin(J.t * .55) * 34;
    if (chuva && !J.choveu) { J.choveu = true; say('CHUVA DE PIPA!'); sfx('go'); }
    const cabem = J.decide ? 1 : (players.length > 3 ? 2 : 1) + (chuva ? 3 : 0);
    if ((J.falta -= dt) <= 0 && J.pipas.filter((k) => !k.de).length < cabem) {
      J.falta = chuva ? .35 : .7; const ouro = !J.decide && J.t > 8 && !J.pipas.some((k) => k.ouro) && Math.random() < .16;
      this.solta(J, 50 + Math.random() * 380, 8, ouro ? 3 : [0, 1, 2, 4, 6, 7][Math.random() * 6 | 0], null, ouro); if (ouro) say('Pipa de ouro no céu!');
    }
    J.pipas = J.pipas.filter((k) => {
      k.t += dt; k.x = (k.x + (J.vento + Math.cos(k.t * 1.7 + k.f) * 62) * dt + J.W) % J.W;
      if (k.sobe) { k.y -= this.SOBE * dt; if (k.y < 62) k.sobe = false; } else { k.y += (this.DESCE + (k.ouro ? 12 : 0) + Math.sin(k.t * 3.4 + k.f) * 16) * dt; if (k.y > this.FUNDO) { k.sobe = true; sfx('dash'); } }
      if (k.t < .5) return true;
      const p = vivos().filter((q) => q.stun <= 0 && (q !== k.de || k.t > 1.2) && Math.abs(q.x - k.x) < 14 && q.y > k.y - 14 && q.y < k.y + 34).sort((a, b) => Math.abs(a.x - k.x) - Math.abs(b.x - k.x))[0];
      if (!p) return true; this.pega(J, p, k); return false;
    });
    if (resta > 0) return; const s = players.slice().sort((a, b) => b.pts - a.pts);
    if (s[0].pts > s[1].pts || resta < -20) return J.finish(s[0].pts ? s[0] : null);
    if (!J.decide) { J.decide = true; J.pipas = J.pipas.slice(0, 1); say('Empate! A próxima pipa decide'); }
  },
  pushed(J, by, to) { this.perde(J, by, to); },
  stomped(J, up, down) { down.stun = .25; this.perde(J, up, down); },
  speed(J, p) { return (p.bot ? .9 : 1) * (1 - Math.min(.1, p.pts * .008)); }, // quem está na frente fica um tico mais pesado
  atras(J) { g.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 10; i++) { const x = ((i * 67 + clock * 20 + J.vento * 6) % 520 + 520) % 520 - 20; g.fillRect(x | 0, 44 + i * 37 % 150, 14, 1); } },
  under(J) {
    for (const p of vivos()) { // as últimas 5 pipas pegas voam atrás do dono
      const v = p.rabo.slice(-5), x0 = p.x - p.fx * 6, y0 = p.y - 4;
      v.forEach((c, i) => { const x = p.x - p.fx * (15 + i * 9) + Math.sin(clock * 3 + i) * 2, y = p.y - 20 - i * 6 + Math.sin(clock * 4 + i * 1.3) * 3; g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke(); g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(-p.fx * .4 + Math.sin(clock * 4 + i) * .2); g.drawImage(LAJE.pipa(c), -5, -6, 11, 12); g.restore(); });
    }
  },
  over(J) {
    for (const k of J.pipas) {
      if (k.ouro) { g.fillStyle = `rgba(255,226,122,${.28 + Math.sin(clock * 8) * .1})`; g.beginPath(); g.arc(k.x, k.y, 21, 0, 7); g.fill(); }
      PIPA.pipa(g, k.x, k.y, k.skin, Math.cos(k.t * 1.7 + k.f) * .5, 1.6); if (k.ouro) letreiro('3', k.x, k.y + 3, '#ffffff', 8);
    }
  },
  bot(J, p) {
    const outros = vivos().filter((q) => q !== p), k = perto(p, J.pipas.filter((q) => q.t > .3));
    if (k) {
      const x = k.x + J.vento * .3, y = Math.min(k.y + 24, 214), dx = x - p.x; J.goTo(p, x, y); if (Math.abs(dx) < 90 && Math.abs(y - p.y) < 70) p.ix = Math.abs(dx) > 5 ? Math.sign(dx) : 0;
      if (Math.abs(dx) < 26 && p.y > k.y + 30 && p.y < k.y + 95 && Math.random() < .5) J.press(p);
      if (p.ix && p.grounded && J.at(p.x + p.ix * 13, p.y + 8) === '.') J.press(p);
    } else if (p.goalT < clock || !p.goal) { p.goal = J.spots[Math.random() * J.spots.length | 0]; p.goalT = clock + 1; } else J.goTo(p, p.goal.x, p.goal.y);
    J.botPush(p, perto(p, outros.filter((q) => q.pts)), .1);
  },
  regra: { dura: 5.2, golpe: 'EMPURRÃO', acao: 'tira uma pipa', dicas: ['Dá para pegar pela rabiola: é só pular', 'Empurrou ou pisou? Uma pipa do outro sai voando', 'Pipa de ouro vale 3', 'No fim tem chuva de pipa'], cena(t) {
    const g = D.g; D.chao(); const pegou = t > 1.75, x = vai(t, .3, 1.3, 22, 74), y = CHAO - pulo(t, 1.45, 2.05, 24), kx = 78 + Math.sin(t * 2.6) * 12, ky = vai(t, 0, 1.75, -6, 26), r = vai(t, 2.7, 3.3, 148, 90), bateu = t > 3.3, ex = bateu ? vai(t, 3.3, 3.7, 74, 46) : x;
    if (!pegou) PIPA.pipa(g, kx, ky, 2, Math.cos(t * 2.6) * .4, 1); else if (!bateu) PIPA.pipa(g, ex - 16, y - 32 + Math.sin(t * 5) * 2, 2, -.3, 1); else PIPA.pipa(g, 76 + Math.sin(t * 4) * 8, Math.max(14, 40 - (t - 3.3) * 50), 2, Math.sin(t * 5) * .5, 1);
    D.boneco('rival', r, CHAO, { esq: true, corre: durante(t, 2.7, 3.3) }); D.boneco('eu', ex, y, { corre: durante(t, .3, 1.3) }); D.bum(82, CHAO - 10, (t - 3.3) / .3);
    if (durante(t, 1.75, 2.5)) D.texto('+1', ex + 22, 40, '#7dff8a'); if (bateu) D.texto('-1', ex, 36, '#ff5a4e'); D.aperta('setas', durante(t, .3, 1.3)); D.aperta('pulo', durante(t, 1.45, 1.8));
  } },
});
