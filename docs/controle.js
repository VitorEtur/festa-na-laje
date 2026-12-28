'use strict';
const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

// Identidade do aparelho: permite voltar para o mesmo boneco se a conexão cair.
let id = store.get('id');
if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); store.set('id', id); }

let ws = null, wanted = null, state = null, tvOn = true, retry = 0;
$('room').value = (new URLSearchParams(location.search).get('s') || '').slice(0, 4).toUpperCase();
$('name').value = store.get('nome') || '';

const tell = (m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };

$('enter').onsubmit = (e) => {
  e.preventDefault();
  $('err').textContent = '';
  wanted = { code: $('room').value.trim().toUpperCase(), name: $('name').value.trim() };
  store.set('nome', wanted.name);
  if (document.activeElement) document.activeElement.blur();
  const full = document.documentElement.requestFullscreen;
  if (full && matchMedia('(pointer: coarse)').matches) full.call(document.documentElement).catch(() => {});
  connect();
};

function connect() {
  clearTimeout(retry);
  if (ws) { ws.onclose = null; ws.close(); }
  ws = new (window.GameSocket || WebSocket)(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => tell({ t: 'join', id, ...wanted });
  ws.onmessage = (e) => onMessage(JSON.parse(e.data));
  ws.onclose = (e) => {
    if (!wanted) return;
    if (e.code === 4000) return leave('Você abriu o controle em outra aba.');
    if (e.code === 4001) return leave('A sala foi encerrada.');
    $('info').textContent = 'reconectando...';
    if ($('pad').hidden) $('err').textContent = 'Sem conexão. Tentando de novo...';
    retry = setTimeout(connect, 1000);
  };
}
function leave(msg) { wanted = null; $('pad').hidden = true; $('enter').hidden = false; $('err').textContent = msg; if (ws) ws.close(); }

function onMessage(m) {
  if (m.t === 'err') leave(m.msg);
  else if (m.t === 'joined') { tvOn = m.tv; $('enter').hidden = true; $('pad').hidden = false; $('err').textContent = ''; render(); }
  else if (m.t === 'tv') { tvOn = m.on; render(); }
  else if (m.t === 'state') { state = m; render(); }
  else if (m.t === 'buzz') { if (navigator.vibrate) navigator.vibrate(m.ms); }
  else if (m.t === 'pong') $('ms').textContent = Math.round(performance.now() - m.ts) + ' ms';
}

let shownSkin = -1, wasPlaying = false;
function render() {
  if (!tvOn || !state) { $('info').textContent = tvOn ? '' : 'a TV desconectou'; if (!state) { $('lobby').hidden = false; $('play').hidden = true; $('boss').hidden = true; $('wait').textContent = 'Conectando com a TV...'; } return; }
  const lobby = state.phase === 'lobby', c = COLORS[state.skin];
  if (shownSkin !== state.skin) {
    shownSkin = state.skin;
    const s = makeSprite(state.skin), me = $('me');
    me.width = s.width; me.height = s.height; me.getContext('2d').drawImage(s, 0, 0);
    document.body.style.setProperty('--c', c.c); document.body.style.setProperty('--d', c.d);
  }
  $('who').textContent = state.name;
  $('lobby').hidden = !lobby; $('play').hidden = lobby;
  if (wasPlaying && lobby) release();
  wasPlaying = !lobby;
  $('boss').hidden = !state.leader;
  $('wait').textContent = state.leader ? 'Você manda na sala. Quando todo mundo entrar, começa!' : `Você está dentro! Esperando ${state.bossName} começar.`;
  $('bots').textContent = `robôs: ${state.bots}`;
  $('start').disabled = state.count < 2;
  document.body.classList.toggle('dead', state.phase === 'play' && !state.alive);
const coroa = state.game === 'coroa', dead = state.phase === 'play' && !state.alive;
  $('info').textContent = lobby ? '' : dead ? (coroa ? 'já volta!' : 'fora! espera a próxima') : `${coroa ? 'coroas' : 'vitórias'}: ${state.score}`;
  document.body.classList.toggle('king', !!state.crown);
  $('dash').firstElementChild.textContent = state.crown ? 'CORRE PRA BASE!' : state.ammo ? `CHINELO x${state.ammo}` : 'TRANCO';
  $('quit').hidden = lobby || !state.leader;
  if (state.games) {
    const box = $('games'); box.textContent = '';
    for (const [gid, gname] of state.games) {
      const b = document.createElement('button');
      b.textContent = gname; b.setAttribute('aria-pressed', gid === state.game);
      b.onclick = () => tell({ t: 'cmd', c: 'game:' + gid });
      box.append(b);
    }
  }
}
document.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => tell({ t: 'cmd', c: b.dataset.c }); });

