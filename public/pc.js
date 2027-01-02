'use strict';
// Jogar no PC: a tela da TV e o controle na mesma janela, com teclado. O controle fala direto com o jogo,
// sem passar pela rede. O QR code continua valendo para os amigos entrarem pelo celular.
const $ = (id) => document.getElementById(id), tv = $('tv'), pad = $('pad'), padPage = document.currentScript.dataset.pad;
const ID = 'pc';
let state = null, jogo = null, socket = null;

// O controle.js usa este objeto no lugar da conexão.
window.PC = { Socket: class {
  constructor() { socket = this; this.readyState = 0; setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen(); }, 0); }
  give(m) { setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: JSON.stringify(m) }); }, 0); }
  close() { this.readyState = 3; }
  send(text) {
    const m = JSON.parse(text);
    if (m.t !== 'join') return jogo.onMessage({ ...m, id: ID });
    this.give({ t: 'joined', tv: true });
    jogo.onMessage({ t: 'join', id: ID, name: m.name });
    for (let i = 0; i < 3; i++) jogo.onMessage({ t: 'cmd', c: 'bot+', id: ID }); // já entra com gente para jogar
  }
} };

function mostra(m) {
  const antes = state && state.phase; state = m;
  const jogando = m.phase !== 'lobby';
  document.body.classList.toggle('jogando', jogando);
  if (antes !== m.phase) { solta(); if (jogando) jogo.focus(); }
  teclas();
}
let saindo = 0;
function teclas() {
  const m = state, t = [];
  if (!m) return;
  if (m.phase === 'lobby') t.push(['ENTER', 'começar'], ['WASD', 'andar'], ['ESPAÇO', m.side || m.game === 'rei' ? 'pular' : 'ação'], ['J', 'ação']);
  else if (m.carta) { if (m.carta.opcoes) t.push(['1 2 3', 'escolher a carta']); } else if (m.phase === 'ready') t.push(['ENTER', m.regra && m.regra.pronto ? 'começar já (libera em 12 s)' : 'PRONTO']);
  else if (m.side) { if (m.so !== 'botao') t.push(['WASD', m.so ? 'repetir os passos' : 'andar']); if (m.um) t.push(['ESPAÇO', m.act.toLowerCase()]); else if (m.so !== 'setas') t.push(['ESPAÇO', (m.pulo || 'pular').toLowerCase()], ['J', (m.act || 'empurrão').toLowerCase()]); }
  else t.push(['WASD', 'andar'], ['ESPAÇO ou J', m.ammo ? 'chinelo' : 'empurrão']);
  if (['count', 'play', 'end'].includes(m.phase)) t.push(['ENTER', m.pausado ? 'continuar' : 'pausar']);
  if (m.phase !== 'lobby') { if (m.side && !m.only) t.push(['P', 'outra prova']); t.push(['ESC', saindo ? 'de novo para sair' : 'sair']); }
  t.push(['M', 'música'], ['F', 'tela cheia']);
  $('teclas').textContent = '';
  for (const [k, n] of t) { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = k; s.append(b, n); $('teclas').append(s); }
}

// ---------- teclado: vale com o foco em qualquer uma das três janelas ----------
const JOGO = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space', 'KeyJ', 'KeyX'];
const baixas = new Set();
const manda = (type, code, repeat) => pad.contentWindow.dispatchEvent(new pad.contentWindow.KeyboardEvent(type, { code, repeat, cancelable: true }));
function solta() { for (const c of baixas) manda('keyup', c); baixas.clear(); }
const comando = (c) => socket.send(JSON.stringify({ t: 'cmd', c }));

function tecla(e, on) {
  if (!e.isTrusted || !state || e.ctrlKey || e.altKey || e.metaKey) return; // as que eu mesmo repasso não voltam
  if (JOGO.includes(e.code) && (state.phase !== 'lobby' || !on)) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (on) baixas.add(e.code); else baixas.delete(e.code);
    return manda(on ? 'keydown' : 'keyup', e.code, e.repeat);
  }
  if (!on || e.repeat) return;
  const n = e.code.match(/^(?:Digit|Numpad)([1-6])$/); if (n && state.carta && state.carta.opcoes) { e.preventDefault(); return comando('carta:' + (n[1] - 1)); }
  if (!pad.contentDocument.getElementById('vest').hidden && ['Enter', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (e.code === 'Enter' && e.target.matches && e.target.matches('#v-grade button')) e.target.click(); else pad.contentDocument.getElementById('v-ok').click(); return; } // com o vestiário aberto, Enter escolhe ou fecha
  const folha = pad.contentDocument.getElementById('folha'); if (!folha.hidden && (e.code === 'Escape' || (e.code === 'Enter' && !(e.target.matches && e.target.matches('button, select'))))) { e.preventDefault(); e.stopImmediatePropagation(); return pad.contentDocument.getElementById('f-fecha').click(); }
  const campo = state.phase === 'lobby' && !!e.target.matches && e.target.matches('button, select, input');
  if (e.code === 'Enter' || e.code === 'NumpadEnter') {
    if (campo) return; // Enter em cima de um botão aperta aquele botão
    e.preventDefault();
    if (state.phase === 'lobby') comando('start');
    else if (state.phase === 'ready') comando(state.regra && state.regra.forcar ? 'ja' : 'pronto');
    else if (state.phase !== 'champ') comando('pausa');
  } else if (e.code === 'Escape' && state.phase !== 'lobby') {
    if (saindo) { clearTimeout(saindo); saindo = 0; comando('stop'); } else saindo = setTimeout(() => { saindo = 0; teclas(); }, 2500);
    teclas();
  } else if (e.code === 'KeyP' && state.phase !== 'lobby' && state.side && !state.only) comando('skip');
  else if (e.code === 'KeyM') comando('music');
  else if (e.code === 'KeyF') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
}
function escuta(w) {
  w.addEventListener('keydown', (e) => tecla(e, true), true); w.addEventListener('keyup', (e) => tecla(e, false), true);
  w.addEventListener('blur', () => setTimeout(() => { if (!document.hasFocus()) solta(); }, 0)); // trocou de janela: solta tudo
}

escuta(window);
function liga() {
  jogo = tv.contentWindow;
  jogo.localPad = (m) => { if (m.t === 'state') mostra(m); if (socket) socket.give(m); };
  jogo.document.getElementById('r-fim').textContent = 'Leu? Aperta ENTER no teclado ou PRONTO no celular';
  escuta(jogo);
  pad.onload = () => {
    const w = pad.contentWindow; escuta(w);
    // Clicou com o mouse: o botão solta o foco, para o próximo Enter começar a partida.
    const larga = (e) => { const a = w.document.activeElement; if (a && (e.type === 'change' || (e.detail > 0 && a.matches('button')))) a.blur(); };
    w.addEventListener('click', larga); w.addEventListener('change', larga);
  };
  pad.src = padPage;
}
if (tv.contentDocument && tv.contentDocument.readyState === 'complete' && tv.contentWindow.onMessage) liga(); else tv.addEventListener('load', liga, { once: true });
