'use strict';
// Junta public/ em uma página só, para testar pelo claude.ai sem servidor.
// Uso: node teste-online/montar.js <pasta-de-saida> [link-da-pagina]
const fs = require('fs'), path = require('path');
const out = path.resolve(process.argv[2]), link = process.argv[3] || '';
const pub = path.join(__dirname, '..', 'public');
const jogos = [...fs.readFileSync(path.join(pub, 'tv.html'), 'utf8').matchAll(/src="(jogos\/[^"]+)"/g)].map((m) => m[1]);
const body = (f) => fs.readFileSync(path.join(pub, f), 'utf8').match(/<body>([\s\S]*)<\/body>/)[1].replace(/<script[\s\S]*?<\/script>\s*/g, '').trim();
fs.mkdirSync(path.join(out, 'vendor'), { recursive: true });
fs.mkdirSync(path.join(out, 'jogos'), { recursive: true });
for (const f of [...jogos, 'regras.js', 'musica.js', 'acordada.js', 'vendor/acordada.mp4', 'vendor/acordada.webm', 'tv.js', 'tv.css', 'controle.js', 'progresso.js', 'leitor.js', 'controle.css', 'sprites.js', 'vendor/qrcode.js', 'vendor/pixel.woff2']) fs.copyFileSync(path.join(pub, f), path.join(out, f));
fs.cpSync(path.join(pub, 'fotos'), path.join(out, 'fotos'), { recursive: true });
fs.copyFileSync(path.join(__dirname, 'sala.js'), path.join(out, 'sala.js'));
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<title>Festa na Laje</title>
<meta name="claude:search" content="Party game em pixel art para jogar na TV usando o celular como controle. Uma tela mostra a arena e os celulares viram direcional e botão. No minigame Treta na Laje, os bonecos se empurram para fora de uma laje que vai caindo, com robôs para completar a partida.">
<style>
@font-face { font-family: Pixel; src: url(vendor/pixel.woff2) format('woff2'); }
html, body { margin: 0; height: 100%; background: #1d1430; }
#casa { box-sizing: border-box; min-height: 100%; padding: 32px 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 28px; text-align: center; font: 14px/1.8 Pixel, monospace; color: #fff3df; }
#casa h1 { margin: 0; font-size: clamp(34px, 9vw, 72px); line-height: 1.25; font-weight: 400; color: #ffd23f; text-shadow: 5px 5px 0 #b52b3a; }
#casa h1 span { color: #fff3df; }
#turma { display: flex; justify-content: center; border-bottom: 14px solid #b9533f; padding: 0 12px; max-width: 100%; box-sizing: border-box; }
#turma canvas { width: clamp(34px, 9vw, 70px); image-rendering: pixelated; }
#casa nav { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px; }
#casa button { font: 16px/1.5 Pixel, monospace; padding: 20px 24px; border: 0; color: #1d1430; background: #ffd23f; box-shadow: 0 6px 0 #c98716; cursor: pointer; }
#casa #b-pad { background: #4fe3dc; box-shadow: 0 6px 0 #1f8d95; }
#casa button:active { transform: translateY(4px); box-shadow: none; }
#casa button:focus-visible { outline: 3px solid #fff3df; outline-offset: 4px; }
#casa p { margin: 0; font-size: 13px; max-width: 46ch; }
#aviso { position: fixed; z-index: 9; inset: auto 0 0; padding: 14px; background: #b52b3a; color: #fff3df; font: 13px/1.7 Pixel, monospace; text-align: center; }
[hidden] { display: none !important; }
</style>
</head>
<body>
<div id="casa">
  <h1>FESTA <span>NA LAJE</span></h1>
  <div id="turma"></div>
  <nav><button id="b-tv">Abrir como TV</button><button id="b-pad">Abrir como controle</button></nav>
  <p>Abra uma tela como TV e aponte o celular para o QR code.</p>
  <claude-share></claude-share>
</div>
<div id="aviso" role="alert" hidden></div>
<template id="t-tv">${body('tv.html')}</template>
<template id="t-controle">${body('controle.html')}</template>
<script src="sprites.js"></script>
<script>
{
  window.LINK_CONTROLE = ${JSON.stringify(link ? link + '#controle' : 'https://claude.ai')};
  const el = (i) => document.getElementById(i);
  const aviso = (t) => { el('aviso').textContent = t; el('aviso').hidden = false; };
  window.salaCaiu = () => aviso('Não consegui conectar a TV com o celular. Entre na sua conta do Claude e recarregue a página.');
  window.salaPronta = window.claude && window.claude.use ? window.claude.use('room') : Promise.resolve(null);
  window.salaPronta.then((r) => { if (!r) window.salaCaiu(); }, window.salaCaiu);
  for (let i = 0; i < 6; i++) el('turma').append(corpo(i, i));
  const load = (src) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.append(s); });
  let aberto = false;
  const abrir = async (qual) => {
    if (aberto) return;
    aberto = true;
    if (qual === 'tv' && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = qual + '.css';
    await new Promise((ok) => { css.onload = css.onerror = ok; document.head.append(css); });
    el('casa').remove();
    document.body.append(el('t-' + qual).content.cloneNode(true));
    if (qual === 'tv') await load('vendor/qrcode.js');
    if (qual === 'tv') { for (const f of ${JSON.stringify(jogos)}) await load(f); await load('regras.js'); await load('musica.js'); }
    if (qual === 'controle') { await load('progresso.js'); await load('leitor.js'); }
    await load('sala.js'); await load(qual + '.js');
    if (qual === 'tv') await load('acordada.js');
    if (qual === 'controle') { el('room').value = 'TV'; el('room').parentElement.hidden = true; el('ler').hidden = true; }
  };
  el('b-tv').onclick = () => abrir('tv');
  el('b-pad').onclick = () => abrir('controle');
  const rota = () => { if (location.hash === '#controle') abrir('controle'); };
  addEventListener('hashchange', rota); rota();
}
</script>
</body>
</html>
`);
console.log('ok', out);
