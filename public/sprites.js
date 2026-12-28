'use strict';
// Bonecos em pixel art, usados na TV e no celular.
// Cada jogador tem uma fantasia (FANTASIAS) e uma cor (COLORS). A cor entra num detalhe da roupa.
// c = cor, d = sombra
const COLORS = [
  { name: 'vermelho', c: '#ff5a4e', d: '#b52b3a' }, { name: 'azul', c: '#3fa7ff', d: '#2361b8' },
  { name: 'verde', c: '#58d05a', d: '#278346' }, { name: 'amarelo', c: '#ffd23f', d: '#c98716' },
  { name: 'roxo', c: '#b277ff', d: '#6b3bb8' }, { name: 'laranja', c: '#ff9838', d: '#b8541c' },
  { name: 'rosa', c: '#ff86c3', d: '#b8437f' }, { name: 'ciano', c: '#4fe3dc', d: '#1f8d95' },
];

function pixels(rows, pal, flip) {
  const cv = document.createElement('canvas');
  cv.width = rows[0].length; cv.height = rows.length;
  const g = cv.getContext('2d');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) if (row[x] !== '.') { g.fillStyle = pal[row[x]]; g.fillRect(flip ? row.length - 1 - x : x, y, 1, 1); }
  });
  return cv;
}

