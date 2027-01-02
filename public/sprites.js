'use strict';
// Bonecos em pixel art, usados na TV e no celular.
const VERSAO = '0.34'; // aparece na tela inicial da TV e no celular; aumente a cada publicação. Fica em 0.x até a versão definitiva, que será a 1.0 (a antiga 2.3 equivale à 0.23)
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
const BW = 34, BH = 31, INK = '#1d1430', OLHOS = [15, 20];
const PELE = ['#8a5434', '#c98a5a', '#f0b98a'];
// R(cor, x, y, l, a) = retângulo; O(cor, x, y, l, a, r) = retângulo de cantos cortados;
// olhos() = olhos normais; c = cor do jogador, d = sombra dela, k = passo da corrida (0, 1 ou 2).
// As quatro opções do Wellito compartilham a silhueta e o rosto.
function criarWellitos() {
  const sombra='#e4ad9a',barba='#a77d6f',baixo='#483a3b';
  const pele='#ffdbca',fio='#372e33',reg='#06c8c7',br='#fff9ee',coral='#fc4a61',mar='#433876',ouro='#ffce32';
  const nomes=['Rei do X-Salada','Modo Soneca','Máquina Zero','Última Forma'];
  function onda(R,x,y){
   R(mar,x,y+2,7,1);R(mar,x+2,y+1,4,1);R(br,x+3,y,4,1);R(br,x+2,y+1,2,1);R(br,x,y+2,2,1);R(br,x+6,y+1,1,1);
  }
  const ids = ['wellito', 'wellito-sono', 'wellito-zero', 'wellito-rei'];
  function mochila(R){R('#c42d49',13,16,8,6);R('#ff6271',14,17,6,2);R(ouro,19,19,1,1)}return nomes.map((variacao,i)=>({
   id: ids[i], nome: "Wellito 0 Testo", variacao, pele,roupa:reg,perna:pele,pe:INK,nuca:[fio,7],
   frente({R,O,k,c}){
   const sono=i===1,zero=i===2,rei=i===3,h=k===1?1:0;
   if(rei){
    for(let j=0;j<7;j++)R(j===6?mar:coral,22,16+j-h,5+Math.floor(j*.7),1);
    onda(R,23,18-h);
   }
   O(pele,10,5,14,13,3);
   R(pele,11,15,12,2);R(sombra,13,17,8,1);
   for(const x of [9,23]){R(sombra,x,11,2,3);R(pele,x,11,2,2)}
   R(fio,12,5,10,1);
   R(baixo,11,6,12,1);
   for(const x of [10,22])R(fio,x,7,2,2);
   for(const x of [10,23])R(baixo,x,9,1,2);
   if(!zero){
    R(fio,11,6,3,1);R(fio,20,6,3,1);R(fio,15,6,4,1);R(baixo,15,7,4,1);
   }else{
    R('#86736b',12,5,10,1);R('#ae9383',13,6,8,1);
   }
   R(sombra,17,13,2,1);
   for(const x of [11,22]) R(sombra,x,14,1,2);
   for(const x of [12,21]) R(barba,x,16,1,1);
   R('#c29181',15,17,4,1);
   if(sono){
    for(const x of [13,19])R(INK,x,13,3,1);
    R(barba,15,14,4,1);R('#904139',16,15,2,1);
    for(const [x,y] of [[25,6],[28,1]]){R(br,x,y,4,1);R(br,x+2,y+1,1,1);R(br,x+1,y+2,1,1);R(br,x,y+3,4,1)}
   }else if(zero){
    for(const x of [13,19]){R(br,x,12,3,2);R(INK,x+1,12,1,1)}
    R(fio,12,10,3,1);R(fio,15,11,2,1);R(fio,18,11,2,1);R(fio,20,10,3,1);R(barba,15,14,5,1);R('#8b4144',16,15,4,1);
   }else{
    for(const x of [12,19]){R(baixo,x,10,3,1);R(br,x,11,3,2);R(INK,x+1,11,2,2);R(fio,x,10,2,1)}
    R('#9d6257',14,14,6,1);R('#743e39',13,14,1,1);R('#743e39',20,14,1,1);R('#743e39',14,15,6,1);R('#ffffff',15,15,4,1);R('#c9786d',15,16,4,1);
   }
   if(sono){
    O('#bb2643',7,11,3,10,1);R(ouro,8,14,1,2);
    O(coral,9,16,16,7,1);R(br,11,16,12,1);onda(R,12,19);R(mar,19,21,5,1);R(c,10,17,14,1);return;
   }
   if(zero){
    for(let j=0;j<6;j++)R('#29283e',10-Math.floor(j/2),17+j,14+2*Math.floor(j/2),1);
    R(c,11,17,12,1);R('#55546b',13,19,1,3);R('#55546b',21,19,1,3);
    R(pele,6,17,5,2);R('#41435b',5,12-h,4,6);R('#a8b9d1',5,12-h,4,2);R(INK,6,12-h,1,1);R(pele,4,16-h,4,2);
    R(ouro,6,8-h,1,2);R(ouro,3,10-h,2,1);return;
   }
   R('#009b9e',10,20,14,1);R(br,11,20,12,3);
   for(const x of [12,18]){R('#ea2747',x,20,1,2);R('#ea2747',x+2,20,1,2);R('#ea2747',x+1,21,1,1);R(INK,x+3,22,1,1)}
   R(pele,23,17,2,3);R(pele,21,19,4,1);R(c,23,18,2,1);
   if(rei){
    R(pele,9,17,2,3);R(pele,9,19,4,1);R(c,9,18,2,1);R(br,15,17,4,4);R(reg,16,18,2,2);R(reg,14,20,1,1);R(reg,19,20,1,1);
    R(ouro,14,3,7,1);for(const x of [14,17,20])R(ouro,x,1,1,2);
    R(coral,11,17,3,1);R(coral,20,17,3,1);return;
   }
   R(INK,10,12-h,1,4);R(pele,5,17-h,6,2);R(c,8,17-h,2,2);
   R(br,1,16-h,10,1);R('#fb9e2e',2,15-h,8,1);R('#793329',2,14-h,8,1);R(ouro,6,14-h,2,1);
   R('#78d240',1,13-h,9,1);R('#f89e2c',2,12-h,8,1);R(ouro,3,11-h,6,1);R(br,4,12-h,1,1);
   },
   costas({R,c}){ R(baixo,10,8,14,5);R(baixo,11,13,12,2);R(sombra,12,15,10,2);R(reg,13,17,8,1);
    if(i===1||i===3){R(coral,10,16,14,7);onda(R,14,19);R(c,10,17,14,1);if(i===1) mochila(R);}
    else if(i===2){R('#29283e',10,17,14,5);R(c,10,17,14,1)}
    else {R(c,12,17,10,1);R(br,11,20,12,3);R(coral,13,21,2,1);R(coral,20,21,2,1)}
   }
  }));
}
const WELLITOS = criarWellitos();

