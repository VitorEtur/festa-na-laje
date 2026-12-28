'use strict';
// Gera docs/, o site que o GitHub Pages publica. Rode depois de mexer em public/:
//   npm run site
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), pub = path.join(root, 'public'), out = path.join(root, 'docs');
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(pub, out, { recursive: true });
fs.copyFileSync(path.join(__dirname, 'rede.js'), path.join(out, 'rede.js'));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
for (const [from, to] of [['tv.html', 'index.html'], ['controle.html', 'j.html']]) {
  const html = fs.readFileSync(path.join(out, from), 'utf8');
  fs.rmSync(path.join(out, from));
  fs.writeFileSync(path.join(out, to), html.replace('<script src="sprites.js">', '<script src="vendor/peerjs.min.js"></script>\n<script src="rede.js"></script>\n<script src="sprites.js">'));
}
console.log('docs/ pronto');
