'use strict';
// Tela da regra: aparece antes de cada prova, com animação, e espera todo mundo dar PRONTO no celular.
// Cada animação é uma função do tempo t (segundos), desenhada em 160x88, que se repete a cada `dura` segundos.
const CHAO = 72;
const D = {
  g: null, teclas: new Set(),
  // Eu = azul, rival = vermelho, terceiro = verde. Só os Originais da Laje, revezando a cada regra (ele e ela).
  quem: { eu: [1, 1], rival: [5, 0], outro: [6, 2] }, fila: [],
  originais: ['funkeiro', 'churrasqueiro', 'motoboy', 'seguranca', 'craque', 'cria', 'capivara', 'pedreiro', 'choque'], // mesma seção do vestiário (progresso.js)
  reveza() {
    const tira = (fora) => { if (!this.fila.length) this.fila = this.originais.map((id) => FANTASIAS.findIndex((f) => f.id === id)).filter((i) => i >= 0).sort(() => Math.random() - .5); const k = Math.max(0, this.fila.findIndex((i) => !fora.includes(i))); return this.fila.splice(k, 1)[0]; };
    const a = tira([]), b = tira([a]), c = tira([a, b]), v = (i) => i + (Math.random() < .5 ? ELA : 0); this.quem = { eu: [v(a), 1], rival: [v(b), 0], outro: [v(c), 2] };
  },
  boneco(q, x, pe, { esq = false, corre = false, some = 0 } = {}) {
    const [f, c] = this.quem[q], g = this.g;
    if (some >= 1) return;
    g.globalAlpha = 1 - some; g.drawImage(makeSprite(f, c, esq, corre ? 1 + Math.floor(clock * 9) % 2 : 0), Math.round(x) - 17, Math.round(pe) - 29); g.globalAlpha = 1;
  },
  chao(x0 = 0, x1 = 160) { for (let x = x0; x < x1; x += 16) this.g.drawImage(REI.tile.top[(x / 16 | 0) % 3], x, CHAO); },
  tabua(x, y, n) { for (let i = 0; i < n; i++) this.g.drawImage(REI.tile['='], x + i * 16, y); },
  img(im, x, y) { this.g.drawImage(im, Math.round(x - im.width / 2), Math.round(y - im.height / 2)); },
  bum(x, y, k) { if (k < 0 || k > 1) return; const g = this.g; g.globalAlpha = 1 - k; for (const [c, z] of [['#ff5a2e', 16], ['#ffb02e', 11], ['#fff3df', 6]]) { g.fillStyle = c; g.beginPath(); g.arc(x, y, z * (.5 + k * .6), 0, 7); g.fill(); } g.globalAlpha = 1; },
  texto(s, x, y, cor = '#fff3df') { const g = this.g; g.font = '8px Pixel, monospace'; g.textAlign = 'center'; g.fillStyle = '#1d1430'; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.fillText(s, x + a, y + b); g.fillStyle = cor; g.fillText(s, x, y); },
  coroa(x, pe) { this.img(REI.gold, x, pe - 24); },
  aperta(k, on = true) { if (on) this.teclas.add(k); },
};
const entre = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));     // 0 antes de a, 1 depois de b
const vai = (t, a, b, x, y) => x + (y - x) * entre(t, a, b);                // anda de x a y entre a e b
const pulo = (t, a, b, h) => { const k = entre(t, a, b); return 4 * h * k * (1 - k); };
const durante = (t, a, b) => t >= a && t < b;