const FANTASIAS = [
  { id: 'morcego', nome: 'Morcego', pele: '#ffc58f', roupa: '#838ba7', perna: '#555e80', pe: '#222341',
    tras({ R, k, c, d }) {
      // O forro acompanha o passo. A borda identifica o jogador.
      for (let i = 0; i < 7; i++) {
        const x = 9 - i - (k === 1 && i > 3 ? 1 : 0);
        R('#222341', x, 16 + i, 27 - x, 1);
        R(d, x + 1, 16 + i, 1, 1); R(c, x, 16 + i, 1, 1);
      }
      for (const x of [3, 7, 11, 21, 25]) R('#222341', x, 23, 2, 1);
    },
    frente({ R }) {
      const capuz = '#222341', luz = '#33467d';
      for (const x of [11, 21]) {
        R(capuz, x + 1, 3, 1, 6); R(capuz, x, 6, 3, 5); R(luz, x, 6, 1, 3);
      }
      R(capuz, 10, 10, 14, 7); R(capuz, 11, 9, 12, 1);
      R(luz, 11, 9, 8, 1); R(luz, 10, 10, 2, 4);
      for (const x of [14, 19]) {
        R(INK, x, 11, 3, 1); R('#fffef7', x, 12, 3, 1);
        R('#fffef7', x === 14 ? 15 : 19, 13, 2, 1);
      }
      R('#ffc58f', 13, 14, 10, 2); R('#ffc58f', 14, 16, 8, 1);
      R('#d9885e', 14, 16, 1, 1); R(INK, 17, 15, 3, 1);
    },
    nuca: ['#222341', 9], costas({ R, c, d }) {
      R('#222341', 10, 9, 14, 14); R('#222341', 8, 17, 18, 6);
      R(c, 11, 17, 12, 1);
      for (const x of [12, 16, 20]) { R(d, x, 19, 2, 4); R(c, x, 21, 1, 2); }
      for (const x of [9, 15, 23]) R('#222341', x, 23, 2, 1);
    } },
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
  // ---------- de conquistar ---------- (trava: o que falta fazer. Os números vêm do progresso guardado no celular.)
  { id: 'zeus', nome: 'Zeus', trava: { txt: 'Complete 1 coroa', meta: 1, v: (s) => s.coroas }, pele: PELE[2], roupa: '#f7f4ea', perna: PELE[2], pe: '#d9a441',
    tras({ R, k }) { const y = k === 1 ? -1 : 0; R('#ffd23f', 27, 8 + y, 3, 2); R('#ffd23f', 26, 10 + y, 3, 2); R('#fff3a0', 25, 12 + y, 5, 2); R('#ffd23f', 27, 14 + y, 2, 2); R('#ffd23f', 26, 16 + y, 2, 2); R('#ffd23f', 25, 18 + y, 2, 1); },
    frente({ R, O, c, d, olhos }) {
      for (let i = 0; i < 7; i++) R(i % 3 === 2 ? d : c, 10 + i, 17 + (i * .7 | 0), 3, 1); R('#d9a441', 10, 21, 14, 1);
      R('#f4f4fb', 9, 8, 16, 3); R('#f4f4fb', 9, 10, 3, 7); O('#f4f4fb', 11, 6, 12, 4, 1); R('#d4d8ea', 9, 14, 2, 3);
      olhos(); R('#f4f4fb', 14, 11, 3, 1); R('#f4f4fb', 19, 11, 3, 1);
      R('#f4f4fb', 12, 15, 12, 2); R('#f4f4fb', 13, 17, 10, 2); R('#f4f4fb', 15, 19, 6, 1); R('#d4d8ea', 16, 17, 1, 2); R('#d4d8ea', 19, 17, 1, 2); R('#a8553f', 16, 15, 4, 1);
      R('#ffd23f', 10, 9, 14, 1); for (const x of [11, 14, 18, 21]) R('#ffd23f', x, 8, 1, 1);
    },
    nuca: ['#f4f4fb', 7], costas({ R, c }) { R('#ffd23f', 10, 9, 14, 1); for (let i = 0; i < 7; i++) R(c, 21 - i, 17 + (i * .7 | 0), 3, 1); } },
  { id: 'aranha', nome: 'Aranha da Laje', trava: { txt: 'Vença a Enchente', meta: 1, v: (s) => s.provas.enchente }, pele: '#d8323c', roupa: '#d8323c', perna: '#2b4fa8', pe: '#d8323c',
    frente({ R, O, c }) {
      R('#2b4fa8', 10, 17, 3, 5); R('#2b4fa8', 21, 17, 3, 5); R(c, 16, 18, 3, 2); for (const [x, y] of [[15, 17], [19, 17], [15, 20], [19, 20]]) R(c, x, y, 1, 1);
      O('#d8323c', 10, 8, 14, 9, 3); for (let y = 9; y < 17; y += 3) R('#8f1b2c', 11, y, 12, 1); R('#8f1b2c', 17, 8, 1, 9); R('#8f1b2c', 13, 9, 1, 7); R('#8f1b2c', 22, 10, 1, 6);
      for (const x of [13, 19]) { R(INK, x - 1, 10, 5, 5); R('#ffffff', x, 11, 3, 3); } R(INK, 13, 11, 1, 1); R(INK, 21, 11, 1, 1);
    },
    nuca: ['#d8323c', 8], costas({ R, c }) { for (let y = 9; y < 17; y += 3) R('#8f1b2c', 11, y, 12, 1); R('#8f1b2c', 16, 8, 1, 9); R('#2b4fa8', 10, 17, 3, 5); R('#2b4fa8', 21, 17, 3, 5); R(c, 15, 18, 4, 3); } },
  { id: 'lataria', nome: 'Lataria', trava: { txt: 'Vença o Pisão 2.0', meta: 1, v: (s) => s.provas.jato }, pele: '#c22f35', roupa: '#c22f35', perna: '#e6ad35', pe: '#c22f35',
    frente({ R, O, c }) {
      R('#8f1b2c', 10, 21, 14, 1); R('#e6ad35', 10, 17, 2, 3); R('#e6ad35', 22, 17, 2, 3); R('#ffffff', 16, 18, 3, 3); R(c, 16, 18, 3, 1); R(c, 16, 20, 3, 1); R(c, 15, 19, 1, 1); R(c, 19, 19, 1, 1);
      O('#c22f35', 9, 7, 16, 10, 3); R('#e8686a', 12, 8, 5, 1); O('#f2c14a', 12, 10, 12, 7, 1); R('#c98716', 13, 16, 10, 1); R('#c22f35', 17, 9, 2, 2);
      for (const x of [14, 19]) { R(INK, x - 1, 12, 4, 2); R('#c9fbff', x, 12, 2, 1); } R('#8a5a16', 16, 15, 4, 1);
    },
    nuca: ['#c22f35', 7], costas({ R, c }) { R('#8f1b2c', 12, 10, 10, 1); R('#8f1b2c', 16, 11, 2, 5); R('#e6ad35', 10, 17, 2, 3); R('#e6ad35', 22, 17, 2, 3); R(c, 13, 18, 2, 3); R(c, 19, 18, 2, 3); } },
  { id: 'curinga', nome: 'Curinga', trava: { txt: 'Acabe com 25 adversários', meta: 25, v: (s) => s.abates }, pele: '#f4f1ea', roupa: '#6b3a9c', perna: '#4a2670', pe: '#2c1a3e',
    frente({ R, O, c, d }) {
      R('#4a2670', 10, 17, 2, 5); R('#4a2670', 22, 17, 2, 5); R('#58b84a', 15, 17, 5, 3); R(c, 14, 17, 3, 2); R(c, 18, 17, 3, 2); R(d, 17, 17, 1, 2);
      O('#4fae3f', 9, 5, 16, 6, 2); R('#4fae3f', 9, 9, 2, 5); R('#4fae3f', 23, 9, 2, 3); R('#7fd86a', 13, 6, 5, 1); for (const x of [10, 14, 19, 23]) R('#4fae3f', x, 4, 2, 2);
      for (const x of OLHOS) { R('#3a2a58', x - 2, 11, 4, 4); R('#ffffff', x - 1, 12, 2, 2); R(INK, x, 12, 1, 2); }
      R('#d8323c', 13, 14, 1, 2); R('#d8323c', 22, 14, 1, 2); R('#d8323c', 14, 15, 8, 2); R('#ffffff', 15, 15, 6, 1);
    },
    nuca: ['#4fae3f', 7], costas({ R, c }) { R('#4fae3f', 11, 16, 12, 2); R('#4a2670', 16, 18, 2, 4); R(c, 13, 20, 8, 1); } },
  { id: 'pombo', nome: 'Pombo', trava: { txt: 'Vença o Voo de Pombo', meta: 1, v: (s) => s.provas.pombo }, pele: '#8f9bb8', roupa: '#aab6cf', perna: '#f08a4b', pe: '#f08a4b',
    tras({ R, k }) { const y = k === 1 ? -1 : 0; R('#6d7896', 5, 18 + y, 6, 3); R('#565f7a', 3, 20 + y, 5, 2); },
    frente({ R, O, c, olhos }) {
      R('#6d7896', 10, 18, 5, 3); R('#565f7a', 10, 20, 4, 1); R('#5fae8f', 10, 15, 14, 1); R('#9a6bc8', 10, 16, 14, 1); R(c, 10, 17, 14, 1); R(c, 20, 18, 2, 3);
      O('#8f9bb8', 10, 7, 14, 8, 3); R('#b4bed4', 13, 8, 4, 1); olhos(); R('#ff9838', 14, 11, 3, 1); R('#ff9838', 19, 11, 3, 1);
      R('#ffc65c', 22, 13, 5, 2); R('#f08a4b', 22, 15, 3, 1); R('#ffffff', 21, 12, 2, 1);
    },
    nuca: ['#8f9bb8', 7], costas({ R, c }) { R('#5fae8f', 10, 15, 14, 1); R(c, 10, 17, 14, 1); R('#6d7896', 10, 18, 5, 4); R('#6d7896', 19, 18, 5, 4); R('#565f7a', 15, 20, 4, 4); } },
  { id: 'neve', nome: 'Boneco de Neve', trava: { txt: 'Vença o Piso de Isopor', meta: 1, v: (s) => s.provas.piso }, pele: '#f6fbff', roupa: '#f6fbff', perna: '#dbe8f4', pe: '#b4c8dd',
    frente({ R, O, c, d }) {
      O('#f6fbff', 9, 9, 16, 8, 2); R('#dbe8f4', 9, 14, 2, 2); R(INK, 17, 20, 1, 1); R(c, 9, 16, 16, 2); R(d, 9, 18, 16, 1); R(c, 12, 18, 3, 3); R(d, 12, 21, 3, 1);
      for (const x of OLHOS) R(INK, x - 1, 11, 2, 2); R('#ff9838', 17, 13, 5, 1); R('#e0701c', 17, 14, 3, 1); for (const [x, y] of [[14, 14], [15, 15], [20, 15], [21, 14]]) R(INK, x, y, 1, 1);
      R('#2c2a44', 8, 8, 18, 2); R('#2c2a44', 11, 2, 12, 6); R(c, 11, 6, 12, 2); R('#4a4870', 13, 3, 2, 3);
    },
    nuca: ['#f6fbff', 10], costas({ R, c }) { R(c, 9, 16, 16, 2); R('#2c2a44', 8, 8, 18, 2); } },
  { id: 'cofrinho', nome: 'Cofrinho', trava: { txt: 'Vença a Caça ao Troco', meta: 1, v: (s) => s.provas.moedas }, pele: '#ff9ab8', roupa: '#ff9ab8', perna: '#e8708f', pe: '#a8445f',
    tras({ R }) { R('#e8708f', 7, 17, 3, 1); R('#e8708f', 6, 18, 1, 2); R('#e8708f', 7, 20, 2, 1); },
    frente({ R, O, c, olhos }) {
      O('#ff9ab8', 9, 8, 16, 14, 3); R('#ffc4d6', 12, 9, 4, 1); for (const x of [10, 20]) { R('#e8708f', x, 5, 4, 4); R('#ff9ab8', x + 1, 6, 2, 3); }
      olhos(); O('#e8708f', 15, 15, 7, 4, 1); R('#8f3350', 17, 16, 1, 2); R('#8f3350', 19, 16, 1, 2); R(c, 10, 20, 14, 1);
      R('#a8445f', 15, 7, 5, 1); R('#ffd23f', 16, 3, 3, 4); R('#fff3a0', 16, 3, 1, 3);
    },
    nuca: ['#ff9ab8', 8], costas({ R, c }) { R('#ff9ab8', 9, 10, 16, 11); R(c, 10, 20, 14, 1); R('#e8708f', 16, 15, 3, 3); R('#ff9ab8', 17, 16, 1, 1); R('#ffd23f', 16, 3, 3, 4); } },
  { id: 'farao', nome: 'Faraó', trava: { txt: 'Vença a Coroa na Base', meta: 1, v: (s) => s.provas.base || s.provas.segura }, pele: PELE[1], roupa: '#f7f1e6', perna: PELE[1], pe: '#ffd23f',
    frente({ R, O, c, olhos }) {
      O('#ffd23f', 8, 7, 18, 6, 2); R('#ffd23f', 8, 11, 4, 9); R('#ffd23f', 23, 11, 3, 9);
      for (let y = 8; y < 20; y += 2) { R('#2b4fa8', 8, y, y < 11 ? 0 : 4, 1); if (y > 10) R('#2b4fa8', 23, y, 3, 1); } for (const x of [11, 14, 19, 22]) R('#2b4fa8', x, 7, 1, 3);
      R(c, 12, 17, 11, 2); R('#ffd23f', 12, 19, 11, 1); R('#ffd23f', 16, 20, 3, 2);
      olhos(); for (const x of OLHOS) { R(INK, x - 2, 11, 5, 1); R(INK, x + 1, 14, 2, 1); } R('#58d05a', 16, 5, 2, 4); R('#d8323c', 17, 5, 1, 1); R(INK, 17, 16, 2, 4); R('#ffd23f', 17, 17, 2, 1);
    },
    nuca: ['#ffd23f', 7], costas({ R, c }) { R('#ffd23f', 9, 9, 16, 9); for (let y = 9; y < 18; y += 2) R('#2b4fa8', 9, y, 16, 1); R('#ffd23f', 15, 18, 4, 3); R(c, 10, 20, 5, 1); R(c, 19, 20, 5, 1); } },
  { id: 'choque', nome: 'Zé Choque', trava: { txt: 'Vença o Varal Elétrico', meta: 1, v: (s) => s.provas.varal }, pele: '#6b5a66', roupa: 'c', perna: '#3b4a78', pe: '#2c2a44',
    frente({ R, c, d }) {
      R(d, 10, 21, 14, 1); R('#ffffff', 16, 18, 3, 1); R('#ffffff', 15, 19, 2, 1); R('#ffffff', 17, 20, 2, 1);
      for (const [x, h] of [[9, 4], [12, 6], [15, 7], [18, 7], [21, 6], [24, 4]]) { R('#2c2238', x, 10 - h, 2, h); R('#6ff0ff', x, 10 - h, 1, 1); } R('#2c2238', 10, 8, 14, 3);
      for (const x of OLHOS) { R('#ffffff', x - 2, 11, 4, 4); R(INK, x, 12, 1, 1); } R('#ffffff', 15, 16, 6, 1); R(INK, 17, 16, 1, 1); R(INK, 19, 16, 1, 1);
      R('#6ff0ff', 7, 12, 1, 2); R('#6ff0ff', 6, 14, 1, 2); R('#6ff0ff', 26, 13, 1, 2); R('#6ff0ff', 27, 11, 1, 2);
    },
    nuca: ['#2c2238', 8], costas({ R, d }) { R(d, 10, 21, 14, 1); R('#6ff0ff', 7, 12, 1, 2); R('#6ff0ff', 26, 13, 1, 2); } },
  { id: 'foguinho', nome: 'Foguinho', trava: { txt: 'Vença o Rojão Aceso', meta: 1, v: (s) => s.provas.rojao }, pele: '#ffb02e', roupa: '#3a2748', perna: '#2c1a3e', pe: '#ff5a2e',
    frente({ R, O, c, k }) {
      R(c, 10, 19, 14, 2); R('#ffb02e', 16, 17, 3, 1);
      const m = k === 1 ? 1 : 0; for (const [x, h] of [[9, 3], [12, 6 + m], [15, 5 - m], [18, 8 - m], [21, 5 + m]]) { R('#ff5a2e', x, 10 - h, 3, h); R('#ffb02e', x + 1, 12 - h, 1, h); }
      O('#ff5a2e', 8, 8, 18, 9, 3); O('#ffb02e', 10, 9, 14, 8, 2); O('#ffe27a', 12, 11, 12, 6, 2);
      for (const x of OLHOS) R(INK, x - 1, 12, 2, 3); R('#b52b1a', 16, 16, 4, 1);
    },
    nuca: ['#ff5a2e', 8], costas({ R, c }) { R('#ffb02e', 12, 11, 10, 6); R('#ffe27a', 14, 14, 6, 3); R(c, 10, 19, 14, 2); } },
  { id: 'tita', nome: 'Titã Roxo', trava: { txt: 'Complete 5 coroas', meta: 5, v: (s) => s.coroas }, pele: '#a377cf', roupa: '#2f3f78', perna: '#2f3f78', pe: '#d9a441',
    frente({ R, O, c, olhos }) {
      R('#e6ad35', 10, 17, 4, 2); R('#e6ad35', 20, 17, 4, 2); R('#e6ad35', 10, 21, 14, 1); R(c, 15, 18, 5, 2);
      olhos(); O('#e6ad35', 9, 6, 16, 5, 2); R('#e6ad35', 9, 10, 3, 6); R('#e6ad35', 23, 10, 2, 5); R('#fbe08a', 12, 7, 5, 1); R('#2f3f78', 17, 6, 2, 5); R('#7d52a8', 14, 11, 3, 1); R('#7d52a8', 19, 11, 3, 1);
      R('#6c4296', 15, 15, 6, 1); for (const x of [14, 16, 18, 20]) R('#7d52a8', x, 16, 1, 1);
      O('#e6ad35', 24, 16, 6, 6, 1); R('#c98716', 24, 20, 6, 1); [['#d8323c', 25], ['#4fe3dc', 27], ['#58d05a', 29]].forEach(([q, x]) => R(q, x - (x === 29 ? 1 : 0), 17, 1, 1)); R('#ff86c3', 26, 18, 1, 1); R(c, 27, 19, 2, 1);
    },
    nuca: ['#e6ad35', 7], costas({ R, c }) { R('#2f3f78', 16, 7, 2, 9); R('#a377cf', 11, 15, 12, 2); R('#e6ad35', 10, 17, 4, 2); R('#e6ad35', 20, 17, 4, 2); R(c, 14, 19, 6, 2); } },
  { id: 'dourado', nome: 'Rei Dourado', trava: { txt: 'Vença 16 provas diferentes', meta: 16, v: (s) => Object.values(s.provas).filter((n) => n > 0).length }, pele: '#ffcf4a', roupa: '#f2b22e', perna: '#c98716', pe: '#fff3a0',
    tras({ R, c, d, k }) { for (let i = 0; i < 9; i++) R(i % 4 === 3 ? d : c, 7 - (i >> 2) - (k ? 1 : 0), 16 + i - (k === 1 ? 1 : 0), 19, 1); },
    frente({ R, O, c, d }) {
      R('#ffffff', 10, 17, 14, 2); for (const x of [11, 14, 17, 20, 23]) R(INK, x, 18, 1, 1); R('#fff3a0', 10, 21, 14, 1); R(c, 16, 19, 3, 2);
      R('#fff3a0', 12, 10, 3, 1); for (const x of OLHOS) { R('#ffffff', x - 1, 12, 2, 3); R('#8a4a0e', x, 13, 1, 2); } R('#8a4a0e', 15, 16, 5, 1);
      R('#ffe27a', 9, 7, 16, 3); R('#c97716', 9, 9, 16, 1); for (const [x, y] of [[9, 4], [13, 4], [16, 2], [20, 4], [23, 4]]) { R('#ffe27a', x, y, 2, 9 - y); R('#fffbe0', x, y, 2, 1); } R(c, 16, 7, 2, 2); R('#4fe3dc', 12, 7, 1, 1); R('#4fe3dc', 21, 7, 1, 1);
    },
    nuca: ['#ffcf4a', 10], costas({ R, c, d }) { R('#ffffff', 10, 16, 14, 2); R(c, 9, 18, 16, 6); for (const x of [12, 16, 21]) R(d, x, 18, 1, 6); } },
  { id: 'sapo', nome: 'Sapo', trava: { txt: 'Vença a Travessia', meta: 1, v: (s) => s.provas.travessia }, pele: '#5cc04a', roupa: '#5cc04a', perna: '#4aa53c', pe: '#ff9838',
    frente({ R, O, c, d }) {
      O('#5cc04a', 9, 8, 16, 9, 2); for (const x of [10, 19]) { O('#5cc04a', x - 1, 4, 7, 7, 2); O('#ffffff', x, 5, 5, 5, 1); R(INK, x + 2, 6, 2, 3); }
      R('#8fe070', 12, 11, 4, 1); R('#2f7f3a', 12, 13, 12, 1); R('#2f7f3a', 11, 12, 1, 1); R('#ff86a8', 11, 14, 2, 1); R('#ff86a8', 22, 14, 2, 1);
      R('#e4f5b0', 13, 17, 9, 5); R(c, 10, 16, 14, 2); R(d, 13, 18, 3, 3);
    },
    nuca: ['#5cc04a', 8], costas({ R, O, c }) { for (const x of [10, 19]) O('#5cc04a', x - 1, 4, 7, 6, 2); for (const [x, y] of [[12, 11], [19, 10], [16, 14]]) R('#3f9a38', x, y, 3, 2); R(c, 10, 16, 14, 2); } },
  { id: 'pedreiro', nome: 'Pedreiro', trava: { txt: 'Vença o Trator na Laje', meta: 1, v: (s) => s.provas.trator }, pele: PELE[0], roupa: 'c', perna: '#3b62a8', pe: '#5b371f',
    frente({ R, O, olhos }) {
      R('#ff9838', 10, 17, 4, 5); R('#ff9838', 20, 17, 4, 5); R('#e8f58a', 10, 19, 4, 1); R('#e8f58a', 20, 19, 4, 1);
      olhos(); O('#ffd23f', 10, 5, 14, 5, 2); R('#ffd23f', 8, 9, 18, 2); R('#fff3a0', 13, 6, 4, 1); R('#c98716', 8, 10, 18, 1); R('#2a1a16', 14, 15, 7, 1); R('#ffffff', 16, 16, 3, 1);
      R('#8a5a30', 25, 13, 2, 9); R('#aab2c5', 23, 11, 6, 3);
    },
    nuca: ['#ffd23f', 6], costas({ R }) { R(PELE[0], 10, 11, 14, 6); R('#c98716', 8, 10, 18, 1); R('#ff9838', 10, 17, 14, 5); R('#e8f58a', 10, 19, 14, 1); } },
  // Brutamontes feito de resto de obra: cabeça de tijolo furado, corpo de cimento.
  { id: 'entulhao', nome: 'Entulhão', trava: { txt: 'Vença a Treta na Laje', meta: 1, v: (s) => s.provas.treta }, pele: '#d9703f', roupa: '#a7a3ad', perna: '#8b8792', pe: '#6a6673',
    frente({ R, O, c, d }) {
      O('#a7a3ad', 8, 16, 18, 6, 1); R('#8b8792', 8, 20, 18, 1); R('#c9c5cf', 9, 17, 5, 1); R(c, 12, 18, 10, 2); R(d, 12, 19, 10, 1);
      R('#d9703f', 9, 6, 16, 11); R('#f0935c', 9, 6, 16, 1); R('#a94c28', 9, 16, 16, 1); for (const x of [11, 15, 19]) R('#7d3219', x, 7, 3, 2);
      R('#4f9a3a', 22, 4, 1, 3); R('#7ccf52', 20, 4, 2, 1); R('#7ccf52', 23, 3, 2, 1);
      R('#7d3219', 12, 10, 11, 1); for (const x of OLHOS) { R('#ffe27a', x - 1, 11, 3, 2); R(INK, x, 11, 1, 2); } R('#7d3219', 14, 14, 8, 2); for (const x of [15, 18, 20]) R('#e8e4ec', x, 14, 1, 1);
    },
    nuca: ['#d9703f', 6], costas({ R, c }) { R('#a94c28', 9, 11, 16, 1); for (const x of [13, 19]) R('#a94c28', x, 7, 1, 4); R('#a94c28', 16, 12, 1, 5); R('#8b8792', 10, 20, 14, 1); R(c, 12, 18, 10, 2); } },
  // A fita identifica o jogador nos dois lados do chapéu.
  { id: 'chiclete', nome: 'Capitão Chiclete', trava: { txt: 'Vença a Guerra de Pisão', meta: 1, v: (s) => s.provas.pisao }, pele: '#ffb977', roupa: '#e71742', perna: '#ffb977', pe: '#bd7741',
    frente({ R, O, c, d, k }) {
      const palha = '#ffca22', pele = '#ffb977', faixa = '#ffda22';
      O(palha, 10, 2, 14, 8, 3); R(c, 10, 6, 14, 1); R(d, 10, 7, 14, 1);
      O(palha, 5, 8, 24, 5, 2);
      O(INK, 8, 9, 18, 6, 2); R(INK, 7, 11, 20, 1);
      R(pele, 11, 11, 12, 5); R(pele, 10, 13, 14, 2);
      R(pele, 14, 10, 2, 1); R(pele, 19, 10, 1, 1);
      R(INK, 17, 11, 2, 1); R(INK, 11, 11, 1, 3); R(INK, 22, 11, 1, 3);
      for (const x of [14, 19]) R(INK, x, 12, 1, 2);
      R(INK, 20, 14, 2, 1); R('#ffffff', 14, 15, 6, 1); R('#ffffff', 15, 16, 4, 1);
      R(pele, 16, 17, 2, 3);
      for (const x of [9, 23]) R(pele, x, 18 - (k === (x === 9 ? 1 : 2) ? 1 : 0), 2, 3);
      R(faixa, 13, 20, 8, 1); R('#3469cb', 11, 21, 12, 1);
      R(faixa, 21, 21, 2, 1); R(faixa, 22 + (k === 1 ? 1 : 0), 22, 2, 1);
      for (const x of [12, 19]) R('#ffffff', x, 22, 3, 1);
    },
    nuca: [INK, 9], costas({ R }) {
      R('#ffda22', 13, 20, 8, 1); R('#3469cb', 11, 21, 10, 1); R('#ffda22', 21, 21, 2, 1);
    } },
  // Espadachim de churrasco: dois espetos nas costas.
  { id: 'espeto', nome: 'Mestre do Espeto', trava: { txt: 'Vença a Chuva de Botijão', meta: 1, v: (s) => s.provas.chuva }, pele: PELE[1], roupa: '#2f3352', perna: '#20233c', pe: '#d9b98a',
    tras({ R, k }) {
      const y = k === 1 ? 1 : 0;
      for (const [x, s] of [[4, 1], [28, -1]]) for (let i = 0; i < 14; i++) { const q = i < 1 ? '#e8ecf5' : i < 3 ? '#8a3b22' : i < 5 ? '#58b04a' : i < 8 ? '#a94c28' : i < 10 ? '#ffd23f' : '#c9ccd8'; R(q, x + s * (i >> 1) - (i > 0 && i < 10 ? 1 : 0), 4 + i - y, i > 0 && i < 10 ? 4 : 2, 1); }
    },
    frente({ R, O, c, d, olhos }) {
      R('#f7f1e6', 15, 17, 4, 2); R('#f7f1e6', 16, 19, 2, 1); R(c, 10, 20, 14, 2); R(d, 10, 21, 14, 1); R('#f7f1e6', 20, 20, 2, 2);
      olhos(); O('#1f1a26', 10, 7, 14, 4, 2); O('#1f1a26', 14, 3, 6, 4, 1); R(c, 15, 6, 4, 1); R('#1f1a26', 10, 10, 2, 5); R('#1f1a26', 14, 11, 3, 1); R('#1f1a26', 19, 11, 3, 1); R('#1f1a26', 16, 16, 3, 1);
    },
    nuca: ['#1f1a26', 7], costas({ R, O, c }) { O('#1f1a26', 14, 3, 6, 4, 1); R(c, 15, 6, 4, 1); R(PELE[1], 12, 15, 10, 2); R(c, 10, 20, 14, 2); R('#a94c28', 12, 17, 2, 3); R('#a94c28', 20, 17, 2, 3); } },
  // Gosma que saiu do ralo da laje: três olhos desencontrados, ralo na cabeça e bolhas.
  { id: 'gosma', nome: 'Gosma do Ralo', trava: { txt: 'Vença 10 rodadas', meta: 10, v: (s) => s.vitorias }, pele: '#35c9a5', roupa: '#35c9a5', perna: '#1f9c86', pe: '#157a70',
    tras({ R, O, k }) { const y = k === 1 ? 1 : 0; O('#1f9c86', 5, 15 + y, 7, 7, 2); O('#1f9c86', 23, 17 - y, 6, 5, 2); R('#1f9c86', 6, 21 + y, 2, 3); R('#1f9c86', 26, 21 - y, 2, 3); O('#a9f5dc', 5, 8 - y, 3, 3, 1); R('#a9f5dc', 27, 11 + y, 2, 2); },
    frente({ R, O, c, d, k }) {
      O('#35c9a5', 8, 7, 18, 14, 4); O('#35c9a5', 7, 15, 20, 7, 2); R('#8df0d0', 11, 9, 1, 4); R('#8df0d0', 12, 8, 3, 1);
      for (const [x, h] of [[8, 2], [12, 1], [17, 2], [22, 1], [25, 2]]) R('#35c9a5', x, 22, 2, h + (k ? 1 : 0));
      O('#ffe27a', 11, 10, 5, 5, 1); R(INK, 14, 12, 1, 2); O('#ffe27a', 18, 11, 4, 4, 1); R(INK, 20, 12, 1, 2); O('#ffe27a', 21, 7, 4, 3, 1); R(INK, 23, 8, 1, 1);
      R('#0f5f5a', 14, 16, 8, 2); R('#ffffff', 19, 16, 2, 1);
      R(c, 9, 19, 16, 2); R(d, 9, 20, 16, 1); O(c, 21, 18, 4, 4, 1);
      O('#aab2c5', 10, 4, 10, 4, 1); for (const x of [12, 14, 16, 18]) R('#4b5270', x, 5, 1, 2);
    },
    nuca: ['#35c9a5', 7], costas({ R, O, c, d }) { O('#35c9a5', 7, 14, 20, 8, 2); O('#aab2c5', 10, 4, 10, 4, 1); for (const x of [12, 14, 16, 18]) R('#4b5270', x, 5, 1, 2); for (const [x, y] of [[12, 11], [20, 13], [15, 15]]) R('#8df0d0', x, y, 2, 2); R(c, 9, 19, 16, 2); R(d, 9, 20, 16, 1); } },
  // Fortão que voa: queixo enorme, topete e toalha de mesa no lugar da capa.
  { id: 'marmita', nome: 'Super Marmita', trava: { txt: 'Vença a Guerra de Chinelo', meta: 1, v: (s) => s.provas.chinelo }, pele: PELE[1], roupa: '#ff9838', perna: '#ff9838', pe: '#f7f1e6',
    tras({ R, c, k }) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R((i + j) % 2 ? '#ffffff' : c, 1 + i * 3 + (j < 1 ? 2 : 0), 14 + j * 2 - (k === 1 ? 1 : 0) - (k && i < 2 ? 1 : 0), 3, 2); },
    frente({ R, O, olhos }) {
      O('#ff9838', 8, 16, 18, 6, 1); O('#dfe4ee', 14, 18, 7, 4, 1); R('#8a91a8', 14, 19, 7, 1); R('#8a91a8', 17, 18, 1, 1);
      olhos(); R('#3a2418', 13, 10, 4, 1); R('#3a2418', 19, 10, 4, 1);
      O(PELE[1], 11, 14, 14, 5, 1); R('#a86d42', 12, 18, 12, 1); R('#a86d42', 18, 17, 1, 1); R('#ffffff', 15, 15, 7, 1);
      O('#3a2418', 9, 6, 15, 4, 1); O('#3a2418', 17, 2, 9, 5, 2); R('#6b4630', 19, 3, 4, 1);
    },
    nuca: ['#3a2418', 6], costas({ R, c }) { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R((i + j) % 2 ? '#ffffff' : c, 9 + i * 4, 15 + j * 2, 4, 2); } },
  // Velocista: cabelo todo para trás, óculos de vento e tênis gigante.
  { id: 'vento', nome: 'Pé de Vento', trava: { txt: 'Vença a Corrida na Laje', meta: 1, v: (s) => s.provas.corrida }, pele: PELE[0], roupa: '#f7f4ff', perna: PELE[0], pe: '#8a5cff',
    tras({ R, k }) { const p = k ? 2 : 0; for (const [x, y, w] of [[3, 17, 6], [1, 20, 8], [4, 23, 5]]) R('#cfe9ff', x - (x > 1 ? p : 0), y, w, 1); },
    frente({ R, O, c, d, k }) {
      R(c, 10, 18, 14, 2); R('#8a5cff', 16, 17, 3, 4);
      for (const [x, y, w] of [[8, 5, 14], [4, 6, 19], [1, 7, 23], [5, 8, 19], [2, 9, 21], [6, 10, 8]]) R('#8a5cff', x, y, w, 1); R('#b79aff', 9, 6, 10, 1); R('#b79aff', 5, 7, 5, 1);
      R(d, 9, 13, 4, 1); O(c, 12, 11, 13, 5, 1); O('#ffffff', 13, 12, 5, 3, 1); O('#ffffff', 19, 12, 5, 3, 1); R(INK, 16, 12, 1, 3); R(INK, 22, 12, 1, 3); R('#ffffff', 16, 16, 5, 1);
      for (const [x, h] of [[10, k === 1 ? 1 : 0], [18, k === 2 ? 1 : 0]]) { O('#8a5cff', x, 22 - h, 8, 3, 1); R('#ffffff', x, 24 - h, 8, 1); }
    },
    nuca: ['#8a5cff', 5], costas({ R, c }) { R(PELE[0], 12, 15, 10, 2); R(c, 10, 18, 14, 2); for (const x of [10, 18]) { R('#8a5cff', x, 22, 7, 2); R('#ffffff', x, 24, 7, 1); } } },
  // Herói da luz: a cabeça é uma lâmpada acesa, com a rosca servindo de gola.
  { id: 'lampada', nome: 'Capitão Lâmpada', trava: { txt: 'Vença a Fuga na Viela', meta: 1, v: (s) => s.provas.fuga }, pele: '#ffe27a', roupa: '#3a4a7a', perna: '#2a3560', pe: '#aab2c5',
    tras({ R, k }) { const q = k ? '#ffd23f' : '#fff3a0'; for (const [x, y, w, h] of [[4, 8, 3, 1], [27, 8, 3, 1], [6, 3, 2, 1], [26, 3, 2, 1], [5, 13, 2, 1], [27, 13, 2, 1]]) R(q, x, y, w, h); },
    frente({ R, O, c, d }) {
      O('#ffe27a', 9, 1, 16, 14, 4); O('#fff8cf', 11, 3, 9, 9, 3); R('#ffffff', 12, 4, 2, 3); R('#ffd23f', 22, 5, 2, 6);
      R('#f08a2e', 15, 4, 1, 4); R('#f08a2e', 19, 4, 1, 4); R('#f08a2e', 16, 3, 1, 1); R('#f08a2e', 18, 3, 1, 1); R('#f08a2e', 17, 4, 1, 1);
      for (const x of [14, 19]) { R(INK, x, 9, 2, 3); R('#ffffff', x, 9, 1, 1); } R('#b8541c', 15, 13, 5, 1);
      R('#aab2c5', 11, 15, 12, 3); R('#6d7391', 11, 16, 12, 1); R(c, 10, 18, 14, 2); R(d, 10, 20, 14, 1); O('#fff3a0', 15, 18, 4, 3, 1);
    },
    nuca: ['#ffe27a', 9], costas({ R, O, c }) { O('#ffe27a', 9, 1, 16, 14, 4); O('#fff8cf', 11, 3, 12, 9, 3); R('#aab2c5', 11, 15, 12, 3); R('#6d7391', 11, 16, 12, 1); R(c, 10, 18, 14, 3); } },
  // Papai Noel: gorro caído, barbona e saco de presente na cor do jogador.
  { id: 'noel', nome: 'Papai Noel', trava: { txt: 'Termine 5 partidas', meta: 5, v: (s) => s.partidas }, pele: PELE[2], roupa: '#d8323c', perna: '#d8323c', pe: '#1d1430',
    tras({ R, O, c, d, k }) { const y = k === 1 ? 1 : 0; O(c, 2, 11 - y, 10, 11, 3); R(d, 3, 19 - y, 8, 2); R('#ffd23f', 6, 11 - y, 2, 10); R('#ffd23f', 5, 9 - y, 4, 2); },
    frente({ R, O, olhos }) {
      O('#d8323c', 9, 16, 16, 6, 1); R('#1d1430', 9, 19, 16, 2); R('#ffd23f', 15, 19, 4, 2);
      olhos(); O('#ffffff', 10, 14, 15, 6, 2); R('#ffffff', 10, 12, 2, 3); R('#ff9a8a', 17, 14, 3, 1); R('#c22436', 16, 16, 4, 1); R('#dfe6f2', 12, 18, 10, 1);
      O('#d8323c', 10, 4, 14, 6, 2); R('#d8323c', 20, 4, 6, 3); R('#a8242e', 11, 8, 12, 1); O('#ffffff', 9, 8, 16, 3, 1); O('#ffffff', 24, 5, 4, 4, 1);
    },
    nuca: ['#d8323c', 5], costas({ R, O, c, d }) { O('#ffffff', 9, 8, 16, 3, 1); R('#d8323c', 10, 11, 14, 6); O(c, 11, 12, 12, 10, 3); R(d, 12, 20, 10, 1); R('#ffd23f', 16, 12, 2, 9); } },
  // Duende: gorro em pé com guizo, orelhas compridas e roupa listrada.
  { id: 'duende', nome: 'Duende', trava: { txt: 'Termine 2 partidas', meta: 2, v: (s) => s.partidas }, pele: PELE[2], roupa: '#2f9a4a', perna: '#f7f1e6', pe: '#d8323c',
    frente({ R, O, c, d, olhos }) {
      R('#1f7436', 10, 20, 14, 1); for (let x = 10; x < 24; x += 4) R('#d8323c', x, 17, 2, 2); R('#ffd23f', 16, 18, 2, 2); R('#d8323c', 12, 22, 3, 1); R('#d8323c', 19, 22, 3, 1);
      for (const [x, s] of [[9, -1], [24, 1]]) { R(PELE[2], x, 12, 2, 3); R(PELE[2], x + s * 2, 11, 2, 3); R(PELE[2], x + s * 4, 10, 2, 2); R('#d98a72', x + s, 12, 2, 1); }
      olhos(); R('#ff9a8a', 12, 15, 2, 1); R('#ff9a8a', 21, 15, 2, 1); R('#a8442a', 15, 16, 5, 1); R('#ffffff', 16, 16, 2, 1);
      for (const [x, y, w] of [[10, 8, 14], [11, 6, 12], [13, 4, 9], [15, 2, 6], [17, 1, 4]]) R('#2f9a4a', x, y, w, 2); R('#1f7436', 12, 7, 2, 2); R(c, 9, 9, 16, 2); R(d, 9, 10, 16, 1); O('#ffd23f', 20, 0, 3, 3, 1);
    },
    nuca: ['#2f9a4a', 8], costas({ R, O, c }) { for (const [x, y, w] of [[11, 6, 12], [13, 4, 9], [15, 2, 6], [17, 1, 4]]) R('#2f9a4a', x, y, w, 2); R(c, 9, 9, 16, 2); O('#ffd23f', 20, 0, 3, 3, 1); R('#a8703a', 12, 11, 10, 5); R('#d8323c', 10, 19, 14, 2); } },
  // Cria da laje: chapéu de pescador, camisa de time inventado e pipa nas costas.
  { id: 'cria', nome: 'Cria da Laje', pele: PELE[0], roupa: '#4fe3dc', perna: '#ff9838', pe: '#f7f1e6',
    tras({ R, c, d, k }) { const y = k === 1 ? 1 : 0; for (let i = 0; i < 11; i++) { const w = i < 6 ? i * 2 + 1 : (10 - i) * 2 + 1; R(i < 6 ? c : d, 6 - (w >> 1), 3 + i - y, w, 1); } R('#f7f1e6', 6, 3 - y, 1, 11); for (const [a, b] of [[5, 15], [7, 17], [5, 19]]) R(b === 17 ? c : '#ffd23f', a, b - y, 3, 1); },
    frente({ R, O, c, olhos }) {
      R('#1f8d95', 10, 17, 2, 5); R('#1f8d95', 22, 17, 2, 5); R('#ffffff', 15, 18, 1, 3); R('#ffffff', 17, 18, 3, 1); R('#ffffff', 19, 19, 1, 2); R(PELE[0], 15, 17, 4, 1);
      olhos(); O('#f7f1e6', 11, 5, 12, 5, 1); O('#f7f1e6', 7, 9, 20, 2, 1); R('#cfc4b4', 8, 10, 18, 1); R(c, 11, 8, 12, 1); R('#ffffff', 15, 15, 6, 1); R(INK, 15, 16, 5, 1);
    },
    nuca: ['#f7f1e6', 5], costas({ R, O, c, d }) { O('#f7f1e6', 7, 9, 20, 2, 1); R(PELE[0], 11, 11, 12, 5); for (let i = 0; i < 9; i++) { const w = i < 5 ? i * 2 + 1 : (8 - i) * 2 + 1; R(i < 5 ? c : d, 17 - (w >> 1), 13 + i, w, 1); } } },
  // As braçadeiras identificam o jogador sem trocar a paleta dos uniformes.
  { id: 'claudiovento', nome: 'Cláudio Vento', pele: '#ffc284', roupa: '#2047a7', perna: '#2047a7', pe: '#e42935',
    tras({ R, k }) {
      for (let i = 0; i < 9; i++) {
        const x = 9 - Math.floor(i * 0.8) - (k === 1 ? 1 : 0);
        R('#e42935', x, 14 + i - (k === 2 ? 1 : 0), 12 - x, 1);
      }
    },
    frente({ R, O, c, k }) {
      const azul = '#2047a7', vermelho = '#e42935', ouro = '#ffd21a';
      O(INK, 10, 4, 14, 8, 1); R('#ffc284', 11, 7, 12, 6);
      R(INK, 17, 7, 2, 1); R(INK, 16, 8, 2, 1);
      for (const x of [13, 19]) R(INK, x, 10, 2, 2);
      R(azul, 10, 14, 14, 6);
      for (const x of [9, 22]) {
        const y = 18 - (k === (x === 9 ? 1 : 2) ? 1 : 0);
        R(azul, x, 15, 3, 5); R(c, x, y, 3, 1); R('#ffc284', x, y + 1, 3, 2);
        R(INK, x === 9 ? 11 : 22, 18, 1, 4);
      }
      for (let i = 0; i < 4; i++) R(vermelho, 13 + i, 15 + i, 8 - 2 * i, 1);
      R(ouro, 15, 16, 4, 1); R(ouro, 16, 17, 2, 1);
      R(ouro, 12, 20, 10, 1); R(vermelho, 12, 21, 10, 1);
      R(vermelho, 14, 22, 6, 1);
      for (const x of [12, 19]) R(vermelho, x, 23, 3, 1);
    },
    nuca: [INK, 5], costas({ R, k }) {
      R('#e42935', 10, 14, 14, 8); R('#e42935', 11, 22, 12, 1);
      for (const x of [13, 20]) R('#b71c36', x, 18, 1, k ? 4 : 5);
    } },
  { id: 'zecorreria', nome: 'Zé Correria', pele: '#e62533', roupa: '#e62533', perna: '#ffd215', pe: '#ffd215',
    frente({ R, O, c, k }) {
      const vermelho = '#e62533', ouro = '#ffd215';
      O(vermelho, 10, 4, 14, 12, 2);
      for (let i = 0; i < 3; i++) {
        R(ouro, 7 + i, 6 + i, 2, 2); R(ouro, 25 - i, 6 + i, 2, 2);
      }
      for (const x of [13, 19]) R('#ffffff', x, 9, 2, 2);
      R('#ffbc84', 12, 12, 10, 2);
      for (const x of [8, 23]) {
        const y = 17 - (k === (x === 8 ? 1 : 2) ? 1 : 0);
        R(vermelho, x, 14, 3, 5); R(c, x, y, 3, 1); R('#ffbc84', x, y + 1, 3, 2);
      }
      O('#ffffff', 14, 15, 6, 6, 1);
      R(ouro, 17, 16, 2, 1); R(ouro, 16, 17, 2, 1);
      R(ouro, 16, 18, 3, 1); R(ouro, 15, 19, 2, 1);
    },
    nuca: ['#e62533', 5], costas({ R }) { R('#c91e35', 12, 20, 10, 1); } },
  { id: 'brutamontes', nome: 'Brutamontes', pele: '#76c637', roupa: '#76c637', perna: '#76c637', pe: '#76c637',
    frente({ R, O, c, k }) {
      const verde = '#76c637', roxo = '#58368b';
      O(INK, 8, 4, 18, 6, 2); R(INK, 12, 3, 3, 2); R(INK, 19, 3, 3, 2);
      R(INK, 9, 8, 16, 3); R(verde, 11, 8, 12, 5); R(verde, 10, 10, 14, 3);
      R(INK, 16, 8, 2, 1);
      for (const x of [13, 19]) R(INK, x, 11, 2, 2);
      R(INK, 12, 10, 2, 1); R(INK, 20, 10, 2, 1); R(INK, 14, 11, 2, 1); R(INK, 18, 11, 2, 1);
      R(INK, 13, 14, 8, 3);
      for (const x of [14, 18]) R('#ffffff', x, 14, 2, 2);
      for (const x of [4, 25]) {
        const y = 21 - (k === (x === 4 ? 1 : 2) ? 1 : 0);
        R(verde, x === 4 ? 8 : 23, 14, 3, 3); R(verde, x === 4 ? 6 : 24, 15, 4, 2);
        R(verde, x, 16, 5, y - 15); R(c, x, y - 2, 5, 1);
      }
      R(roxo, 11, 20, 12, 2); for (const x of [12, 16, 19]) R(roxo, x, 22, 3, 1);
    },
    nuca: ['#76c637', 8], costas({ R }) {
      R(INK, 10, 7, 14, 5); R(INK, 12, 12, 10, 1); R('#58368b', 11, 20, 12, 2);
    } },
  // Oráculo da laje: máscara de coruja e ampulheta na capa.
  { id: 'doutordesgraca', nome: 'Doutor Desgraça', pele: INK, roupa: '#362664', perna: '#433374', pe: '#aabada',
    frente({ R, O, c, d, k }) {
      const jade = '#087d70', luz = '#23c49e', sombra = '#074854', ouro = '#ffbf43';
      // A capa acompanha o passo, inclusive quando vista por trás.
      for (let i = 0; i < 8; i++) {
        const x = 8 - (i >> 1) - (k === 1 && i > 4 ? 1 : 0);
        R(sombra, x, 15 + i, 12 - x, 1); R(sombra, 22, 15 + i, 12 - x, 1);
        R(jade, x, 15 + i, 1, 1); R(jade, 33 - x, 15 + i, 1, 1);
      }
      O(jade, 8, 4, 18, 13, 4); R(jade, 13, 3, 8, 2); R(jade, 17, 2, 5, 1);
      R(luz, 13, 4, 5, 1); R(luz, 10, 6, 3, 1); R(luz, 9, 7, 1, 4);
      O(INK, 10, 7, 14, 10, 3);
      for (const x of [11, 18]) {
        O('#8699bc', x, 9, 5, 6, 1); R(INK, x + 1, 11, 3, 3);
        R('#8affeb', x + 1, 12, 3, 1); R('#8affeb', x === 11 ? 12 : 21, 11, 1, 1);
      }
      for (let i = 0; i < 3; i++) {
        R('#edf3ff', 10 + i * 2, 8 + i, 3, 1); R('#edf3ff', 21 - i * 2, 8 + i, 3, 1);
      }
      R(ouro, 16, 12, 2, 3); R('#fff18b', 16, 12, 1, 2); R(ouro, 16, 15, 2, 1);
      for (const x of [8, 22]) {
        const y = k === (x === 8 ? 1 : 2) ? 17 : 18;
        R(d, x, 16, 4, 2); R(c, x, 16, 4, 1);
        R('#8593ba', x, y, 4, 3); R('#e0edff', x, y, 4, 1);
      }
      R(ouro, 14, 17, 6, 1); R(ouro, 14, 21, 6, 1);
      R(c, 15, 18, 4, 1); R(c, 16, 19, 2, 1); R(c, 15, 20, 4, 1);
    },
    nuca: ['#087d70', 5], costas({ R, c }) {
      R('#074854', 11, 15, 12, 2); R('#087d70', 10, 17, 14, 6);
      R(c, 13, 17, 8, 1); R(c, 15, 18, 4, 1); R(c, 16, 19, 2, 1);
      R(c, 15, 20, 4, 1); R(c, 13, 21, 8, 1);
    } },
  ...WELLITOS,
  { id: 'gato', nome: 'Gatonet', pele: '#8d93ab', roupa: '#8d93ab', perna: '#8d93ab', pe: '#ffffff',
    tras({ R, O, k }) { const y = k === 1 ? 1 : 0; R('#8d93ab', 7, 18, 4, 3); R('#8d93ab', 5, 12 - y, 3, 8); R('#5d6380', 5, 14 - y, 3, 1); R('#5d6380', 5, 17 - y, 3, 1); R('#ffffff', 4, 10 - y, 3, 3); },
    frente({ R, O, c, d }) {
      for (const [x, s] of [[10, 1], [20, -1]]) { R('#8d93ab', x, 7, 4, 3); R('#8d93ab', s > 0 ? x : x + 1, 5, 3, 2); R('#8d93ab', s > 0 ? x : x + 3, 4, 1, 1); R('#ff9ab0', x + 1, 7, 2, 2); }
      for (const x of [14, 17, 20]) R('#5d6380', x - (x > 17 ? 1 : 0), 9, 1, 2); R('#5d6380', 10, 13, 2, 1); R('#5d6380', 22, 13, 2, 1);
      for (const x of OLHOS) { R('#d8f25a', x - 1, 11, 3, 3); R(INK, x, 11, 1, 3); }
      O('#ffffff', 14, 14, 8, 3, 1); R('#ff7f9c', 17, 14, 2, 1); R(INK, 16, 16, 1, 1); R(INK, 19, 16, 1, 1); R(INK, 17, 15, 2, 1);
      R('#ffffff', 14, 18, 6, 3); R(c, 10, 17, 14, 1); R(d, 10, 18, 3, 1); R('#ffd23f', 16, 18, 2, 2);
    },
    nuca: ['#8d93ab', 9], costas({ R, c }) { for (const x of [10, 21]) { R('#8d93ab', x, 6, 3, 3); R('#8d93ab', x + 1, 5, 1, 1); } for (const y of [11, 13]) R('#5d6380', 13, y, 8, 1); R('#5d6380', 14, 19, 6, 1); R(c, 10, 17, 14, 1); R('#8d93ab', 16, 18, 2, 4); R('#ffffff', 16, 17, 2, 1); } },
  { id: 'caramelo', nome: 'Caramelo', pele: '#dc9b4a', roupa: '#dc9b4a', perna: '#dc9b4a', pe: '#fff3df',
    tras({ R, k }) { const y = k === 1 ? 1 : 0; R('#dc9b4a', 6, 18, 5, 2); R('#dc9b4a', 5, 15 - y, 3, 4); R('#fff3df', 4, 14 - y, 3, 2); },
    frente({ R, O, c, d, olhos }) {
      O('#dc9b4a', 11, 7, 12, 4, 1); R('#f0b766', 13, 8, 5, 1);
      for (const x of [7, 23]) { O('#8f5a2a', x, 8, 4, 8, 1); R('#6f421c', x + (x < 9 ? 0 : 3), 10, 1, 4); }
      olhos(); R('#8f5a2a', 14, 10, 2, 1); R('#8f5a2a', 19, 10, 2, 1);
      O('#fff3df', 14, 15, 8, 2, 0); R(INK, 17, 14, 3, 1); R(INK, 15, 16, 6, 1); R('#ff6f8d', 18, 16, 2, 3);
      R('#fff3df', 14, 19, 6, 2); R(c, 10, 17, 14, 1); R('#ff6f8d', 18, 17, 2, 1); R(d, 10, 18, 3, 1); R('#ffd23f', 14, 18, 2, 2);
    },
    nuca: ['#dc9b4a', 8], costas({ R, O, c }) { for (const x of [7, 23]) O('#8f5a2a', x, 8, 4, 8, 1); R(c, 10, 17, 14, 1); R('#dc9b4a', 16, 15, 3, 6); R('#fff3df', 16, 14, 3, 2); } },
  // Procurados da Laje. A cor do jogador fica nas braçadeiras.
  { id: 'cejota', nome: 'Cê Jota', pele: '#955436', roupa: '#fffdf9', perna: '#315ca0', pe: '#282439',
    frente({ R, O, olhos, k, c }) {
      O(INK, 10, 6, 14, 6, 2); R(INK, 10, 10, 14, 1); R('#955436', 10, 11, 14, 2); R('#955436', 11, 9, 12, 4); olhos();
      R('#955436', 14, 17, 6, 1); R('#804330', 15, 18, 4, 1);
      for (const x of [8, 23]) {
        const y = 17 - (k === (x === 8 ? 1 : 2) ? 1 : 0);
        R('#955436', x, y, 3, 5); R(c, x, y + 2, 3, 1);
      }
      R('#315ca0', 11, 21, 12, 1);
    },
    nuca: [INK, 7], costas({ R }) {
      R('#955436', 10, 14, 14, 3); R('#955436', 14, 17, 6, 1); R('#315ca0', 11, 21, 12, 1);
    } },
  { id: 'tomasversatil', nome: 'Tomás Versátil', pele: '#ffc191', roupa: '#48d6cf', perna: '#315ca0', pe: '#ffffff',
    frente({ R, O, olhos, c, k }) {
      const h = '#50332b';
      O(h, 10, 5, 14, 6, 3); R(h, 10, 9, 3, 3); R(h, 10, 12, 2, 1); R(h, 23, 9, 1, 4);
      R('#ffc191', 18, 9, 4, 1); R('#ffc191', 17, 10, 6, 1); R(h, 11, 11, 5, 1); olhos();
      R('#248e95', 14, 17, 6, 1); R('#ffc191', 15, 17, 4, 1); R('#ffc191', 16, 18, 2, 1);
      for (const x of [8, 23]) {
        const y = 17 - (k === (x === 8 ? 1 : 2) ? 1 : 0);
        R('#48d6cf', x, y, 3, 2); R(c, x, y + 2, 3, 1); R('#ffc191', x, y + 3, 3, 2);
      }
      for (const x of [12, 19]) {
        R('#0b4b50', x, 17, 1, 1); R('#0b4b50', x + 2, 17, 1, 1); R('#0b4b50', x, 18, 3, 1);
        R('#0b4b50', x, 19, 1, 1); R('#0b4b50', x + 2, 19, 1, 1); R('#0b4b50', x + 1, 19, 1, 3);
      }
    },
    nuca: ['#50332b', 7], costas({ R }) {
      R('#ffc191', 14, 16, 6, 1); R('#248e95', 13, 17, 8, 1);
      R('#116269', 16, 18, 2, 3); R('#116269', 14, 19, 6, 1);
    } },
  { id: 'claudinhomudo', nome: 'Claudinho Mudo', pele: '#ffca9e', roupa: '#302e39', perna: '#687638', pe: '#855038',
    frente({ R, O, olhos, c, k }) {
      O(INK, 10, 6, 14, 7, 2); R(INK, 17, 5, 2, 2); R(INK, 21, 4, 1, 3);
      R('#ffca9e', 12, 9, 11, 5); R(INK, 12, 11, 1, 1); olhos();
      R('#bbbac0', 17, 18, 1, 4); R('#ffca9e', 16, 17, 3, 1);
      for (const x of [8, 23]) {
        const y = 17 - (k === (x === 8 ? 1 : 2) ? 1 : 0);
        R('#302e39', x, y, 3, 3); R(c, x, y + 2, 3, 1); R('#ffca9e', x, y + 3, 3, 2);
      }
      for (const x of [13, 20]) {
        R('#74727e', x, 17, 2, 1); R('#74727e', x === 13 ? 14 : 20, 18, 1, 1);
        R('#515f32', x - 1, 22, 2, 1);
      }
    },
    nuca: [INK, 7], costas({ R }) { R('#55515d', 12, 18, 10, 1); } },
];

