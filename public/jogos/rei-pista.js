'use strict';
// Provas de pista comprida, sempre da esquerda para a direita, com a tela andando:
// Corrida na Laje (circuito com largada e chegada) e Trator na Laje (a tela engole quem fica para trás).
// Cada trecho tem 16 colunas e começa e termina com chão na linha 12. Mesmos símbolos de rei-mapas.js.
const TRECHOS = [
  { 12: '####...###..####' },
  { 12: '###^^####^^^####' },
  { 10: '.....##.........', 11: '.....##....##...', 12: '################' },
  { 8: '........===.....', 10: '....===....==...', 12: '###..........###' },
  { 12: '################', serras: [[5, 11, 5, 7, 45], [11, 7, 11, 11, 45]] },
  { 8: '..........##....', 9: '..........##....', 10: '..........##....', 11: '..........##....', 12: '#####BB#########' },
  { 8: '...##########...', 9: '...##########...', 12: '######^##^######' },
  { 9: '.......##.......', 10: '.....######.....', 11: '...##########...', 12: '################' },
  { 12: '###..##..##..###' },
  { 9: '..============..', 12: '##^^^^^^^^^^^^##' },
  { 9: '.....====.......', 12: '####.......#####', serras: [[7, 11, 7, 7, 40]] },
  { 7: '.........===....', 10: '...===..........', 11: '........##......', 12: '#######^##^^####' },
];
const PISTA = {
  monta(trechos) {
    const linhas = Array(14).fill(''), serras = [], becos = []; let c = 0;
    for (const t of trechos) {
      const w = t[12].length;
      for (let r = 0; r < 13; r++) linhas[r] += t[r] || '.'.repeat(w);
      linhas[13] += t[12].replace(/\^/g, '#').replace(/B/g, '#');
      for (const [a, b, d, e, v] of t.serras || []) serras.push([a + c, b, d + c, e, v]);
      if (t.beco) becos.push({ c0: c + 4, c1: c + 14, linhas: t.beco });
      c += w;
    }
    return { linhas, serras, becos };
  },
  embaralha: () => [...TRECHOS].sort(() => Math.random() - .5),
  // Três corredores, um em cima do outro. `fecha`: quantos não têm saída.
  corredor(fecha) {
    const t = {}, beco = [[4, 5], [7, 8], [10, 11]].sort(() => Math.random() - .5).slice(0, fecha);
    for (const r of [0, 1, 2, 3]) t[r] = '....###########.';
    t[6] = '.===###########.'; t[9] = '===.###########.'; t[12] = '################';
    for (const b of beco) for (const r of b) t[r] = '............###.';
    return { ...t, beco: beco.flat() };
  },
  // Lugar para voltar: em pé, dentro da tela, perto de `alvo` e longe de serra e corredor.
  volta(J, alvo, de, ate) {
    const c0 = Math.floor(J.camX / 16);
    for (const [a, b] of [[c0 + de, c0 + ate], [c0 + 2, c0 + 23]]) {
      const v = J.standing(1, 13, a, b).filter((s) => !J.becos.some((q) => s.c >= q.c0 - 1 && s.c <= q.c1) && !J.saws.some((q) => Math.hypot(q.x - s.x, q.y - s.y) < 44) && s.r > 2);
      if (v.length) return v.sort((p, q) => Math.abs(p.x - alvo) - Math.abs(q.x - alvo) || q.y - p.y)[0];
    }
    return { x: J.camX + 190, y: 60 };
  },
  xadrez(x, y, w, h) { for (let i = 0; i < w; i += 4) for (let j = 0; j < h; j += 4) { g.fillStyle = (i + j) / 4 % 2 ? '#1d1430' : '#fff3df'; g.fillRect(x + i, y + j, 4, 4); } },
  // O trator, com o pé em (x, y). A pá fica na frente, à direita.
  trator(g, x, y, t) {
    const R = (q, a, b, w, h) => { g.fillStyle = q; g.fillRect(Math.round(x + a), Math.round(y + b), w, h); }, k = Math.round(Math.sin(t * 5) * 3), v = Math.floor(t * 14) % 2;
    R('#1d1430', -46, -52, 34, 34); R('#ffc02e', -44, -50, 30, 30); R('#bfe6ff', -36, -46, 18, 15); R('#1d1430', -28, -46, 2, 15); R('#e08a1e', -44, -24, 30, 4);
    R('#1d1430', -14, -36, 24, 20); R('#ffc02e', -13, -34, 21, 16); for (let i = 0; i < 4; i++) R('#e08a1e', -10 + i * 5, -30, 2, 9); R('#1d1430', -8, -50, 4, 15); R('#8089a3', -7, -49, 2, 13);
    R('#1d1430', -48, -18, 60, 19); R('#4a4870', -46, -16, 56, 15); for (let i = 0; i < 7; i++) R('#1d1430', -45 + i * 8 + v * 4, -16, 3, 2), R('#1d1430', -41 + i * 8 - v * 4, -3, 3, 2); for (const a of [-40, -24, -8]) { R('#1d1430', a, -13, 10, 10); R('#aab2c5', a + 3, -10, 4, 4); }
    R('#1d1430', 6, -26 + k, 14, 5); R('#e08a1e', 7, -25 + k, 13, 3); R('#1d1430', 18, -36 + k, 12, 36 - k); R('#c9d2e4', 19, -34 + k, 7, 32 - k); R('#8089a3', 19, -34 + k, 2, 32 - k); for (let i = 0; i < 4; i++) R('#f2f4fa', 26, -30 + k + i * 8, 6, 3);
  },
};

