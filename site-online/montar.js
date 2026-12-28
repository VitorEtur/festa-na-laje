'use strict';
// Gera docs/, o site que o GitHub Pages publica. Rode depois de mexer em public/:
//   npm run site
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.join(__dirname, '..'), pub = path.join(root, 'public'), out = path.join(root, 'docs');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(pub, out, { recursive: true });
fs.copyFileSync(path.join(__dirname, 'rede.js'), path.join(out, 'rede.js'));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
for (const [from, to] of [['tv.html', 'index.html'], ['controle.html', 'j.html']]) {
  let html = fs.readFileSync(path.join(out, from), 'utf8');
  fs.rmSync(path.join(out, from));
  html = html.replace('<script src="sprites.js">', '<script src="vendor/peerjs.min.js"></script>\n<script src="rede.js"></script>\n<script src="sprites.js">');
  // ?v= muda junto com o arquivo, para a TV e o celular não ficarem com versão velha guardada.
  html = html.replace(/(src|href)="([^"]+\.(?:js|css))"/g, (_, a, f) => `${a}="${f}?v=${crypto.createHash('sha1').update(fs.readFileSync(path.join(out, f))).digest('hex').slice(0, 8)}"`);
  fs.writeFileSync(path.join(out, to), html);
}
// Página do PC: aponta para os nomes que as páginas têm no site.
let pc = fs.readFileSync(path.join(out, 'pc.html'), 'utf8').replace('src="tv.html"', 'src="index.html"').replace('data-pad="controle.html"', 'data-pad="j.html"');
pc = pc.replace('src="pc.js"', `src="pc.js?v=${crypto.createHash('sha1').update(fs.readFileSync(path.join(out, 'pc.js'))).digest('hex').slice(0, 8)}"`);
fs.writeFileSync(path.join(out, 'pc.html'), pc);
console.log('docs/ pronto');