// Versão feminina: mesma ordem de FANTASIAS. Só muda o que está aqui.
// cabelo: [penteado, cor]; sem: retângulos do original que não entram (barba, bigode); rosto(kit): o que vai por cima.
const ELA = 100; // somado ao número da fantasia
const laco = ({ R, c, d }, x, y) => { R(c, x, y, 3, 3); R(c, x + 4, y, 3, 3); R(d, x + 3, y + 1, 1, 2); R(d, x + 1, y + 1, 1, 1); R(d, x + 5, y + 1, 1, 1); };
const cilios = ({ R }) => { R(INK, 13, 11, 3, 1); R(INK, 19, 11, 3, 1); R(INK, 13, 12, 1, 1); R(INK, 21, 12, 1, 1); };
const boca = ({ R }) => R('#d8324f', 16, 16, 3, 1), brinco = ({ R }) => { for (const x of [9, 24]) R('#ffd23f', x, 15, 1, 3); };
const flor = ({ R }, x, y, q = '#e63b5a') => { R(q, x, y - 1, 2, 4); R(q, x - 1, y, 4, 2); R('#ffd23f', x, y, 2, 2); };
// Pode ser outra pessoa, e não só a versão feminina (ex.: o par do Curinga é a Arlequina). Isso é caso a caso. Para desenhar do zero,
// a entrada aceita tudo que uma fantasia tem e vale por cima do original: pele, roupa, perna, pe, tras(kit), frente(kit), nuca e costas(kit).
// Com frente própria, tire cabelo, sem e rosto. O desbloqueio continua junto: liberou um, liberou o par.
const ELAS = [
  { nome: 'Morcega', cabelo: ['longo', '#b5432a'], rosto({ R }) {
    R(INK, 13, 11, 1, 1); R(INK, 22, 11, 1, 1);
    R('#ffc58f', 16, 15, 5, 1); R('#af354c', 17, 15, 3, 1);
    for (const x of [8, 24]) R('#ee8244', x, 11, 1, 5);
  } },
  { nome: 'Funkeira', cabelo: ['longo', '#2a1716'], rosto: (k) => { brinco(k); k.R('#e0508a', 15, 16, 4, 1); } },
  { nome: 'Lutadora', roupa: 'c', cabelo: ['trancas', '#3a2418'], rosto: boca },
  { nome: 'Astronauta', cabelo: ['rabo', '#f2a03a'], rosto: ({ R }) => { R('#ff86a8', 17, 14, 3, 1); for (const x of OLHOS) R('#ffffff', x + (x > 16 ? 1 : -1), 11, 1, 1); } },
  { nome: 'Cangaceira', cabelo: ['trancas', '#2a1a16'], sem: ['14,15,7,1', '16,16,2,1'], rosto: (k) => { cilios(k); boca(k); } },
  { nome: 'Dina', rosto: (k) => { cilios(k); laco(k, 9, 3); k.R('#d8324f', 16, 16, 3, 1); } },
  { nome: 'Dona da Brasa', cabelo: ['rabo', '#5b371f'], sem: ['14,15,8,1', '13,16,1,1', '21,16,1,1'], rosto: (k) => { cilios(k); boca(k); } },
  { nome: 'Dona Capivara', rosto: (k) => { k.R(INK, 13, 11, 1, 1); k.R(INK, 18, 11, 1, 1); flor(k, 10, 7); k.R('#ffffff', 11, 18, 1, 1); for (let x = 11; x < 24; x += 2) k.R('#ffffff', x, 17, 1, 1); } },
  { nome: 'Catrina', cabelo: ['longo', '#2a1f3a'], rosto: (k) => { for (const [x, q] of [[10, '#e63b5a'], [15, '#ff9838'], [20, '#e63b5a']]) flor(k, x, 7, q); k.R('#d8324f', 16, 15, 4, 1); } },
  { nome: 'Kunoichi', cabelo: ['rabo', '#1a1b2e'], rosto: ({ R }) => { R(INK, 13, 13, 1, 1); R(INK, 21, 13, 1, 1); R('#ffd23f', 9, 8, 2, 2); } },
  { nome: 'Capitã', cabelo: ['cachos', '#a8442a'], sem: ['13,15,10,2'], rosto: (k) => { k.R(INK, 13, 11, 3, 1); k.R(INK, 13, 12, 1, 1); boca(k); brinco(k); } },
  { nome: 'Motogirl', cabelo: ['trancas', '#6b2f1e'], rosto: ({ R }) => { for (const x of OLHOS) R('#ffffff', x + (x > 16 ? 1 : -1), 11, 1, 1); } },
  { nome: 'Segurança', cabelo: ['rabo', '#1f1520'], sem: ['13,16,9,1', '16,15,4,1'], rosto: (k) => { k.O('#1f1520', 10, 7, 14, 4, 2); boca(k); } },
  { nome: 'Craque', cabelo: ['rabo', '#ffe27a'], sem: ['15,16,4,1'], rosto: (k) => { cilios(k); boca(k); } },
  { nome: 'Palhaça', cabelo: ['cachos', 'c'], rosto: (k) => { k.R('#1f5fa8', 13, 10, 3, 1); k.R('#1f5fa8', 19, 10, 3, 1); cilios(k); } },
  { nome: 'ET', cabelo: ['rabo', '#c46adf'], rosto: (k) => { k.R(INK, 10, 10, 2, 1); k.R(INK, 23, 10, 2, 1); k.R('#c46adf', 10, 6, 14, 2); k.R('#d8324f', 16, 16, 3, 1); } },
  { nome: 'Hera', cabelo: ['longo', '#7a4522'], frente: (k) => {
    const { R, c, d, olhos } = k; for (let i = 0; i < 7; i++) R(i % 3 === 2 ? d : c, 10 + i, 17 + (i * .7 | 0), 3, 1); R('#d9a441', 10, 21, 14, 1);
    k.O('#7a4522', 10, 7, 14, 4, 2); R('#7a4522', 10, 10, 2, 5); R('#7a4522', 23, 10, 1, 5); olhos(); R('#ffd23f', 10, 9, 14, 1); R('#ffd23f', 16, 6, 2, 3); R('#ffd23f', 13, 8, 1, 1); R('#ffd23f', 20, 8, 1, 1); R('#4fe3dc', 16, 8, 2, 1); cilios(k); boca(k); brinco(k); },
    nuca: ['#7a4522', 8] },
  { nome: 'Aranha da Laje', cabelo: ['rabo', '#c4552a'], rosto: ({ R }) => { R(INK, 11, 10, 1, 1); R(INK, 23, 10, 1, 1); } },
  { nome: 'Dona Lata', cabelo: ['longo', '#e0702a'], rosto: ({ R }) => { R('#c22f35', 16, 15, 4, 1); R('#c9fbff', 13, 11, 1, 1); R('#c9fbff', 21, 11, 1, 1); } },
  { nome: 'Arlequina', cabelo: ['trancas', '#4fae3f'], sem: ['13,14,1,2', '22,14,1,2'], rosto: ({ R }) => { R(INK, 12, 10, 4, 1); R(INK, 19, 10, 4, 1); R('#d8324f', 15, 16, 6, 1); } },
  { nome: 'Pomba', rosto: (k) => { cilios(k); laco(k, 10, 4); for (let x = 11; x < 24; x += 2) k.R('#ffffff', x, 17, 1, 1); } },
  { nome: 'Boneca de Neve', cabelo: ['trancas', '#e0a24a'], rosto: ({ R }) => { R(INK, 13, 10, 1, 1); R(INK, 21, 10, 1, 1); R('#ff9ab8', 12, 14, 2, 1); R('#ff9ab8', 21, 13, 2, 1); } },
  { nome: 'Porquinha', rosto: (k) => { cilios(k); laco(k, 8, 5); } },
  { nome: 'Cleópatra', cabelo: ['chanel', '#1a1426'], frente: (k) => {
    const { R, O, c, olhos } = k; R(c, 11, 17, 12, 2); R('#ffd23f', 11, 19, 12, 1); R('#ffd23f', 10, 21, 14, 1);
    O('#1a1426', 9, 7, 16, 4, 2); R('#1a1426', 9, 10, 3, 8); R('#1a1426', 23, 10, 2, 8); olhos(); cilios(k); R('#2b7fd8', 13, 10, 3, 1); R('#2b7fd8', 19, 10, 3, 1); R('#ffd23f', 9, 9, 16, 1); R('#58d05a', 16, 6, 2, 3); R('#d8323c', 17, 6, 1, 1); for (const y of [12, 15]) { R('#ffd23f', 9, y, 3, 1); R('#ffd23f', 23, y, 2, 1); } boca(k); },
    nuca: ['#1a1426', 7], costas({ R }) { R('#1a1426', 9, 9, 16, 9); R('#ffd23f', 9, 9, 16, 1); R('#ffd23f', 9, 15, 16, 1); } },
  { nome: 'Zefa Choque', cabelo: ['cachos', '#2c2238'], rosto: ({ R }) => { R('#ff86c3', 15, 16, 6, 1); R('#ffffff', 16, 16, 4, 1); for (const [x, y] of [[6, 8], [27, 8], [5, 16], [28, 16]]) R('#6ff0ff', x, y, 1, 2); } },
  { nome: 'Faísca', cabelo: ['longo', '#ff5a2e'], rosto: (k) => { cilios(k); k.R('#b52b1a', 17, 16, 2, 1); laco(k, 18, 7); } },
  { nome: 'Titã Roxa', cabelo: ['longo', '#2a2340'], rosto: (k) => { cilios(k); k.R('#5a2f80', 15, 15, 6, 1); } },
  { nome: 'Rainha Dourada', cabelo: ['longo', '#e08a1e'], rosto: (k) => { cilios(k); k.R('#c9362e', 16, 16, 3, 1); k.R('#ffffff', 9, 15, 1, 2); k.R('#ffffff', 24, 15, 1, 2); } },
  { nome: 'Rã', rosto: (k) => { const { R } = k; for (const [x, z] of [[10, 9], [19, 24]]) { R(INK, x, 5, 5, 1); R(INK, z, 4, 1, 1); } R('#d8324f', 15, 13, 5, 1); laco(k, 14, 8); } },
  { nome: 'Pedreira', cabelo: ['rabo', '#2a1716'], sem: ['14,15,7,1', '16,16,3,1'], rosto: (k) => { cilios(k); boca(k); } },
  { nome: 'Entulhona', rosto: (k) => { k.R('#7d3219', 13, 10, 1, 1); k.R('#7d3219', 22, 10, 1, 1); flor(k, 11, 5); k.R('#d8324f', 16, 15, 4, 1); } },
  { nome: 'Capitã Chiclete', cabelo: ['trancas', INK], rosto: ({ R }) => { R(INK, 13, 12, 1, 1); R(INK, 20, 12, 1, 1); } },
  { nome: 'Mestra do Espeto', cabelo: ['longo', '#1f1a26'], rosto: (k) => { cilios(k); boca(k); } },
  { nome: 'Gosmenta', rosto: (k) => { const { R } = k; R(INK, 11, 9, 5, 1); R(INK, 10, 10, 1, 1); R(INK, 18, 10, 4, 1); R(INK, 22, 11, 1, 1); R('#ff86c3', 15, 16, 6, 1); laco(k, 11, 2); } },
  { nome: 'Super Marmitona', cabelo: ['longo', '#3a2418'], rosto: (k) => { cilios(k); k.R('#d8324f', 16, 15, 5, 1); } },
  { nome: 'Pé de Brisa', cabelo: ['rabo', '#8a5cff'], rosto: (k) => { k.R(INK, 13, 11, 5, 1); k.R(INK, 19, 11, 5, 1); k.R('#ff86c3', 16, 16, 4, 1); } },
  { nome: 'Capitã Lâmpada', rosto: (k) => { const { R } = k; R(INK, 13, 8, 3, 1); R(INK, 19, 8, 3, 1); R('#d8324f', 16, 13, 3, 1); laco(k, 8, 0); } },
  { nome: 'Mamãe Noel', cabelo: ['cachos', '#f4f1ea'], frente: (k) => {
    const { R, O, olhos } = k; O('#d8323c', 9, 18, 16, 4, 1); R('#ffffff', 11, 18, 12, 1); R('#1d1430', 9, 20, 16, 1); R('#ffd23f', 15, 20, 4, 1);
    olhos(); cilios(k); boca(k); R('#ff9a8a', 12, 15, 2, 1); R('#ff9a8a', 21, 15, 2, 1);
    O('#d8323c', 10, 4, 14, 6, 2); R('#d8323c', 20, 4, 6, 3); O('#ffffff', 9, 8, 16, 3, 1); O('#ffffff', 24, 5, 4, 4, 1); } },
  { nome: 'Duendinha', cabelo: ['trancas', '#e0702a'], sem: ['15,16,5,1', '16,16,2,1'], rosto: (k) => { cilios(k); boca(k); } },
  { nome: 'Cria da Laje', cabelo: ['trancas', '#1a1426'], sem: ['15,15,6,1', '15,16,5,1'], rosto: (k) => { cilios(k); boca(k); brinco(k); } },
  { nome: 'Cláudia Vento', cabelo: ['chanel', INK], rosto: ({ R }) => { R(INK, 12, 10, 1, 1); R(INK, 21, 10, 1, 1); } },
  { nome: 'Zezinha Correria', cabelo: ['rabo', '#6b3022'], rosto: ({ R }) => { R(INK, 12, 9, 1, 1); R(INK, 21, 9, 1, 1); } },
  { nome: 'Brutamontes', cabelo: ['cachos', INK], rosto: ({ R, c }) => { R(c, 20, 6, 5, 1); R(c, 22, 5, 1, 3); } },
  { nome: 'Doutora Desgraça', rosto: ({ R, c }) => {
    for (const x of [8, 24]) { R('#ffbf43', x, 11, 2, 3); R(c, x, 14, 2, 2); }
    R('#ffbf43', 14, 6, 6, 1); R(c, 16, 5, 2, 3);
  } },
  ...WELLITOS.map(() => ({})), // Mesmo visual nos dois modos do vestiário.
  { nome: 'Gatinha', rosto: (k) => { laco(k, 18, 4); k.R(INK, 13, 10, 3, 1); k.R(INK, 19, 10, 3, 1); } },
  { nome: 'Caramela', rosto: (k) => { cilios(k); flor(k, 12, 7); } },
  { nome: 'Cê Jota', cabelo: ['cachos', INK], rosto: (k) => { cilios(k); brinco(k); } },
  { nome: 'Tomásia Versátil', cabelo: ['rabo', '#50332b'], rosto: (k) => { cilios(k); flor(k, 11, 8, k.c); } },
  { nome: 'Claudinha Muda', cabelo: ['chanel', INK], rosto: cilios },
];
const PENTEADOS = {
  longo({ R, O }, h) { O(h, 7, 8, 20, 13, 3); R(h, 7, 18, 4, 4); R(h, 23, 18, 4, 3); },
  chanel({ O }, h) { O(h, 8, 8, 18, 11, 2); },
  cachos({ O }, h) { O(h, 5, 7, 9, 8, 2); O(h, 20, 7, 9, 8, 2); O(h, 5, 13, 7, 7, 2); O(h, 22, 13, 7, 7, 2); },
  rabo({ R, O, c, k }, h) { const y = k === 1 ? 1 : 0; O(h, 3, 7 - y, 8, 5, 2); R(h, 3, 10 - y, 4, 6); R(h, 2, 14 - y, 3, 4); R(c, 9, 8, 2, 3); },
  trancas({ R, c, k }, h) { const y = k === 1 ? 1 : 0; for (const x of [7, 24]) { R(h, x, 11, 3, 10 - y); R(INK, x + 1, 13, 1, 1); R(INK, x + 1, 16, 1, 1); R(c, x, 19 - y, 3, 1); } },
};
const NUCAS = { longo: [9, 16, 11], chanel: [9, 16, 8], cachos: [8, 18, 9], rabo: [15, 4, 10], trancas: [10, 14, 5] };
const delas = [];
// A fantasia pelo número: até 99 é a versão masculina; com ELA somado, a feminina.
function fantasia(f) { return f >= ELA ? delas[f - ELA] || (ELAS[f - ELA] && (delas[f - ELA] = { ...FANTASIAS[f - ELA], ...ELAS[f - ELA] })) : FANTASIAS[f]; }