PROVAS.push({
  id: 'corrida', long: true, name: 'CORRIDA NA LAJE', tip: 'Só ida! O primeiro a cruzar a chegada leva', walls: true, ghost: true, respawn: .7, clock: true,
  TEMPO: 80, TAMANHO: 7, // quantos trechos entre a largada e a chegada
  maps() { return PISTA.monta([{ 11: '...S....................', 12: '#'.repeat(24) }, ...PISTA.embaralha().slice(0, this.TAMANHO), { 11: '......F.........', 12: '#'.repeat(16) }]); },
  step(J, dt) {
    const v = vivos(), fim = J.cols * 16 - J.W; if (!v.length) return;
    const lider = Math.max(...v.map((p) => p.x)); J.camX = Math.max(J.camX, Math.min(fim, J.camX + (lider - 220 - J.camX) * Math.min(1, 4 * dt)));
    for (const p of v) if (p.x < J.camX) J.kill(p, 'ficou para trás');
  },
  home(J, p) { return PISTA.volta(J, Math.max(J.camX + 40, Math.min(p.x - 20, J.camX + 150)), 2, 12); },
  after(J) {
    relogio(this.TEMPO - J.t);
    const v = players.slice().sort((a, b) => b.x - a.x);
    if (v[0].alive && v[0].x >= J.goal.x) return J.finish(v[0]);
    if (J.t > this.TEMPO) J.finish(v[0]);
  },
  over(J) {
    const x = Math.round(J.goal.x); PISTA.xadrez(x - 4, 24, 8, 168); g.fillStyle = '#1d1430'; g.fillRect(x - 5, 24, 1, 168); g.fillRect(x + 4, 24, 1, 168);
    // Quanto falta para cada um.
    const X = Math.round(J.camX) + 92, L = 200; g.fillStyle = 'rgba(29,20,48,.8)'; g.fillRect(X - 3, 26, L + 14, 8); g.fillStyle = '#5d5170'; g.fillRect(X, 29, L, 2); PISTA.xadrez(X + L, 26, 8, 8);
    for (const p of players) { const k = Math.min(1, p.x / J.goal.x); g.fillStyle = '#1d1430'; g.fillRect(X + Math.round(k * L) - 3, 27, 6, 6); g.fillStyle = COLORS[p.skin].c; g.fillRect(X + Math.round(k * L) - 2, 28, 4, 4); }
  },
  speed(J, p) { return p.bot ? .84 + p.skin * .015 : 1; },
  bot(J, p) {
    if (!p.goal || p.goal.x < p.x + 24 || Math.random() < .02) { const c = Math.floor(p.x / 16), v = J.standing(1, 13, c + 5, c + 11); p.goal = v[Math.random() * v.length | 0] || J.goal; }
    J.goTo(p, p.goal.x, p.goal.y); J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .03); if (Math.random() < .03) p.ix = 0;
  },
}, {
  id: 'trator', long: true, name: 'TRATOR NA LAJE', tip: 'Corra! O trator engole quem ficar para trás', walls: true, lives: 3, last: true,
  // ---------- ajustes ----------
  vel: (t) => Math.min(90, 50 + t * 1.1), // o boneco corre a 100
  maps() {
    const v = [{ 11: '........S...............', 12: '#'.repeat(24) }]; let c = 0;
    while (v.length < 27) { const [a, b] = PISTA.embaralha(); v.push(a); if (c > 1) v.push(b); v.push(PISTA.corredor(c < 2 ? 1 : 1 + (Math.random() < .5 ? 1 : 0))); c++; }
    return PISTA.monta(v);
  },
  init(J) { J.comeu = -1; players.slice().sort(() => Math.random() - .5).forEach((p, i) => { p.x = 118 + i * 18; p.sorte = new Map(); }); },
  step(J, dt) {
    if (J.t < 1) return;
    J.camX = Math.min(J.cols * 16 - J.W, J.camX + this.vel(J.t) * dt);
    // A laje desmancha na frente da pá.
    const c = Math.floor((J.camX + 44) / 16);
    if (c > J.comeu) { J.comeu = c; J.grid.forEach((row, r) => { if ('#=B'.includes(row[c]) && r > 1) { J.crumbs.push({ x: c * 16, y: r * 16, vy: -60 - Math.random() * 60 }); } row[c] = '.'; }); J.saws = J.saws.filter((s) => s.x0 > J.camX + 56); shake = Math.max(shake, 1.5); }
    for (const p of vivos()) { p.x = Math.min(p.x, J.camX + 374); if (p.x < J.camX + 60) J.kill(p, 'virou entulho'); }
    if (J.t > 85) { const v = players.slice().sort((a, b) => b.lives - a.lives || b.x - a.x); J.finish(v[0]); } // demorou: ganha quem tem mais vidas
  },
  home(J) { return PISTA.volta(J, J.camX + 200, 10, 18); },
  over(J) {
    const x = Math.round(J.camX), n = J.theme === 1;
    PISTA.trator(g, x + 28, 194, clock);
    // Nuvem de poeira na altura toda: ali ninguém passa, nem voando.
    for (let i = 0; i < 22; i++) { const y = 26 + (i * 47 + clock * 30) % 172, r = 7 + (i * 5) % 7; g.fillStyle = i % 3 ? (n ? 'rgba(128,112,140,.55)' : 'rgba(214,190,170,.6)') : 'rgba(150,120,110,.55)'; g.fillRect(x + 22 + Math.round(Math.sin(clock * 3 + i) * 5) + (i % 4) * 6, Math.round(y), r, r); }
  },
  bot(J, p) {
    const c = Math.floor(p.x / 16);
    if (!p.goal || p.goal.x < p.x + 24 || Math.random() < .015) {
      // Quase sempre enxerga o beco sem saída; às vezes entra nele.
      const v = J.standing(1, 13, c + 4, Math.min(c + 12, Math.floor(J.camX / 16) + 23)).filter((s) => !J.becos.some((q) => { if (s.c < q.c0 || s.c > q.c1 || !q.linhas.includes(s.r)) return false; if (!p.sorte.has(q)) p.sorte.set(q, Math.random() < .2); return !p.sorte.get(q); }) && s.r > 2);
      p.goal = v[Math.random() * v.length | 0] || p.goal || { x: p.x + 60, y: p.y };
    }
    if (p.x > J.camX + 330) { p.ix = 0; return; }
    J.goTo(p, p.goal.x, p.goal.y); J.botPush(p, perto(p, vivos().filter((q) => q !== p)), .04);
  },
});