// Corpo: cabeça x 10-23, y 9-16; roupa y 17-21; pernas y 22-24. Olhos em x 15 e 20, y 12. Olha para a direita.
const BW = 34, BH = 27, INK = '#1d1430', OLHOS = [15, 20];
const PELE = ['#8a5434', '#c98a5a', '#f0b98a'];
// R(cor, x, y, l, a) = retângulo; O(cor, x, y, l, a, r) = retângulo de cantos cortados;
// olhos() = olhos normais; c = cor do jogador, d = sombra dela, k = passo da corrida (0, 1 ou 2).
const FANTASIAS = [
  { id: 'morcego', nome: 'Morcego', pele: PELE[2], roupa: '#6d7391', perna: '#30345a', pe: '#1f2242',
    tras({ R, c, d, k }) { for (let i = 0; i < 14; i++) R(i % 5 === 4 ? d : c, 5 - Math.min(2, i >> 2) - (k && i > 8 ? 1 : 0), 11 + i - (k === 1 ? 1 : 0), 20, 1); },
    frente({ R, O }) {
      R('#ffd23f', 10, 21, 14, 1); R(INK, 15, 18, 5, 1); R(INK, 16, 19, 3, 1);
      O('#30345a', 10, 9, 14, 6, 2); R('#30345a', 10, 11, 3, 6);
      for (const x of [11, 20]) { R('#30345a', x, 6, 3, 3); R('#30345a', x + 1, 4, 1, 2); }
      for (const x of OLHOS) R('#ffffff', x - 1, 12, 2, 2);
      R(INK, 15, 16, 3, 1);
    },
    nuca: ['#30345a', 9], costas({ R, c, d }) { R(c, 9, 17, 16, 7); for (const x of [12, 16, 21]) R(d, x, 18, 1, 6); } },
  { id: 'funkeiro', nome: 'Funkeiro', pele: PELE[0], roupa: '#f7f1e6', perna: '#3b62a8', pe: '#f7f1e6',
    frente({ R, c, d, olhos }) {
      R('#ffc21a', 15, 17, 1, 2); R('#ffc21a', 19, 17, 1, 2); R('#ffc21a', 16, 19, 3, 2);
      olhos(); R(c, 11, 6, 12, 1); R(c, 10, 7, 14, 4); R(d, 7, 10, 4, 1); R('#ffffff', 17, 8, 2, 2);
      R('#e63b5a', 13, 12, 11, 2); for (const x of OLHOS) R('#ffb02e', x - 1, 12, 3, 1);
      R('#ffffff', 15, 16, 3, 1);
    },
    nuca: [PELE[0], 11], costas({ R, c, d }) { R('#ffc21a', 13, 17, 8, 1); R('#ffffff', 16, 8, 3, 2); } },
  { id: 'lutador', nome: 'Lutador', pele: PELE[1], roupa: PELE[1], perna: 'c', pe: '#ffd23f',
    frente({ R, O, c, olhos }) {
      R('#ffd23f', 10, 20, 14, 2); R('#ffffff', 16, 20, 3, 2);
      O(c, 10, 9, 14, 8, 2); for (const x of OLHOS) R('#ffd23f', x - 2, 11, 4, 4);
      olhos(); R('#ffd23f', 17, 9, 2, 2); R(INK, 15, 16, 3, 1);
    },
    nuca: ['c', 9], costas({ R, c, d }) { R('#ffd23f', 16, 9, 2, 7); R('#ffd23f', 10, 20, 14, 2); } },
  { id: 'astronauta', nome: 'Astronauta', pele: '#f2f4fa', roupa: '#f2f4fa', perna: '#cdd3e4', pe: 'c',
    frente({ R, O, c }) {
      R(c, 10, 21, 14, 1); R('#ff5a4e', 15, 18, 2, 1); R('#3fa7ff', 18, 18, 2, 1);
      O('#f2f4fa', 9, 8, 16, 9, 3); O('#2b4a8a', 12, 10, 12, 6, 1); R('#8fd0ff', 20, 11, 2, 1); R('#8fd0ff', 21, 12, 1, 1);
      for (const x of OLHOS) R('#ffffff', x, 12, 1, 2);
      R('#cdd3e4', 11, 5, 1, 3); R(c, 10, 4, 3, 2);
    },
    nuca: ['#f2f4fa', 9], costas({ R, c, d }) { R('#aab2c5', 12, 15, 10, 7); R(c, 13, 16, 8, 2); R('#ff5a4e', 14, 19, 2, 1); } },
  { id: 'cangaceiro', nome: 'Cangaceiro', pele: PELE[1], roupa: '#b9834a', perna: '#8a5a30', pe: '#5b371f',
    frente({ R, O, c, olhos }) {
      R(c, 11, 17, 12, 1); R(c, 16, 18, 3, 1); for (let i = 0; i < 4; i++) R('#5b371f', 11 + i, 18 + i, 1, 1); R('#5b371f', 10, 21, 14, 1);
      olhos(); O('#8a5a30', 8, 6, 18, 5, 2); R('#5b371f', 9, 10, 16, 1); R('#ffd23f', 16, 7, 2, 2); R('#ffffff', 12, 8, 1, 1); R('#ffffff', 21, 8, 1, 1);
      R('#3a2418', 14, 15, 7, 1); R(INK, 16, 16, 2, 1);
    },
    nuca: ['#5b371f', 11], costas({ R, c, d }) { R(c, 11, 17, 12, 1); for (let i = 0; i < 4; i++) R('#5b371f', 20 - i, 18 + i, 1, 1); } },
  { id: 'dino', nome: 'Dino', pele: PELE[2], roupa: '#4fb64f', perna: '#4fb64f', pe: '#2f7f3a',
    tras({ R, c, k }) { const y = k === 1 ? 1 : 0; R('#4fb64f', 5, 19 + y, 6, 3); R('#4fb64f', 3, 17 + y, 3, 3); for (const z of [10, 14]) R(c, 8, z, 3, 2); },
    frente({ R, O, olhos }) {
      R('#d8efa0', 15, 17, 8, 5); O('#4fb64f', 9, 6, 17, 5, 1); R('#4fb64f', 9, 9, 4, 8);
      R('#ffffff', 17, 6, 2, 2); R(INK, 18, 6, 1, 2); for (let x = 14; x < 25; x += 2) R('#ffffff', x, 11, 1, 1);
      olhos(); R(INK, 16, 16, 2, 1);
    },
    nuca: ['#4fb64f', 9], costas({ R, c, d }) { R('#4fb64f', 10, 9, 15, 8); for (const y of [7, 11, 15, 19]) R(c, 16, y, 2, 3); R('#2f7f3a', 15, 22, 4, 3); } },
  { id: 'churrasqueiro', nome: 'Churrasqueiro', pele: PELE[2], roupa: 'c', perna: '#3a3f5c', pe: '#1f2242',
    frente({ R, O, olhos }) {
      R('#ffffff', 12, 17, 10, 5); R('#ff5a4e', 16, 19, 3, 2);
      olhos(); O('#ffffff', 10, 4, 14, 4, 1); R('#ffffff', 11, 7, 12, 3); R('#cdd3e4', 11, 9, 12, 1);
      R('#5b371f', 14, 15, 8, 1); R('#5b371f', 13, 16, 1, 1); R('#5b371f', 21, 16, 1, 1);
    },
    nuca: ['#5b371f', 11], costas({ R, c, d }) { R('#ffffff', 10, 19, 14, 1); R('#ffffff', 16, 19, 2, 3); } },
  { id: 'capivara', nome: 'Capivara', pele: '#a8703f', roupa: '#a8703f', perna: '#8a5830', pe: '#5b371f',
    frente({ R, c }) {
      R(c, 10, 17, 14, 1); R('#7a4a28', 10, 8, 3, 2); R('#7a4a28', 19, 8, 3, 2);
      for (const x of OLHOS) R(INK, x - 1, 12, 2, 2);
      R('#8a5830', 15, 14, 10, 3); R(INK, 23, 14, 2, 1);
      R('#ff9838', 15, 5, 5, 4); R('#ffc27a', 16, 5, 2, 1); R('#58d05a', 17, 4, 2, 1);
    },
    nuca: ['#a8703f', 10], costas({ R, c, d }) { R('#a8703f', 10, 10, 15, 7); R(c, 10, 17, 14, 1); } },
  { id: 'caveira', nome: 'Caveira', pele: '#f4f1e6', roupa: '#2b2d45', perna: '#2b2d45', pe: '#f4f1e6',
    frente({ R, c }) {
      R('#f4f1e6', 17, 18, 1, 4); R('#f4f1e6', 14, 18, 7, 1); R('#f4f1e6', 15, 20, 5, 1); R(c, 10, 17, 14, 1); R(c, 11, 18, 2, 3);
      for (const x of OLHOS) { R(INK, x - 2, 11, 4, 3); R(c, x, 12, 1, 1); }
      R(INK, 18, 14, 1, 1); for (const x of [14, 16, 18, 20, 22]) R(INK, x, 15, 1, 2); R('#c9c4b2', 10, 14, 2, 2);
    },
    nuca: ['#f4f1e6', 9], costas({ R, c, d }) { R(c, 10, 17, 14, 1); R('#f4f1e6', 16, 18, 2, 4); R('#c9c4b2', 13, 10, 1, 3); R('#c9c4b2', 14, 12, 1, 2); } },
  { id: 'ninja', nome: 'Ninja', pele: '#34374f', roupa: '#34374f', perna: '#262840', pe: '#1a1b2e',
    tras({ R, c, d, k }) { const y = k === 1 ? 1 : 0; R(c, 5, 10 - y, 6, 2); R(d, 4, 12 + y, 5, 2); },
    frente({ R, c, olhos }) {
      R(c, 10, 20, 14, 1); R(c, 13, 21, 2, 1); for (let i = 0; i < 3; i++) R('#50546f', 14 + i, 17 + i, 2, 1);
      R(PELE[2], 12, 12, 12, 3); olhos(); R(c, 10, 10, 14, 2); R(INK, 14, 12, 3, 1); R(INK, 19, 12, 3, 1);
    },
    nuca: ['#34374f', 9], costas({ R, c, d }) { R(c, 10, 10, 14, 2); R(c, 16, 12, 2, 5); R(d, 18, 12, 2, 3); R(c, 10, 20, 14, 1); } },
  { id: 'pirata', nome: 'Pirata', pele: PELE[1], roupa: '#f7f1e6', perna: '#3a3f5c', pe: '#5b371f',
    frente({ R, O, c, olhos }) {
      R(c, 10, 18, 14, 1); R(c, 10, 20, 14, 1); R('#5b371f', 10, 21, 14, 1); R('#ffd23f', 16, 21, 2, 1);
      olhos(); O('#262840', 8, 5, 18, 5, 2); R('#262840', 13, 4, 8, 1); R('#ffd23f', 8, 9, 18, 1); R('#ffffff', 16, 5, 3, 2); R('#ffffff', 16, 7, 1, 1); R('#ffffff', 18, 7, 1, 1);
      R(INK, 18, 12, 4, 3); R(INK, 10, 11, 14, 1); R('#5b371f', 13, 15, 10, 2); R(INK, 16, 16, 3, 1);
    },
    nuca: ['#5b371f', 11], costas({ R, c, d }) { R(c, 10, 18, 14, 1); R(c, 10, 20, 14, 1); R('#ffd23f', 8, 9, 18, 1); } },
  { id: 'motoboy', nome: 'Motoboy', pele: PELE[0], roupa: '#3a3f5c', perna: '#3b62a8', pe: '#1f2242',
    tras({ R, c, d }) { R(d, 3, 11, 8, 10); R(c, 3, 11, 7, 9); R('#ffffff', 5, 14, 3, 3); },
    frente({ R, O, c, d }) {
      R('#e8f58a', 10, 19, 14, 1); R('#1f2242', 17, 17, 1, 5);
      O(c, 9, 7, 16, 10, 3); R(d, 9, 14, 3, 2); R('#262840', 13, 11, 12, 4); R('#8fd0ff', 20, 11, 3, 1); R('#8fd0ff', 22, 12, 2, 1);
      for (const x of OLHOS) R('#ffffff', x, 12, 1, 2);
      R('#ffffff', 16, 7, 3, 2);
    },
    nuca: ['c', 9], costas({ R, c, d }) { R(d, 9, 16, 16, 1); R(d, 10, 14, 14, 9); R(c, 10, 14, 14, 8); R('#ffffff', 14, 16, 6, 4); } },
  { id: 'seguranca', nome: 'Segurança', pele: PELE[0], roupa: '#262840', perna: '#262840', pe: '#12131f',
    frente({ R, c }) {
      R('#ffffff', 15, 17, 5, 2); R('#ffffff', 16, 19, 3, 1); R(c, 17, 17, 1, 4);
      R('#a96f4a', 14, 10, 4, 1); R(INK, 12, 12, 12, 1); R(INK, 13, 12, 4, 3); R(INK, 18, 12, 5, 3); R('#6d7391', 14, 13, 1, 1); R('#6d7391', 19, 13, 1, 1);
      R('#ffffff', 11, 13, 1, 2); R('#ffffff', 10, 15, 1, 2); R('#3d2416', 13, 16, 9, 1); R(INK, 16, 15, 4, 1);
    },
    nuca: [PELE[0], 9], costas({ R, c, d }) { R('#6d4026', 12, 15, 10, 1); R('#ffffff', 13, 17, 8, 1); } },
  { id: 'craque', nome: 'Craque', pele: PELE[1], roupa: 'c', perna: '#ffffff', pe: INK,
    frente({ R, d, olhos }) {
      R('#ffffff', 15, 18, 1, 3); R('#ffffff', 17, 18, 3, 1); R('#ffffff', 17, 20, 3, 1); R('#ffffff', 17, 18, 1, 3); R('#ffffff', 19, 18, 1, 3); R(d, 10, 17, 1, 5); R(d, 23, 17, 1, 5);
      olhos(); R('#5b371f', 10, 9, 14, 1); R('#5b371f', 10, 10, 2, 4); R('#ffe27a', 12, 7, 11, 3); R('#ffe27a', 13, 5, 2, 2); R('#ffe27a', 16, 5, 2, 2); R('#ffe27a', 19, 5, 3, 2); R('#e0a24a', 12, 9, 11, 1);
      R('#ffffff', 15, 16, 4, 1);
    },
    nuca: ['#5b371f', 10], costas({ R, c, d }) { R('#ffffff', 14, 18, 1, 4); R('#ffffff', 17, 18, 3, 1); R('#ffffff', 17, 21, 3, 1); R('#ffffff', 17, 18, 1, 4); R('#ffffff', 19, 18, 1, 4); } },
  { id: 'palhaco', nome: 'Palhaço', pele: '#fbf3ea', roupa: '#ffd23f', perna: 'c', pe: '#e63b5a',
    frente({ R, O, c, d, olhos }) {
      for (let x = 10; x < 24; x += 2) R(x % 4 ? '#ffffff' : c, x, 17, 2, 1); R(c, 16, 19, 2, 2); R('#3fa7ff', 12, 19, 1, 1); R('#3fa7ff', 21, 19, 1, 1);
      O(c, 7, 8, 5, 6, 1); O(c, 22, 8, 5, 6, 1); R(d, 8, 12, 3, 1); R(d, 23, 12, 3, 1);
      for (const x of OLHOS) R('#3fa7ff', x - 1, 11, 2, 5); olhos();
      R('#e63b5a', 14, 16, 7, 1); R('#e63b5a', 17, 13, 2, 2);
      R('#6b3bb8', 15, 7, 5, 2); R('#6b3bb8', 16, 5, 3, 2); R('#ffd23f', 17, 4, 1, 1);
    },
    nuca: ['#fbf3ea', 9], costas({ R, c, d }) { R(c, 10, 10, 2, 4); R(c, 22, 10, 2, 4); for (let x = 10; x < 24; x += 2) R(x % 4 ? '#ffffff' : c, x, 17, 2, 1); R('#3fa7ff', 13, 19, 2, 2); R(c, 19, 19, 2, 2); } },
  { id: 'et', nome: 'ET', pele: '#9be06a', roupa: '#aab2c5', perna: '#8089a3', pe: 'c',
    frente({ R, O, c }) {
      R(c, 10, 17, 14, 1); R(c, 15, 19, 5, 2); R('#ffffff', 16, 19, 1, 1);
      O('#9be06a', 8, 7, 18, 6, 2); R('#c4f59a', 11, 8, 4, 1);
      for (const x of [12, 19]) { R(INK, x, 11, 4, 3); R(INK, x + 1, 14, 2, 1); R('#ffffff', x + 1, 11, 1, 1); }
      R('#5d9a3a', 16, 16, 3, 1);
      for (const x of [11, 21]) { R('#5d9a3a', x, 5, 1, 2); R(c, x - 1, 4, 2, 1); }
    },
    nuca: ['#9be06a', 10], costas({ R, c, d }) { R(c, 10, 17, 14, 1); R('#8089a3', 13, 18, 8, 4); R(c, 15, 19, 4, 1); } },
];