// Sair pede um segundo toque para ninguém encerrar a partida sem querer.
let sure = 0;
$('quit').onclick = () => {
  const b = $('quit');
  if (sure) { clearTimeout(sure); sure = 0; tell({ t: 'cmd', c: 'stop' }); }
  else sure = setTimeout(() => { sure = 0; b.textContent = 'sair'; b.className = ''; }, 2500);
  b.textContent = sure ? 'certeza?' : 'sair'; b.className = sure ? 'sure' : '';
};

// ---------- direcional: o centro nasce onde o dedo encosta ----------
const stick = $('stick'), base = $('base'), knob = $('knob'), REACH = 48;
let finger = null, cx = 0, cy = 0, x = 0, y = 0, sentX = 0, sentY = 0, sentAt = 0, timer = 0;

function flush() {
  timer = 0;
  if (x === sentX && y === sentY) return;
  sentX = x; sentY = y; sentAt = performance.now();
  tell({ t: 'in', x, y });
}
function setDir(nx, ny) {
  x = Math.round(nx * 100) / 100; y = Math.round(ny * 100) / 100;
  knob.style.transform = `translate(${x * REACH}px,${y * REACH}px)`;
  const since = performance.now() - sentAt;
  if ((!x && !y) || since > 16) { clearTimeout(timer); flush(); }
  else if (!timer) timer = setTimeout(flush, 16 - since);
}
function release() { finger = null; base.style.left = base.style.top = ''; setDir(0, 0); }

stick.onpointerdown = (e) => {
  if (finger !== null) return;
  finger = e.pointerId; stick.setPointerCapture(finger);
  const r = stick.getBoundingClientRect(); cx = e.clientX; cy = e.clientY;
  base.style.left = cx - r.left + 'px'; base.style.top = cy - r.top + 'px';
};
stick.onpointermove = (e) => {
  if (e.pointerId !== finger) return;
  let dx = (e.clientX - cx) / REACH, dy = (e.clientY - cy) / REACH;
  const l = Math.hypot(dx, dy);
  if (l < .16) return setDir(0, 0);
  if (l > 1) { dx /= l; dy /= l; }
  setDir(dx, dy);
};
stick.onpointerup = stick.onpointercancel = (e) => { if (e.pointerId === finger) release(); };

const dash = $('dash');
const hit = () => { tell({ t: 'btn' }); dash.classList.add('on'); setTimeout(() => dash.classList.remove('on'), 90); };
dash.onpointerdown = hit;
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('touchmove', (e) => { if (!$('pad').hidden) e.preventDefault(); }, { passive: false });

// Teclado, para testar no PC: setas/WASD + espaço.
const keys = {}, K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
function key(e, on) {
  if ($('play').hidden || $('pad').hidden) return;
  if (e.code === 'Space') { if (on && !e.repeat) hit(); e.preventDefault(); return; }
  const k = K[e.code]; if (!k) return;
  keys[k] = on; e.preventDefault();
  const dx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), dy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0), l = Math.hypot(dx, dy) || 1;
  setDir(dx / l, dy / l);
}
addEventListener('keydown', (e) => key(e, true)); addEventListener('keyup', (e) => key(e, false));

setInterval(() => { if (!$('pad').hidden) tell({ t: 'ping', ts: performance.now() }); }, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) release();
  else if (wanted && (!ws || ws.readyState > 1)) connect();
});
