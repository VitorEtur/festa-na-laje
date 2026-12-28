'use strict';
// Bonecos em pixel art, usados na TV e no celular.
// c = cor, d = sombra, k = contorno, w = branco, t = enfeite
const COLORS = [
  { name: 'vermelho', c: '#ff5a4e', d: '#b52b3a', t: '#ffd34d' },
  { name: 'azul', c: '#3fa7ff', d: '#2361b8', t: '#ffffff' },
  { name: 'verde', c: '#58d05a', d: '#278346', t: '#ff7ab8' },
  { name: 'amarelo', c: '#ffd23f', d: '#c98716', t: '#7a4b2a' },
  { name: 'roxo', c: '#b277ff', d: '#6b3bb8', t: '#7df0d0' },
  { name: 'laranja', c: '#ff9838', d: '#b8541c', t: '#3fa7ff' },
  { name: 'rosa', c: '#ff86c3', d: '#b8437f', t: '#ffffff' },
  { name: 'ciano', c: '#4fe3dc', d: '#1f8d95', t: '#ff5a4e' },
];
const TOPS = [
  ['....t..t..t...', '....tttttt....', '....tttttt....'], // coroa
  ['.....tttt.....', '....cccccc....', '...ccccccccccc'], // boné
  ['..tt......tt..', '..ttt....ttt..', '...tt....tt...'], // laços
  ['....tttttt....', '...tttttttt...', '..tt......tt..'], // cabelo
  ['......tt......', '......kk......', '......kk......'], // antena
  ['......tt......', '.....tttt.....', '....tttttt....'], // cone
  ['...cc....cc...', '...ct....tc...', '...cc....cc...'], // orelhas
  ['..t........t..', '..tt......tt..', '...tt....tt...'], // chifres
];
const BODY = [
  '....kkkkkk....', '..kkcccccckk..', '.kcccccccccck.', '.kccwwccwwcck.',
  '.kccwkccwkcck.', '.kcccccccccck.', '.kccckkkkccck.', '.kdccccccccdk.',
  '..kddddddddk..', '...kkk..kkk...',
];
const SPRITE_W = 14, SPRITE_H = 13;

function makeSprite(i, flip) {
  const cv = document.createElement('canvas');
  cv.width = SPRITE_W; cv.height = SPRITE_H;
  const g = cv.getContext('2d'), pal = { ...COLORS[i], k: '#1d1430', w: '#ffffff' };
  TOPS[i].concat(BODY).forEach((row, y) => {
    for (let x = 0; x < SPRITE_W; x++) {
      if (row[x] === '.') continue;
      g.fillStyle = pal[row[x]];
      g.fillRect(flip ? SPRITE_W - 1 - x : x, y, 1, 1);
    }
  });
  return cv;
}