const CONTORNO = .38; // força da linha clara em volta do boneco (0 some, 1 é branco cheio)
const bonecos = new Map();
// Boneco pronto, já com contorno. passo: 0 parado, 1 e 2 correndo.
function makeSprite(fant, cor, flip = false, passo = 0, costas = false) {
  const key = `${fant}/${cor}/${flip}/${passo}/${costas}`;
  if (bonecos.has(key)) return bonecos.get(key);
  const F = FANTASIAS[fant], { c, d } = COLORS[cor];
  const tela = () => { const cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; return cv; };
  const cv = tela(), s = cv.getContext('2d');
  if (flip) { s.translate(BW, 0); s.scale(-1, 1); }
  const R = (q, x, y, w, h) => { s.fillStyle = q === 'c' ? c : q; s.fillRect(x, y, w, h); };
  const O = (q, x, y, w, h, r) => { for (let i = 0; i < h; i++) { const z = Math.max(0, r - i, r - (h - 1 - i)); R(q, x + z, y + i, w - 2 * z, 1); } };
  const olhos = () => { for (const x of OLHOS) { R('#ffffff', x - 1, 12, 2, 3); R(INK, x, 13, 1, 2); } };
  const kit = { R, O, c, d, k: passo, olhos };
  if (F.tras && !costas) F.tras(kit);
  [12, 19].forEach((x, i) => { const h = passo === i + 1 ? 2 : 3; R(F.perna, x, 22, 3, h - 1); R(F.pe, x, 21 + h, 3, 1); });
  O(F.pele, 10, 9, 14, 12, 2); R(F.roupa, 10, 17, 14, 4); R(F.roupa, 11, 21, 12, 1);
  F.frente(kit);
  if (costas) { // visto por trás: o chapéu fica, o rosto e a frente da roupa somem
    const [q, y] = F.nuca;
    O(q, 10, y, 14, 17 - y, y < 10 ? 2 : 0); R(F.roupa, 10, 17, 14, 4); R(F.roupa, 11, 21, 12, 1);
    F.costas(kit);
  }
  const borda = (im, q, forca = 1) => {
    const o = tela(), t = o.getContext('2d');
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.drawImage(im, x, y);
    t.globalCompositeOperation = 'source-in'; t.fillStyle = q; t.fillRect(0, 0, BW, BH);
    t.globalCompositeOperation = 'destination-out'; t.drawImage(im, 0, 0); // só a borda
    if (forca < 1) { t.globalCompositeOperation = 'destination-in'; t.globalAlpha = forca; t.fillRect(0, 0, BW, BH); t.globalAlpha = 1; }
    t.globalCompositeOperation = 'source-over'; t.drawImage(im, 0, 0);
    return o;
  };
  const out = borda(borda(cv, INK), '#fffaf0', CONTORNO);
  bonecos.set(key, out);
  return out;
}
// Cópias para pôr na página: corpo inteiro ou só o rosto (placar e topo do celular).
function recorte(fant, cor, x, y, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(makeSprite(fant, cor), -x, -y); return cv; }
const corpo = (fant, cor) => recorte(fant, cor, 1, 0, 32, 27);
const rosto = (fant, cor) => recorte(fant, cor, 6, 2, 22, 16);