const REGRAS = {
  travessia: { fina: true, dura: 5.4, pula: 'pula pra frente', seta: 'um bloco por toque', dicas: ['Cada toque na seta anda um bloco', 'Na água, só em cima da tábua. Ela leva você junto', 'Morreu, acabou: vale até onde você chegou'], cena(t) {
    const g = D.g, O = [-46, 67], L = this.L || (this.L = [{ tipo: 'chao' }, { tipo: 'pista' }, { tipo: 'pista', risca: true }, { tipo: 'rio' }, { tipo: 'chao', grama: true }, { tipo: 'chao', grama: true }, { tipo: 'chao', grama: true }]), f = this.f || (this.f = RUA.chao([{ tipo: 'chao' }, { tipo: 'chao' }, ...L], -2));
    g.save();
    g.imageSmoothingEnabled = true; g.scale(1.15, 1.15); RUA.poeChao(g, O, f, -2);
    // Pulos: [quando, coluna, fileira]. Na tábua, vai junto com ela.
    const P = [[0, 5, 0], [1.1, 5, 1], [1.6, 5, 2], [2.4, 5, 3], [3.7, 6, 4], [4.2, 6, 5]], n = P.findLastIndex((p) => t >= p[0]), a = P[Math.max(0, n - 1)], b = P[n], k = n ? Math.min(1, (t - b[0]) / .16) : 1, leva = (q) => q[2] === 3 ? Math.max(0, Math.min(t, 3.7) - 2.4) * .75 : 0;
    const c = a[1] + leva(a) + (b[1] + leva(b) - a[1] - leva(a)) * k, r = a[2] + (b[2] - a[2]) * k, z = [4, 0, 0, 2, 4, 4], eu = { fant: D.quem.eu[0], skin: D.quem.eu[1], fx: 1 }, fila = k < .5 ? a[2] : b[2];
    for (let q = 6; q >= 0; q--) {
      if (q === 4) RUA.poe(g, O, 'vaso', 0, 1, 4, 4, 4); if (q === 3) RUA.poe(g, O, 'tabua3', 0, 1, 5 + (t - 2.4) * .75, 3, -3);
      if (q === 2) RUA.poe(g, O, 'kombi', 0, -1, 9.2 - t * 3.6 + (t > 2.6 ? 12 : 0), 2); if (q === 1) RUA.poe(g, O, 'carro', 0, 1, t < 3 ? 2.6 + t * 3.4 : -4 + (t - 3) * 3.4, 1);
      if (q === fila) RUA.pessoa(g, O, eu, c, r, z[a[2]] + (z[b[2]] - z[a[2]]) * k, Math.sin(k * Math.PI) * 9, true, k < 1 ? 1 : 0);
    }
    g.restore(); D.aperta('setas', P.some(([q], i) => i && durante(t, q, q + .2))); D.texto(String(b[2]), 146, 14, '#ffd23f');
  } },
  chuva: { dura: 4.4, dicas: ['O aviso vermelho mostra onde vai cair', 'Ficar escondido embaixo não adianta: a laje quebra', 'Depois de um tempo, a água sobe'], cena(t) {
    D.chao();
    const eu = vai(t, .5, 1.2, 46, 92); D.aperta('setas', durante(t, .5, 1.2));
    for (const [x, a] of [[46, .3], [130, .8], [130, 2]]) { if (durante(t, a - .3, a + .3) && Math.floor(t * 10) % 2) { D.g.fillStyle = '#ff5a4e'; D.g.fillRect(x - 1, 4, 3, 9); D.g.fillRect(x - 1, 15, 3, 3); } if (durante(t, a + .3, a + 1)) D.img(REI.gas, x, vai(t, a + .3, a + 1, -8, a === .8 ? 28 : CHAO - 8)); }
    D.boneco('eu', eu, CHAO, { corre: durante(t, .5, 1.2) }); D.boneco('rival', 130, CHAO, { esq: true, some: entre(t, 3, 3.2) });
    D.bum(46, CHAO - 6, (t - 1.3) / .4); D.bum(130, CHAO - 10, (t - 3) / .4); if (t < 1.8) D.tabua(106, 36, 3); D.bum(130, 32, (t - 1.8) / .4); if (t > 3.3) D.coroa(eu, CHAO);
  } },
  chinelo: { dura: 4.6, acao: 'joga chinelo', dicas: ['Caiu no buraco? Volta pelo céu. Os lados também se ligam', 'Acabou? Pegue do chão ou espere cair um do céu', 'O chinelão da vó atravessa tudo: corra para pegar', 'Às vezes cai um escudo: ele aguenta uma chinelada'], cena(t) {
    D.chao(); const y = CHAO - pulo(t, 1.9, 2.6, 26);
    D.aperta('acao', durante(t, .5, .8) || durante(t, 3, 3.3)); D.aperta('pulo', durante(t, 1.9, 2.3));
    D.boneco('eu', 30, y); D.boneco('rival', 128, CHAO, { esq: true, some: entre(t, 3.6, 3.8) });
    for (const [a, x, z] of [[.5, 36, 122], [2, 122, -8], [3, 36, 122]]) if (durante(t, a, a + (z < 0 ? .75 : .6))) D.img(REI.shoe, vai(t, a, a + (z < 0 ? .75 : .6), x, z), CHAO - 10);
    D.texto(t < 1.1 ? 'x2' : 'x1', 128, 38); if (t > 3.6) D.bum(128, CHAO - 10, (t - 3.6) / .4); D.bum(124, CHAO - 10, (t - 1.1) / .3); if (t > 3.9) D.coroa(30, CHAO);
  } },
  base: { dura: 6, dicas: ['Leve 2 vezes para a sua cor e ganhe', 'Olho no machado e nos espinhos perto da base', 'Morreu? Volta em qualquer lugar do mapa'], cena(t) {
    const g = D.g; for (let c = 0; c < 10; c++) g.drawImage(c === 3 || c === 4 ? REI.tile['^'] : REI.tile.top[c % 3], c * 16, CHAO);
    const x = t < 2.4 ? vai(t, .4, 1.5, 24, 84) + vai(t, 1.9, 2.4, 0, 28) : 112 - vai(t, 2.8, 4.5, 0, 88), y = CHAO - pulo(t, .75, 1.35, 26) - pulo(t, 3.3, 3.95, 26), pegou = t > 2.4, chegou = t > 4.5, a = 3.4 + t * 2.6;
    BASE.casa(g, 24, CHAO, 1, chegou ? 1 : 0, 2, 1, pegou && !chegou);
    if (t > 1.2) BASE.caveira(g, 136, CHAO, 1); else D.boneco('rival', 136, CHAO, { esq: true });
    D.boneco('eu', x, y, { corre: durante(t, .4, 1.5) || durante(t, 1.9, 2.4) || durante(t, 2.8, 4.5), esq: pegou });
    if (!pegou) D.img(REI.gold, 116, CHAO - 5); else if (!chegou) D.coroa(x, y); BASE.machado(g, 116, 34, a, 34, true);
    if (chegou) D.texto('1/2', 62, 34, '#ffd23f'); D.aperta('setas', durante(t, .4, 1.5) || durante(t, 1.9, 2.4) || durante(t, 2.8, 4.5)); D.aperta('pulo', durante(t, .75, 1.05) || durante(t, 3.3, 3.6));
  } },
  corrida: { dura: 4.8, dicas: ['É um circuito só de ida, com chegada', 'Ficou para trás ou se machucou? Volta e perde tempo'], cena(t) {
    const cam = vai(t, 1, 3.6, 0, 150), g = D.g, x = vai(t, .3, 4, 24, 268), h = pulo(t, 1.05, 1.75, 26) + pulo(t, 2.35, 3.05, 24); g.save(); g.translate(-Math.round(cam), 0);
    for (let c = 0; c < 20; c++) if (c === 5 || c === 6) g.drawImage(REI.tile['^'], c * 16, CHAO); else if (c < 11 || c > 12) g.drawImage(REI.tile.top[c % 3], c * 16, CHAO);
    PISTA.xadrez(258, 8, 8, 64); D.boneco('rival', vai(t, .3, 4, 18, 214), CHAO - pulo(t, 1.15, 1.9, 26) - pulo(t, 2.9, 3.6, 26), { corre: t > .3 && t < 4 }); D.boneco('eu', x, CHAO - h, { corre: t > .3 && t < 4 });
    if (t > 3.9) D.texto('CHEGOU!', 236, 22, '#ffd23f'); g.restore(); D.aperta('setas', durante(t, .3, 4)); D.aperta('pulo', durante(t, 1.05, 1.4) || durante(t, 2.35, 2.7));
  } },
  trator: { dura: 5.2, dicas: ['A tela não para. São 3 vidas', 'Cuidado: tem corredor sem saída!', 'Quem vai muito na frente enxerga menos'], cena(t) {
    const cam = t * 26, g = D.g; g.save(); g.translate(-Math.round(cam), 0);
    for (let c = Math.floor((cam + 12) / 16); c < 22; c++) g.drawImage(REI.tile.top[c % 3], c * 16, CHAO);
    for (let c = 8; c < 15; c++) { g.drawImage(REI.tile.in[c % 3], c * 16, 2); g.drawImage(REI.tile.top[c % 3], c * 16, 34); } for (const y of [50, 58]) g.drawImage(REI.tile.in[1], 13 * 16, y);
    const r = vai(t, .3, 2.6, 78, 198), x = vai(t, .3, 1.6, 100, 126) + vai(t, 1.6, 4.4, 0, 116), y = t < 1.1 ? CHAO : t < 1.6 ? vai(t, 1.1, 1.6, CHAO, 34) - pulo(t, 1.1, 1.6, 6) : t < 4.1 ? 34 : vai(t, 4.1, 4.4, 34, CHAO);
    D.boneco('rival', r, CHAO, { corre: t < 2.6, some: entre(t, 4.6, 4.8) }); D.boneco('eu', x, y, { corre: t > .3 }); if (t > 2.7 && t < 4.6) D.texto('ops!', 194, 52);
    PISTA.trator(g, cam + 6, CHAO + 2, t); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(214,190,170,.6)'; g.fillRect(cam + Math.sin(t * 6 + i) * 4 + (i % 3) * 5, 4 + (i * 23 + t * 30) % 66, 8, 8); }
    g.restore(); D.aperta('setas', true); D.aperta('pulo', durante(t, 1.1, 1.5));
  } },
  enchente: { dura: 4.8, dicas: ['As lajes descem sem parar: vá pulando para a de cima', 'No ar, aperte PULO de novo para subir mais', 'Encostou na água, perde uma vida. São 2', 'Vai ficando cada vez mais rápido'], cena(t) {
    // Tudo desce; eu troco de tábua duas vezes e fico na mesma altura.
    const v = 9, y0 = 62, T = [[8, 0], [66, 26], [104, 52], [30, 78]], y = (i) => y0 - T[i][1] + t * v; for (let i = 0; i < 4; i++) D.tabua(T[i][0], y(i), 3);
    const p1 = entre(t, 1, 1.6), p2 = entre(t, 2.7, 3.3), x = p2 ? vai(t, 2.7, 3.3, 92, 124) : vai(t, .3, 1, 24, 42) + vai(t, 1, 1.6, 0, 38) + vai(t, 1.7, 2.2, 0, 12), h = p2 ? y(1) + (y(2) - y(1)) * p2 - pulo(t, 2.7, 3.3, 14) : y(0) + (y(1) - y(0)) * p1 - pulo(t, 1, 1.6, 14);
    D.boneco('rival', 20, y(0), { some: entre(t, 2.2, 2.6) }); D.boneco('eu', x, h, { corre: durante(t, .3, 1) || durante(t, 1.7, 2.2) }); D.aperta('setas', durante(t, .3, 2.2) || durante(t, 2.7, 3.3)); D.aperta('pulo', durante(t, 1, 1.3) || durante(t, 2.7, 3));
    D.g.fillStyle = 'rgba(63,150,230,.8)'; D.g.fillRect(0, 78, 160, 12); D.g.fillStyle = '#d8f0ff'; for (let i = 0; i < 160; i += 8) D.g.fillRect(i, 76 + Math.round(Math.sin(t * 5 + i / 14) * 2), 8, 2);
  } },
  rojao: { dura: 5, dicas: ['Quem está com ele corre mais', 'Quando o pavio acaba, BUM!'], cena(t) {
    D.chao(); const meu = t < 1.3, x = meu ? vai(t, .4, 1.3, 24, 90) : vai(t, 1.5, 2.3, 90, 24), r = t < 1.5 ? 104 : vai(t, 1.9, 3.4, 104, 62), b = meu ? x : r;
    D.boneco('rival', r, CHAO, { esq: true, corre: durante(t, 1.9, 3.4), some: entre(t, 3.6, 3.8) }); D.boneco('eu', x, CHAO, { esq: durante(t, 1.5, 2.3), corre: durante(t, .4, 1.3) || durante(t, 1.5, 2.3) }); D.aperta('setas', durante(t, .4, 2.3));
    if (t < 3.6) { D.img(REI.rocket, b, CHAO - 26); const h = 2 + Math.ceil((1 - t / 3.6) * 7); D.g.fillStyle = Math.floor(t * 20) % 2 ? '#ffd23f' : '#ff5a2e'; D.g.fillRect(b, CHAO - 30 - h, 1, h); D.g.fillRect(b - 1, CHAO - 32 - h, 3, 3); }
    D.bum(r, CHAO - 14, (t - 3.6) / .5); if (t > 4) D.coroa(x, CHAO);
  } },
  segura: { dura: 5.4, dicas: ['O tempo soma mesmo se você perder a coroa', 'Saiu por um túnel, aparece do outro lado', 'Serra, vidro e churrasqueira derrubam'], cena(t) {
    D.chao(); const x = t < 2 ? vai(t, .6, 1.3, 20, 84) : vai(t, 2, 2.5, 84, 96) - vai(t, 2.8, 3.8, 0, 66), r = vai(t, 1.3, 1.6, 104, 140), tem = t > 2.5;
    D.boneco('rival', r, CHAO, { esq: true }); D.boneco('eu', x, CHAO, { esq: t > 2.8, corre: durante(t, .6, 1.3) || durante(t, 2.8, 3.8) }); D.aperta('setas', durante(t, .6, 1.1) || durante(t, 2, 3.8)); D.aperta('acao', durante(t, 1.1, 1.5));
    if (t < 1.3) D.coroa(r, CHAO); else if (tem) D.coroa(x, CHAO); else D.img(REI.gold, vai(t, 1.3, 1.9, 104, 100), CHAO - 5 - pulo(t, 1.3, 1.9, 34) - vai(t, 1.3, 1.9, 14, 0));
    D.bum(100, CHAO - 10, (t - 1.3) / .25); D.texto((t < 1.3 ? 6 : 7) + 's', r, 34); D.texto((tem ? Math.min(15, Math.floor((t - 2.5) * 6)) : 0) + 's', x, 34, '#ffd23f');
  } },
  piso: { dura: 5, dicas: ['PULO duas vezes atravessa e sobe de andar', 'O piso treme antes de cair', 'Caiu, já era: só volta na próxima rodada'], cena(t) {
    const ALTO = CHAO - 40, bloco = (c, y, q) => { const k = t - q; if (k < 0) D.g.drawImage(REI.tile.I, c * 16 + (k > -.4 && Math.floor(t * 24) % 2 ? 1 : 0), y); else if (k < .6) D.g.drawImage(REI.tile.I, c * 16, y + 220 * k * k); };
    for (let c = 0; c < 10; c++) bloco(c, CHAO, c < 4 ? 1 + c * .32 : c === 7 ? 2.6 : 99);
    for (let c = 3; c < 10; c++) bloco(c, ALTO, c > 3 && c < 9 ? 3.1 + (c - 3) * .28 : 99);
    const cai = Math.max(0, t - 2.6); D.boneco('rival', 120, CHAO + 220 * cai * cai, { esq: true }); if (cai > .5) D.texto('fora!', 120, 78);
    const x = vai(t, .3, 1.5, 12, 56) + vai(t, 1.5, 2.3, 0, 14) + vai(t, 2.5, 4.2, 0, 76), y = t < 1.5 ? CHAO : t < 1.9 ? vai(t, 1.5, 1.9, CHAO, CHAO - 28) : t < 2.1 ? vai(t, 1.9, 2.1, CHAO - 28, ALTO - 12) : vai(t, 2.1, 2.3, ALTO - 12, ALTO);
    D.boneco('eu', x, y, { corre: durante(t, .3, 1.5) || durante(t, 2.5, 4.2) }); D.aperta('setas', durante(t, .3, 1.5) || durante(t, 2.5, 4.2)); D.aperta('pulo', durante(t, 1.5, 1.7) || durante(t, 1.9, 2.1));
  } },
  moedas: { dura: 4.8, dicas: ['Moeda grande vale 3', 'Um empurrão rouba uma moeda do outro'], cena(t) {
    D.chao(); const x = vai(t, .3, 2.2, 14, 96) + vai(t, 2.8, 3.05, 0, 22), n = (x > 36) + (x > 62) * 3 + (x > 84) + (t > 3.05), y = CHAO - pulo(t, .95, 1.75, 28);
    for (const [cx, cy, v] of [[36, CHAO - 9, 1], [62, CHAO - 34, 3], [84, CHAO - 9, 1]]) if (x < cx) v > 1 ? D.g.drawImage(REI.coin, cx - 6, cy - 6, 12, 12) : D.img(REI.coin, cx, cy);
    const r = vai(t, 3.05, 3.35, 132, 150); D.boneco('rival', r, CHAO, { esq: true }); D.boneco('eu', x, y, { corre: durante(t, .3, 2.2) }); D.bum(124, CHAO - 10, (t - 3.05) / .25);
    D.aperta('setas', durante(t, .3, 2.2)); D.aperta('pulo', durante(t, .95, 1.35)); D.aperta('acao', durante(t, 2.8, 3.1)); D.texto(String(n), x, 30, '#ffd23f'); D.texto(t > 3.05 ? '3' : '4', Math.min(r, 146), 38);
  } },
  pisao: { dura: 4, dicas: ['O empurrão não machuca', 'Quem pisa quica e pode emendar outro'], cena(t) {
    D.chao(); const c = t > 1.4, x = vai(t, .3, .7, 24, 40) + vai(t, .7, 1.4, 0, 60) + vai(t, 1.4, 2.1, 0, 34), y = c ? CHAO - 18 * (1 - entre(t, 1.4, 2.1)) - pulo(t, 1.4, 2.1, 22) : CHAO - vai(t, .7, 1.4, 0, 18) - pulo(t, .7, 1.4, 26);
    D.boneco('rival', 100, CHAO, { esq: true, some: entre(t, 1.5, 1.7) }); D.boneco('eu', x, y, { corre: durante(t, .3, .7) }); D.aperta('setas', durante(t, .3, 2.1)); D.aperta('pulo', durante(t, .7, 1.1));
    D.bum(100, CHAO - 10, (t - 1.4) / .4); if (c) D.texto('x2', 100, CHAO - 26 - (t - 1.4) * 6);
  } },
  jato: { dura: 5.2, pula: 'segure: voa', dicas: ['O tanque enche quando você pisa no chão', 'Depois de um tempo o teto tem espinho e desce'], cena(t) {
    D.chao(); const sobe = durante(t, .5, 1.7), x = vai(t, .8, 2.1, 30, 112), y = t < 1.7 ? CHAO - 46 * Math.sin(entre(t, .5, 1.7) * Math.PI / 2) : t < 2.1 ? vai(t, 1.7, 2.1, CHAO - 46, CHAO - 18) : CHAO - 18 * (1 - entre(t, 2.1, 2.7)) - pulo(t, 2.1, 2.7, 20), px = x + vai(t, 2.1, 2.7, 0, -34);
    D.boneco('rival', 112, CHAO, { esq: true, some: entre(t, 2.15, 2.35) }); AR.mochila(D.g, px, y - 8, 1, sobe); D.boneco('eu', px, y);
    D.bum(112, CHAO - 10, (t - 2.1) / .4); if (durante(t, 2.1, 3.1)) D.texto('x2', 112, CHAO - 26);
    if (t > 3.2) AR.espinhos(D.g, 160, vai(t, 3.2, 4.8, 8, 34)); D.aperta('pulo', sobe); D.aperta('setas', durante(t, .8, 2.1));
  } },
  pombo: { dura: 4.6, pula: 'bate asa', dicas: ['Toque várias vezes, no ritmo', 'São 3 vidas. O vão vai ficando apertado'], cena(t) {
    const T = [.5, .95, 1.4, 2.1, 2.55, 3.2, 3.65], G = D.g; let y = 44, v = -40, u = 0; for (let k = 0; k < t; k += 1 / 60) { while (u < T.length && T[u] <= k) { v = -66; u++; } v += 190 / 60; y += v / 60; }
    G.save(); for (const [a, c] of [[190, 40], [300, 50]]) AR.torre(G, a - t * 62, c, 46, 22, CHAO + 8); G.restore();
    G.fillStyle = '#5d5170'; G.fillRect(0, CHAO + 8, 160, 10); const bateu = T.find((q) => durante(t, q, q + .24)), bate = bateu !== undefined;
    AR.asas(G, 52, y, bate ? 1 : 0, bate ? (t - bateu) / .24 : 0); D.boneco('eu', 52, y + 8); D.aperta('pulo', bate);
  } },
  varal: { dura: 4, dicas: ['O aviso amarelo mostra o lado', 'Fio alto pede pulo duplo'], cena(t) {
    D.chao(); const w = 168 - Math.max(0, t - .7) * 80, y = CHAO - pulo(t, 1.75, 2.45, 34);
    if (t < .7 && Math.floor(t * 10) % 2) { D.g.fillStyle = '#ffd23f'; for (let i = 0; i < 6; i++) D.g.fillRect(156 - i, CHAO - 14 + i, 1, 11 - i * 2 > 0 ? 11 - i * 2 : 1); }
    D.boneco('rival', 118, CHAO, { some: entre(t, 1.35, 1.6) }); D.boneco('eu', 60, y); D.aperta('pulo', durante(t, 1.75, 2.15));
    if (t > .7) { D.g.fillStyle = '#1d1430'; D.g.fillRect(w - 3, CHAO - 21, 6, 4); D.g.fillRect(w - 3, CHAO - 3, 6, 3); for (let i = 0; i < 18; i += 3) { D.g.fillStyle = (i + Math.floor(t * 30)) % 2 ? '#fff' : '#6ff0ff'; D.g.fillRect(w - 1 + Math.round(Math.sin(t * 40 + i) * 2), CHAO - 18 + i, 2, 3); } }
    if (durante(t, 1.3, 1.6)) D.texto('ZAP!', 118, 38, '#6ff0ff'); if (t > 2.9) D.coroa(60, CHAO);
  } },
  fuga: { dura: 6, seta: 'lado e agacha', dicas: ['Segure PARA BAIXO para agachar', 'O empurrão joga o vizinho no obstáculo'], cena(t) {
    const v = 10, z = (q) => FUGA.ZP + (q - t) * v, y = pulo(t, 1.05, 1.7, 1.15), baixo = durante(t, 2.7, 3.35), x = vai(t, 3.8, 4.5, -.9, .3), cai = t > 3 && t < 4;
    FUGA.cena(D.g, 160, 88, { dist: t * v, curva: 0, tema: 1, objs: [{ t: 'muro', z: z(1.4) }, { t: 'varal', z: z(3) }, { t: 'caixa', c: -2.2, z: z(4.8) }],
      gente: [{ f: D.quem.eu[0], c: D.quem.eu[1], x, y, baixo, passo: 1 + Math.floor(clock * 9) % 2 }, { f: D.quem.rival[0], c: D.quem.rival[1], x: 1.4, y: pulo(t, 1.1, 1.75, 1.15), some: cai && Math.floor(t * 12) % 2, passo: 1 + Math.floor(clock * 9 + .5) % 2 }] });
    D.bum(80 + 1.4 * 21, 66, (t - 3) / .35); D.texto(t < 3 ? 'x3' : 'x2', 80 + 1.4 * 21, 40);
    D.aperta('pulo', durante(t, 1.05, 1.45)); D.aperta('setas', baixo || durante(t, 3.8, 4.5));
  } },
  pinta: { dura: 5, dicas: ['Dá para pintar por cima da cor dos outros', 'A lata de tinta pinta tudo em volta', 'Pisão na cabeça também espalha tinta'], cena(t) {
    D.chao(); D.tabua(96, 40, 3); const g = D.g, x = vai(t, .3, 2.2, 14, 104) - vai(t, 2.9, 4.6, 0, 40), r = vai(t, .3, 1.6, 150, 122), lata = t > 2.2, cor = (a, b, q) => { for (let c = Math.floor(a / 16); c <= Math.floor(b / 16); c++) { g.fillStyle = COLORS[q].c; g.fillRect(c * 16, CHAO - 1, 16, 5); g.fillStyle = COLORS[q].d; g.fillRect(c * 16 + 4, CHAO + 4, 2, 3); } };
    cor(122, 150, 0); cor(14, Math.min(x, 104), 1); if (lata) { cor(14, 150, 1); for (let i = 0; i < 3; i++) { g.fillStyle = COLORS[1].c; g.fillRect(96 + i * 16, 39, 16, 4); } } else PROVAS.find((q) => q.id === 'pinta').desenhaLata(104, vai(t, .6, 1.6, -8, CHAO - 7));
    D.bum(104, CHAO - 8, (t - 2.2) / .35); D.boneco('rival', r + vai(t, 2.2, 2.6, 0, 16), CHAO, { esq: true, corre: durante(t, .3, 1.6) }); D.boneco('eu', x, CHAO, { esq: t > 2.9, corre: durante(t, .3, 2.2) || durante(t, 2.9, 4.6) }); D.aperta('setas', durante(t, .3, 2.2) || durante(t, 2.9, 4.6)); D.texto(lata ? '13' : String(1 + Math.floor((x - 14) / 16)), x, 34, '#ffd23f');
  } },
  baile: { dura: 6, dicas: ['Borda verde: anda. Vermelha: ninguém se mexe', 'Se mexeu? Volta para o começo do andar', 'Empurre alguém na hora certa e quem volta é ele'], cena(t) {
    D.chao(); const g = D.g, par = durante(t, 1.7, 3.2), av = durante(t, 1.4, 1.7), x = vai(t, .3, 1.55, 128, 92) - vai(t, 3.3, 5, 0, 44), pego = t > 2.3, r = pego ? 146 : vai(t, .3, 2.3, 146, 70);
    PROVAS.find((q) => q.id === 'baile').dj(g, 28, CHAO, par, .9); D.boneco('rival', r, CHAO, { esq: true, corre: durante(t, .3, 2.3) }); D.boneco('eu', x, CHAO, { esq: true, corre: durante(t, .3, 1.5) || durante(t, 3.3, 5) }); D.bum(74, CHAO - 10, (t - 2.3) / .35);
    const q = par ? '#ff5a4e' : av ? '#ffd23f' : '#58d05a'; g.fillStyle = q; for (const z of [[0, 0, 160, 3], [0, 85, 160, 3], [0, 0, 3, 88], [157, 0, 3, 88]]) g.fillRect(...z); D.texto(par ? 'PAROU!' : av ? 'FREIA!' : 'ANDA!', 90, 22, q); D.aperta('setas', durante(t, .3, 1.5) || durante(t, 3.3, 5)); if (t > 5) D.coroa(x, CHAO);
  } },
  pipa: { dura: 4.6, topo: true, golpe: 'CORTA', acao: 'corta a linha', seta: 'move a pipa', dicas: ['Apareceu o X na linha? Aperte CORTA que a pipa vai sozinha', 'Pipa avoada dá linha dupla: aguenta um corte', 'Lá embaixo não tem vento: não fique parado'], cena(t) {
    const g = D.g; D.chao(); const x = vai(t, .3, 1.2, 40, 74) + vai(t, 1.5, 1.75, 0, 66), y = vai(t, .3, 1.2, 22, 44), c = t > 1.62, s = t - 1.62; D.boneco('eu', 34, CHAO); D.boneco('rival', 112, CHAO);
    PIPA.linha(g, 41, CHAO - 17, x, y); if (!c) PIPA.linha(g, 119, CHAO - 17, 112, 20); else { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(119, CHAO - 27, 1, 10); }
    PIPA.pipa(g, c ? 112 + s * 10 : 112, c ? 20 + s * 9 : 20 + Math.sin(t * 3) * 2, 0, c ? Math.sin(t * 4) * .6 : 0, 1); PIPA.pipa(g, x, y, 1, durante(t, 1.5, 1.75) ? .6 : 0, 1); D.bum(114, 44, (t - 1.6) / .3); D.texto(c ? 'x2' : 'x3', 142, 62); D.aperta('setas', durante(t, .3, 1.75)); D.aperta('acao', durante(t, 1.5, 1.9));
  } },
  gol: { dura: 4.4, golpe: 'CHUTA', acao: 'perto da bola', dicas: ['Os dois gols valem para todo mundo', 'Segure para cima e chute: bola alta', 'Depois de um tempo entra outra bola. 3 gols ganham'], cena(t) {
    const g = D.g; D.chao(); GOL.trave(g, 160, CHAO, 1); const x = vai(t, .3, 1.2, 20, 62), foi = t > 1.3, b = foi ? vai(t, 1.3, 2, 76, 148) : 76, y = CHAO - 7 - (foi ? pulo(t, 1.3, 2, 30) : 0); D.boneco('rival', 104, CHAO - pulo(t, 1.5, 2.1, 10), { esq: true });
    D.boneco('eu', x, CHAO - (t > 2.2 ? Math.abs(Math.sin(t * 7)) * 8 : 0), { corre: durante(t, .3, 1.2) }); D.img(GOL.bola(), b, y); D.bum(74, CHAO - 8, (t - 1.3) / .25); D.aperta('setas', durante(t, .3, 1.2)); D.aperta('acao', durante(t, 1.2, 1.6)); if (t > 2) D.texto('GOL!', 80, 28, '#ffd23f');
  } },
  treta: { dura: 4, topo: true, dicas: ['O último em pé ganha a rodada', 'A laje vai caindo pelas beiradas'], cena(t) {
    D.laje(16, 12, 7, 4, t > 2.6 ? 6 : 9);
    const x = vai(t, .3, .8, 50, 70) + vai(t, .9, 1.1, 0, 22), r = vai(t, 1.1, 1.7, 112, 144), k = entre(t, 1.6, 2.2);
    D.boneco('rival', r, 54 + 40 * k, { esq: true, some: k }); D.boneco('eu', x, 54, { corre: durante(t, .3, .8) }); D.bum(102, 44, (t - 1.1) / .25); D.aperta('setas', durante(t, .3, .8)); D.aperta('acao', durante(t, .9, 1.2)); if (t > 2.4) D.coroa(x, 54);
  } },
};
// Laje vista de cima; `n` colunas inteiras, o resto já caiu.
D.laje = function (x0, y0, cols, rows, n) { const g = this.g; for (let r = 0; r < rows; r++) for (let c = 0; c < Math.min(cols, n); c++) { g.fillStyle = (r + c) % 2 ? '#c0573f' : '#cc6549'; g.fillRect(x0 + c * 16, y0 + r * 16, 16, 16); g.fillStyle = '#e08a62'; g.fillRect(x0 + c * 16, y0 + r * 16, 16, 1); } };