// ---------- o boneco ----------
// As fantasias são desenhadas numa grade de 27 linhas. Na hora de montar, a cabeça fica igual, o tronco e as pernas
// esticam 4 pontos e os braços entram por cima: toda fantasia ganha corpo sem ser redesenhada. Pés na linha BH - 2.
const CORPO = {
  // linha antiga (17 a 25) -> linha nova
  desce: [17, 18, 20, 21, 23, 24, 26, 28, 29],
  linha(y) { return y <= 17 ? y : y >= 25 ? y + 4 : this.desce[y - 17]; },
  // Acabamento feito à mão: manga, mão, comprimento da manga e detalhes da roupa.
  mao: {
    funkeiro: { manga: '#f7f1e6', mao: PELE[0], ate: 20, extra({ R, c }) { R('#d8cfbf', 12, 22, 10, 1); R(c, 9, 21, 2, 1); R('#ffc21a', 23, 21, 2, 1); R('#2c4a86', 16, 24, 2, 3); } },
    morcego: { manga: '#838ba7', mao: '#33467d', ate: 20, extra({ R }) {
      const ouro = '#ffcf32';
      R('#555e80', 11, 22, 12, 1);
      R(ouro, 14, 18, 7, 4); R(INK, 16, 18, 1, 1); R(INK, 18, 18, 1, 1);
      R(INK, 13, 19, 2, 1); R(INK, 16, 19, 3, 1); R(INK, 20, 19, 2, 1);
      R(INK, 13, 20, 9, 1); R(INK, 17, 21, 1, 1);
      R(ouro, 11, 23, 12, 1); R('#cd7922', 11, 24, 12, 1); R(ouro, 16, 24, 3, 1);
    } },
    cangaceiro: { manga: '#b9834a', mao: PELE[1], ate: 21, extra({ R }) { R('#8a5a30', 9, 21, 2, 1); R('#8a5a30', 23, 21, 2, 1); R('#ffd23f', 16, 23, 2, 1); R('#d9a566', 19, 20, 2, 2); } },
    capivara: { manga: '#a8703f', mao: '#7a4a28', ate: 22, extra({ R }) { R('#c08a55', 14, 19, 6, 4); } },
    ninja: { manga: '#34374f', mao: '#5b607f', ate: 21, extra({ R, c }) { R('#4a4e6c', 13, 18, 1, 4); R('#4a4e6c', 20, 18, 1, 4); R(c, 12, 23, 10, 1); } },
    astronauta: { manga: '#f2f4fa', mao: '#aab2c5', ate: 21, extra({ R, c }) { R(c, 9, 20, 2, 1); R(c, 23, 20, 2, 1); R('#aab2c5', 14, 21, 6, 1); } },
    cejota: { manga: '#955436', mao: '#955436', ate: 22 }, tomasversatil: { manga: '#48d6cf', mao: '#ffc191', ate: 19 }, claudinhomudo: { manga: '#302e39', mao: '#ffca9e', ate: 22 },
  },
  faz(fant, cor, flip, passo, costas) {
    const F = fantasia(fant), { c, d } = COLORS[cor], cv = document.createElement('canvas'); cv.width = BW; cv.height = BH;
    const s = cv.getContext('2d'), L = (y) => this.linha(y), solto = []; if (flip) { s.translate(34, 0); s.scale(-1, 1); }
    let sem = null, guarda = false;
    const P = (q, x, y, w, h) => { s.fillStyle = q === 'c' ? c : q; s.fillRect(x, y, w, h); };
    const R = (q, x, y, w, h) => { if (sem && sem.includes(`${x},${y},${w},${h}`)) return; const a = L(y), b = Math.max(1, L(y + h) - a); P(q, x, a, w, b); if (guarda && y + h > 14 && (x < 9 || x + w > 25)) solto.push([q, x, a, w, b]); };
    const O = (q, x, y, w, h, r) => { for (let i = 0; i < h; i++) { const z = Math.max(0, r - i, r - (h - 1 - i)); R(q, x + z, y + i, w - 2 * z, 1); } };
    const kit = { R, O, c, d, k: passo, olhos() { for (const x of OLHOS) { R('#ffffff', x - 1, 12, 2, 3); R(INK, x, 13, 1, 2); } } };
    if (F.tras && !costas) F.tras(kit); if (F.cabelo && !costas) PENTEADOS[F.cabelo[0]](kit, F.cabelo[1]);
    // Pernas de 5 pontos: a de trás dobra no passo.
    [12, 18].forEach((x, i) => { const h = passo === i + 1 ? 4 : 5; P(F.perna, x, 24, 4, h - 1); P(F.pe, x, 23 + h, 4, 1); }); P(F.perna, 12, 23, 10, 1);
    O(F.pele, 10, 9, 14, 12, 2); R(F.roupa, 10, 17, 14, 4); R(F.roupa, 11, 21, 12, 1);
    guarda = true; sem = F.sem; F.frente(kit); sem = null; if (F.rosto) F.rosto(kit); guarda = false;
    if (costas) {
      const [q, y] = F.nuca; O(q, 10, y, 14, 17 - y, y < 10 ? 2 : 0); R(F.roupa, 10, 17, 14, 4); R(F.roupa, 11, 21, 12, 1); F.costas(kit); solto.length = 0;
      if (F.cabelo) { const [x, w, h] = NUCAS[F.cabelo[0]]; R(F.cabelo[1], x, Math.max(y, 10), w, h); if (F.cabelo[0] === 'trancas') PENTEADOS.trancas(kit, F.cabelo[1]); }
    }
    const m = this.mao[F.id], crua = { R: P, c, d }; if (m && m.extra && !costas) m.extra(crua);
    // Braços: ombro na linha da roupa, um risco escuro separando do tronco e a mão embaixo. Balançam no passo.
    const manga = m ? m.manga : F.roupa, mao = m ? m.mao : F.pele, ate = m ? m.ate : 20;
    for (const [x, risco, z] of [[8, 11, passo === 1 ? -1 : passo === 2 ? 1 : 0], [23, 22, passo === 1 ? 1 : passo === 2 ? -1 : 0]]) {
      s.clearRect(x === 8 ? 8 : 23, 17, 3, 7 + (z > 0)); P(manga, x + (x === 8 ? 1 : 0), 17, 2, 1); P(manga, x, 18, 3, ate - 17 + z); P(mao, x, ate + 1 + z, 3, Math.max(1, 23 - ate)); P(INK, risco, 19, 1, 4 + z);
    }
    for (const q of solto) P(...q); // espada, asa, guitarra: na frente do braço
    const o = document.createElement('canvas'); o.width = BW; o.height = BH; const t = o.getContext('2d');
    for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) t.drawImage(cv, x, y);
    t.globalCompositeOperation = 'source-in'; t.fillStyle = INK; t.fillRect(0, 0, BW, BH); t.globalCompositeOperation = 'source-over'; t.drawImage(cv, 0, 0);
    return o;
  },
};
const bonecos = new Map();
// Boneco pronto, já com contorno. passo: 0 parado, 1 e 2 correndo.
function makeSprite(fant, cor, flip = false, passo = 0, costas = false) {
  const key = `${fant}/${cor}/${flip}/${passo}/${costas}`; let im = bonecos.get(key);
  if (!im) bonecos.set(key, im = CORPO.faz(fant, cor, flip, passo, costas)); return im;
}
// Cópias para pôr na página: corpo inteiro ou só o rosto (placar e topo do celular).
function recorte(fant, cor, x, y, w, h) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(makeSprite(fant, cor), -x, -y); return cv; }
const corpo = (fant, cor) => recorte(fant, cor, 1, 0, 32, BH);
const rosto = (fant, cor) => recorte(fant, cor, 6, 2, 22, 16);