const REGRA = {
  atual() { const m = game.mode; return { id: m.id, nome: m.name, tip: m.tip, ...(m.regra || REGRAS[m.id]) }; },
  // Texto que vai para o celular.
  ui(p, boss) {
    const r = this.atual(), falta = players.filter((q) => this.falta(q) && !q.bot);
    return { nome: r.nome, tip: r.tip, dicas: r.dicas, dentro: p.alive, pronto: !!p.pronto, falta: falta.map((q) => q.name), forcar: p === boss && !!p.pronto && phaseT > 12 };
  },
  falta(p) { return p.alive && (p.bot ? phaseT < p.lendo : p.online && !p.pronto); },
  start() { players.forEach((p, i) => { p.pronto = false; p.lendo = .5 + i * .25; toPhone(p, { t: 'buzz', ms: 60 }); }); this.avisou = false; this.key = ''; this.t0 = clock; D.reveza(); },
  step() {
    if (phaseT > 12 && !this.avisou) { this.avisou = true; refresh(); } // libera o "começar já"
    return phaseT > 1 && !players.some((p) => this.falta(p));
  },
  // Céu claro com o morro atrás: o contorno escuro dos bonecos aparece bem.
  fundo(g, topo) {
    for (const [c, y] of [['#5fb4e6', 0], ['#7cc6ec', 22], ['#9ad6f0', 42], ['#b9e4f2', 60]]) { g.fillStyle = c; g.fillRect(0, y, 160, 88 - y); }
    for (let i = 0; i < 9; i++) { const h = 14 + i * 37 % 17; g.fillStyle = i % 2 ? '#7fb3cf' : '#8fc0d8'; g.fillRect(i * 19 - 4, 88 - h - (topo ? 0 : 14), 18, 60); }
  },
  draw() {
    REI.art();
    const vez = REI.playing ? REI.andamento() : ''; if ($('r-vez').textContent !== vez) $('r-vez').textContent = vez;
    const r = this.atual(), cv = $('demo'), g = D.g = cv.getContext('2d');
    if (this.key !== r.id) {
      this.key = r.id; $('r-nome').textContent = r.nome; $('r-tip').textContent = r.tip; $('r-dicas').textContent = '';
      for (const d of r.dicas) { const li = document.createElement('li'); li.textContent = d; $('r-dicas').append(li); }
      $('k-acao').lastElementChild.textContent = r.acao || 'avança e empurra'; $('k-acao').firstElementChild.textContent = r.golpe || (r.acao ? 'CHINELO' : 'EMPURRÃO'); $('k-pulo').hidden = !!r.topo || !!r.so; $('k-acao').hidden = r.so === 'setas'; $('k-setas').hidden = r.so === 'botao'; $('k-setas').lastElementChild.textContent = r.seta || 'anda'; $('k-pulo').lastElementChild.textContent = r.pula || (r.seta ? 'pula' : '2x no ar');
    }
    const k = r.fina ? 4 : 1; if (cv.width !== 160 * k) { cv.width = 160 * k; cv.height = 88 * k; g.scale(k, k); cv.classList.toggle('fina', k > 1); }
    D.teclas.clear(); g.imageSmoothingEnabled = false; this.fundo(g, r.topo);
    r.cena((clock - this.t0) % r.dura);
    for (const k of ['setas', 'pulo', 'acao']) $('k-' + k).classList.toggle('on', D.teclas.has(k));
    const box = $('r-turma'), st = players.map((p) => p.name + p.fant + p.skin + this.falta(p) + p.alive).join();
    if (this.st === st) return;
    this.st = st; box.textContent = '';
    for (const p of players) if (p.alive) { const d = document.createElement('div'), ok = !this.falta(p), b = document.createElement('b'); b.textContent = ok ? 'PRONTO!' : 'lendo...'; d.className = ok ? 'ok' : ''; d.append(rosto(p.fant, p.skin), p.name, b); box.append(d); }
  },
};
