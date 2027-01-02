'use strict';
// Página da TV: sala de espera e tudo que os minigames têm em comum.
// Os jogos vistos de lado (side: true, como o Rei da Laje) cuidam do próprio movimento e desenho.
// Os vistos de cima ficam em jogos/ e definem: start, before, after, bot (e, se quiser, drawUnder, drawOver, onHit, canDash, speed).
const $ = (id) => document.getElementById(id);

// ---------- ajustes do jogo (mexa aqui para mudar a sensação) ----------
const TUNE = {
  speed: 74, grip: 9,            // velocidade andando / quão rápido obedece
  dashSpeed: 235, dashTime: 0.15, dashCooldown: 0.75,
  push: 225, stunTime: 0.34, stunGrip: 1.9,
  radius: 10,
};
const MAX = 6, T = 24;
const game = REI; // já houve mais de um jogo; hoje tudo é prova do Rei da Laje
let COLS = 14, ROWS = 8, OX = 72, OY = 42;
const BOT_NAMES = ['Robson', 'Bitoca', 'Pixela', 'Chipão', 'Megão', 'Lagada', 'Bugado', 'Turbina'];

// ---------- estado ----------
let phase = 'lobby', phaseT = 0, clock = 0; // lobby | ready | count | play | end | champ
let players = [], tiles = [], shake = 0, parts = [], result = null;

// ---------- rede ----------
let ws, room = null;
try { room = JSON.parse(sessionStorage.getItem('sala')); } catch {}
const tell = (m) => { if (ws && ws.readyState === 1) { if (ws.manda) ws.manda(m); else ws.send(JSON.stringify(m)); } };
// Quem joga no teclado (pc.js) está na mesma janela e não passa pela rede.
const contaPara = (p, m) => { const s = JSON.stringify(m); if (p.contei !== s) { p.contei = s; toPhone(p, m); } }; // a tela do celular só vai de novo se mudou
const toPhone = (p, m) => { if (p.id === 'pc') { if (window.localPad) window.localPad(m); } else if (!p.bot) tell({ t: 'to', id: p.id, m }); };

function connect() {
  ws = new (window.GameSocket || WebSocket)(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => {
    // Quem ainda estiver na sala é anunciado de novo pelo servidor.
    for (const p of players) if (!p.bot && p.id !== 'pc') { p.online = false; p.ix = p.iy = 0; }
    tell({ t: 'host', code: room && room.code, key: room && room.key });
  };
  ws.onmessage = (e) => onMessage(typeof e.data === 'string' ? JSON.parse(e.data) : e.data);
  ws.onclose = (e) => {
    $('offline').hidden = false;
    if (e.code === 4000) { $('offline').textContent = 'Essa sala foi aberta em outra tela.'; return; }
    setTimeout(connect, 1500);
  };
}

function onMessage(m) {
  if (m.t === 'room') {
    room = { code: m.code, key: m.key };
    try { sessionStorage.setItem('sala', JSON.stringify(room)); } catch {}
    $('offline').hidden = true;
    const local = /^(localhost|127\.|\[::1\])/.test(location.host);
    const base = m.base || (local && m.lan ? `http://${m.lan}:${m.port}` : location.origin);
    if (m.link) { $('how').textContent = 'Entre com a mesma conta do Claude'; drawQr(m.link); return; }
    $('code').textContent = m.code;
    drawQr(`${base}/j?s=${m.code}`);
    setTimeout(() => { if (phase === 'lobby') dropOffline(); }, 500);
    return;
  }
  if (m.t === 'join') return playerJoin(m);
  const p = players.find((q) => q.id === m.id);
  if (!p) return;
  if (m.t === 'leave') { p.hold = false; p.jn = 0; p.online = false; p.ix = p.iy = 0; if (phase === 'lobby') dropOffline(); else if (pausado) refresh(); }
  else if (m.t === 'in') {
    let x = Number(m.x) || 0, y = Number(m.y) || 0;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    p.ix = phase === 'play' && MALUCA.vale('trocado', p) ? -x : x; p.iy = y;
    // jn conta os toques no pulo; j diz se o dedo ainda está no botão (segurar pula mais alto).
    if (m.jn && m.jn !== p.jn && !pausado && phase === 'play' && (p.alive || FANTASMA.e(p))) game.press(p);
    p.jn = m.jn; p.hold = !!m.j;
    if (game.mode && game.mode.seta && !pausado && phase === 'play' && p.alive) game.mode.seta(p); // toque curto também conta
  }
  else if (m.t === 'btn') { if (phase === 'play' && !pausado && (p.alive || FANTASMA.e(p))) p.wantDash = 0.12; }
  else if (m.t === 'ping') { toPhone(p, { t: 'pong', ts: m.ts }); if (m.r >= 0) p.lag = (p.lag || 0) * .6 + Math.min(300, m.r) / 2000 * .4; } // lag: demora do celular até aqui, em segundos
  else if (m.t === 'cmd' && typeof m.c === 'string' && m.c.startsWith('visual:')) dressUp(p, m.c);
  else if (m.t === 'cmd' && typeof m.c === 'string' && m.c.startsWith('novo:')) novidade(p, m.c.slice(5));
  else if (m.t === 'cmd' && m.c === 'pronto') { if (phase === 'ready') { p.pronto = true; sfx('join'); refresh(); } }
  else if (m.t === 'cmd' && typeof m.c === 'string' && m.c.startsWith('carta:')) { if (p === MALUCA.quem) MALUCA.escolhe(Number(m.c.slice(6))); }
  else if (m.t === 'cmd' && typeof m.c === 'string' && m.c.startsWith('aposta:')) APOSTA.faz(p, Number(m.c.slice(7)));
  else if (m.t === 'cmd' && m.c === 'sai') tira(p);
  else if (m.t === 'cmd' && p === leader()) { if (typeof m.c === 'string' && m.c.startsWith('expulsa:')) expulsa(p, Number(m.c.slice(8))); else command(m.c); }
}
// ---------- sair e expulsar ----------
const expulsos = new Map(), CASTIGO = 5; // id do aparelho -> até quando fica de fora (minutos de castigo)
function tira(p) {
  p.hold = false; p.jn = 0; p.online = false; p.ix = p.iy = 0;
  if (phase !== 'lobby') return refresh(); // no meio da partida, a prova dá conta de quem saiu
  players = players.filter((q) => q !== p); dropOffline();
}
function expulsa(chefe, num) {
  const p = players.find((q) => q.num === num);
  if (!p || p === chefe || p.id === 'pc') return;
  if (p.bot) { if (phase === 'lobby') tira(p); return; }
  expulsos.set(p.id, Date.now() + CASTIGO * 60e3);
  tell({ t: 'fora', id: p.id, msg: 'Quem manda na sala tirou você do jogo.' }); tira(p);
}

const leader = () => players.find((p) => !p.bot && p.online);

function freeSlot() {
  for (let i = 0; i < COLORS.length; i++) if (!players.some((p) => p.skin === i)) return i;
  return -1;
}
let numeros = 0;
function newPlayer(id, name, bot) {
  const skin = freeSlot();
  if (skin < 0 || players.length >= MAX) return null;
  const livres = FANTASIAS.map((_, i) => i).filter((i) => !players.some((q) => q.fant % ELA === i) && (bot || !FANTASIAS[i].trava)); // gente nova começa com um dos liberados; robô usa qualquer um
  const p = { id, num: ++numeros, name, bot, skin, fant: livres[Math.random() * livres.length | 0] + (Math.random() < .5 ? ELA : 0), online: true, score: 0, alive: false, x: 0, y: 0, vx: 0, vy: 0, ix: 0, iy: 0,
    fx: 0, fy: 1, dash: 0, cool: 0, stun: 0, fall: 0, wantDash: 0, hitBy: null, hitT: 0, think: 0, safe: 0, ammo: 0, jn: 0 };
  players.push(p);
  return p;
}
function playerJoin(m) {
  const ate = expulsos.get(m.id);
  if (ate > Date.now()) return tell({ t: 'fora', id: m.id, msg: `Você foi tirado desta sala. Tente de novo em ${Math.ceil((ate - Date.now()) / 60e3)} min.` });
  let p = players.find((q) => q.id === m.id);
  if (p) { p.online = true; p.contei = ''; p.name = m.name; for (const e of p.feitos || []) toPhone(p, { t: 'feito', e }); } // caiu e voltou: recebe o que perdeu
  else {
    if (players.length >= MAX) {
      const b = players.find((q) => q.bot && !(q.alive && phase !== 'lobby')) || players.find((q) => q.bot) || players.find((q) => !q.online);
      if (b) players.splice(players.indexOf(b), 1);
    }
    p = newPlayer(m.id, m.name, false);
    if (!p) return;
    sfx('join');
  }
  refresh();
}
// 'visual:<fantasia>:<cor>'. Fantasia com ELA somado é a versão feminina. A fantasia pode repetir; a cor não, porque é ela que separa os jogadores.
function dressUp(p, c) {
  const [f, k] = c.split(':').slice(1).map(Number);
  if (fantasia(f)) p.fant = f;
  if (COLORS[k] && !players.some((q) => q !== p && q.skin === k)) p.skin = k;
  refresh();
}
// ---------- progresso: a TV conta o que cada um fez; quem guarda é o celular (progresso.js) ----------
const SESSAO = Math.random().toString(36).slice(2, 10); let feitoN = 0;
function feito(p, e) {
  if (p.bot) return;
  e.n = SESSAO + (++feitoN); (p.feitos = p.feitos || []).push(e); if (p.feitos.length > 60) p.feitos.shift();
  toPhone(p, { t: 'feito', e });
}
const novidades = [];
function novidade(p, id) {
  const i = FANTASIAS.findIndex((F) => F.id === id && F.trava);
  if (i < 0 || (p.anunciou = p.anunciou || new Set()).has(id)) return;
  p.anunciou.add(id); novidades.push([p.name, i + (p.fant >= ELA ? ELA : 0), p.skin]); if (novidades.length === 1) mostraNovidade();
}
function mostraNovidade() {
  const box = $('novo'), [nome, i, cor] = novidades[0], b = document.createElement('b'), t = document.createElement('div');
  b.textContent = fantasia(i).nome; t.append(`${nome} desbloqueou`, b); box.textContent = ''; box.append(corpo(i, cor), t); box.hidden = false; sfx('win');
  setTimeout(() => { box.hidden = true; novidades.shift(); if (novidades.length) setTimeout(mostraNovidade, 250); }, 3800);
}
function dropOffline() { players = players.filter((p) => p.bot || p.online); refresh(); }

// ---------- pausa ----------
let pausado = false, volta = 0; // volta: contagem para retomar, dá tempo de pegar o controle
function pausar(on) { pausado = on; volta = 0; MUSICA.quieta = on; $('pausa').hidden = !on; }
function textoPausa() {
  const b = leader(), t = volta > 0 ? String(Math.ceil(volta)) : 'PAUSADO', s = volta > 0 ? 'Prepara!' : b ? `${b.name}, aperta ${b.id === 'pc' ? 'ENTER' : 'CONTINUAR no celular'}` : '';
  if ($('p-titulo').textContent !== t) $('p-titulo').textContent = t; if ($('p-dica').textContent !== s) $('p-dica').textContent = s;
}
function command(c) {
  if (c === 'pausa') {
    if (pausado) { if (!volta) volta = 2; } else if (['count', 'play', 'end'].includes(phase)) { pausar(true); sfx('tick'); }
    return refresh();
  }
  if (c === 'ja') { if (phase === 'ready') setPhase('count'); return; } // o líder não quer mais esperar
  if (c === 'skip' && phase !== 'lobby' && phase !== 'champ' && !game.only) { game.series = null; return startRound(); }
  if (c === 'music') { MUSICA.escolhe(MUSICA.on ? 'nada' : MUSICA.antes, phase); return refresh(); } // tecla M no PC
  if (typeof c === 'string' && c.startsWith('musica:')) { MUSICA.escolhe(c.slice(7), phase); return refresh(); }
  if (c === 'stop' && phase !== 'lobby') return toLobby();
  if (phase !== 'lobby') return;
  if (c === 'bot+' && players.length < MAX) {
    newPlayer('bot' + Math.random(), BOT_NAMES.find((n) => !players.some((p) => p.name === n)), true);
  } else if (c === 'bot-') {
    const i = players.map((p) => p.bot).lastIndexOf(true);
    if (i >= 0) players.splice(i, 1);
  } else if (typeof c === 'string' && c.startsWith('fora:')) {
    const k = c.slice(5), f = REI.fora;
    if (f.has(k)) f.delete(k); else if (PROVAS.some((q) => q.id === k)) { f.add(k); if (!REI.valem().length) f.delete(k); } // sobra sempre uma
    try { localStorage.setItem('fora', JSON.stringify([...f])); } catch {}
  } else if (c === 'todas') {
    REI.fora.clear(); try { localStorage.setItem('fora', '[]'); } catch {}
  } else if (typeof c === 'string' && c.startsWith('extra:')) {
    EXTRAS.troca(c.slice(6));
  } else if (c === 'zera') {
    RESENHA.zera(); // zera o placar guardado nesta TV
  } else if (c === 'rounds') {
    REI.rounds = REI.rounds % 3 + 1;
  } else if (c === 'modo:coroa' || c === 'modo:todas' || c === 'modo:maluca' || c === 'modo:duplas') {
    REI.modo = c.slice(5); REI.only = null; if (!REI.valem().length) REI.fora.clear(); // só tinha prova de dupla ligada
  } else if (c === 'modo:uma') {
    REI.only = REI.only || PROVAS[0].id;
  } else if (typeof c === 'string' && c.startsWith('prova:')) {
    const m = PROVAS.find((q) => c === 'prova:' + q.id); REI.only = m ? m.id : null;
  } else if (c === 'start' && players.length >= 2) {
    for (const p of players) { p.score = 0; p.est = {}; p.par = null; p.premio = false; }
    leu = '';
    startRound();
    return;
  }
  refresh();
}

// Atualiza placar, sala de espera e tela de cada celular.
function refresh() {
  const boss = leader();
  if (pausado && !boss) pausar(false); // não sobrou ninguém para continuar
  $('lobby').hidden = phase !== 'lobby';
  $('score').hidden = phase === 'lobby';
  $('regra').hidden = phase !== 'ready'; $('roleta').hidden = phase !== 'roleta'; $('cartas').hidden = phase !== 'carta'; $('premios').hidden = phase !== 'premios';
  $('stage').classList.toggle('side', phase !== 'lobby');
  $('clock').hidden = phase === 'lobby' || !(game.mode && game.mode.clock);
  const sc = $('score'), emDupla = game.duplas() || !!(game.mode && game.mode.dupla);
  while (sc.children.length > players.length) sc.lastChild.remove();
  while (sc.children.length < players.length) sc.append(document.createElement('div'));
  for (const [i, p] of players.entries()) {
    // Só refaz o cartão de quem mudou: redesenhar rosto e coroa dos 6 a cada chinelada travava a TV.
    const d = sc.children[i], k = `${p.num}/${p.name}/${p.fant}/${p.skin}/${game.hudChave(p)}/${emDupla ? p.time : ''}`;
    if (d.dataset.k !== k) {
      const cara = document.createElement('div'), nome = document.createElement('p'), quem = document.createElement('span'), nota = document.createElement('b');
      cara.append(rosto(p.fant, p.skin), game.hud(p)); quem.textContent = p.name; quem.style.color = COLORS[p.skin].c; nome.append(quem, nota);
      d.style.borderColor = emDupla && DUPLA.cores[p.time] ? DUPLA.cores[p.time][0] : ''; d.dataset.k = k; d.replaceChildren(cara, nome);
    }
    p.nota = d.lastChild.lastChild; if (p.nota.textContent !== (p.note || '')) p.nota.textContent = p.note || '';
    const fica = p.alive || phase !== 'play' ? '' : 'out'; if (d.className !== fica) d.className = fica;
    if (p.bot) continue;
    contaPara(p, { t: 'state', phase, skin: p.skin, fant: p.fant, cores: phase === 'lobby' ? players.filter((q) => q !== p).map((q) => q.skin) : undefined, name: p.name, alive: p.alive || FANTASMA.e(p), aposta: APOSTA.ui(p), score: p.score,
      turma: p === boss ? players.filter((q) => q !== p && (q.bot ? phase === 'lobby' : q.online && q.id !== 'pc')).map((q) => [q.num, q.name, q.fant, q.skin]) : undefined,
      leader: p === boss, bossName: boss ? boss.name : '', count: players.length, bots: players.filter((q) => q.bot).length,
      musica: p === boss ? MUSICA.escolha : undefined, musicas: p === boss && (phase === 'lobby' || pausado) ? MUSICA.lista() : undefined, game: game.id, ammo: p.ammo, pausado: pausado ? (volta ? 2 : 1) : 0, modo: REI.only ? 'uma' : REI.modo,
      provas: p === boss && phase === 'lobby' ? PROVAS.filter((q) => REI.only || REI.duplas() || !q.dupla).map((q) => [q.id, q.name]) : undefined, fora: p === boss && phase === 'lobby' ? [...REI.fora].filter((k) => REI.duplas() || !PROVAS.find((q) => q.id === k).dupla) : undefined, regra: phase === 'ready' ? REGRA.ui(p, boss) : undefined, carta: phase === 'carta' || phase === 'roleta' ? MALUCA.ui(p) : undefined, only: REI.only || '', extras: p === boss && phase === 'lobby' ? EXTRAS.ui() : undefined, temPlacar: p === boss && Object.keys(RESENHA.d.c).length > 0, rounds: REI.rounds, ...game.ui(p) });
  }
  $('hint').textContent = !boss ? 'Esperando a galera entrar...'
    : players.length < 2 ? `${boss.name}, chama alguém ou põe um robô` : `${game.only ? PROVAS.find((q) => q.id === game.only).name : game.todas() ? `Todas as provas (${game.disponiveis().length})` : game.modo === 'maluca' ? 'Fase Maluca' : game.modo === 'duplas' ? 'Duplas' : game.name}: ${boss.name}, aperta ${boss.id === 'pc' ? 'ENTER' : 'COMEÇAR no celular'}`;
}

function drawQr(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(), cv = $('qr'), s = 6, pad = 3;
  cv.width = cv.height = (n + pad * 2) * s;
  const g = cv.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#1d1430';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + pad) * s, (y + pad) * s, s, s);
}

// ---------- rodada ----------
function buildArena(cols, rows, ox, oy) {
  COLS = cols; ROWS = rows; OX = ox; OY = oy; tiles = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) tiles.push({ c, r, s: 0, t: 0, y: 0 }); // s: 0 firme, 1 avisando, 2 caindo, 3 já era
}
const tileAt = (x, y) => {
  const c = Math.floor((x - OX) / T), r = Math.floor((y - OY) / T);
  return c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : tiles[r * COLS + c];
};
const solid = (x, y) => { const t = tileAt(x, y); return !!t && t.s < 2; };

let leu = '';
function startRound() {
  MUSICA.quieta = pausado; players = players.filter((p) => p.bot || p.online);
  if (players.length < 2 || !leader()) return toLobby();
  if (game.acabou()) return;
  parts = []; result = null;
  for (const p of players) { resetBody(p); p.note = ''; }
  $('clock').textContent = '';
  game.start();
  setCanvas(true); // depois do start: a prova escolhe a largura da tela
  $('feed').textContent = '';
  if (ROLETA.precisa()) { ROLETA.comeca(); return setPhase('roleta'); }
  depoisDaRoleta();
}
function depoisDaRoleta() {
  if (phase !== 'carta' && MALUCA.on() && REI.nova) { MALUCA.comeca(); MALUCA.monta(); return setPhase('carta'); }
  // A regra só aparece quando a prova muda.
  const key = REGRA.atual().id;
  if (key === leu) return setPhase('count');
  leu = key; REGRA.start(); setPhase('ready');
}
function setCanvas(playing) {
  const w = playing ? game.W : 480, h = w * 9 / 16;
  const k = playing && game.mode.fina ? RUA.E : 1; // prova de desenho liso: mais pontos na tela, mesmas medidas no jogo
  if (cv.width !== w * k) { cv.width = w * k; cv.height = h * k; g.scale(k, k); }
  cv.classList.toggle('fina', !!(playing && game.mode.fina));
  g.imageSmoothingEnabled = false;
}
function resetBody(p) { Object.assign(p, { alive: true, vx: 0, vy: 0, dash: 0, cool: 0, stun: 0, fall: 0, wantDash: 0, hitBy: null, hitT: 0, safe: 0, ammo: 0 }); }
const say = (t) => { $('feed').textContent = t; };
const nearest = (p) => players.filter((q) => q !== p && q.alive).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
function setPhase(ph) {
  if (pausado) pausar(false);
  if (ph === 'count' || ph === 'lobby' || ph === 'ready' || ph === 'champ') MUSICA.fase(ph, ph === 'count'); else if (ph === 'roleta') MUSICA.fase('ready');
  MUSICA.fast = false; MUSICA.quieta = false; // o Parou o Baile cala a música no meio da prova
  phase = ph; phaseT = 0; lastBig = null; refresh(); }
function toLobby() { MUSICA.quieta = pausado; REPLAY.limpa(); players = players.filter((p) => (p.bot || p.online) && !p.reserva); for (const p of players) p.alive = false; $('feed').textContent = ''; phase = 'lobby'; LAJE.troca(); game.playing = false; setCanvas(); setPhase('lobby'); }

function champion(p) {
  if (REPLAY.tem()) return REPLAY.comeca(p); // antes da coroa, o lance de novo
  RESENHA.venceu(game.reis || [p]);
  for (const q of players) feito(q, { k: 'fim', jogo: game.id, venceu: q === p || !!(game.reis && game.reis.includes(q)) });
  result = p; setPhase('champ'); sfx('champ');
  toPhone(p, { t: 'buzz', ms: [120, 60, 120, 60, 300] });
}

function step(dt) {
  if (pausado) { if (volta > 0 && (volta -= dt) <= 0) { pausar(false); refresh(); } if (pausado) textoPausa(); return; }
  if (phase === 'play' && phaseT > 35) MUSICA.fast = true; // aperta o ritmo no fim
  clock += dt; phaseT += dt;
  shake = Math.max(0, shake - dt * 14);
  if (phase === 'lobby') return LAJE.step(dt);
  if (phase === 'replay') { if (REPLAY.step()) REPLAY.fim ? REPLAY.fim() : champion(REPLAY.de); return; }
  if (phase === 'premios') { if (phaseT > PREMIOS.DURA) toLobby(); return; }
  if (phase === 'roleta') { if (ROLETA.step()) depoisDaRoleta(); return; }
  if (phase === 'carta') { if (MALUCA.step()) depoisDaRoleta(); return; }
  if (phase === 'ready') { if (REGRA.step()) setPhase('count'); return; }
  if (phase === 'count' && phaseT > (game.countTime || 2.7)) { setPhase('play'); sfx('go'); }
  if (phase === 'end' && phaseT > (game.endTime || 2.8)) return startRound();
  if (phase === 'champ') {
    if (Math.random() < 0.4) confetti();
    if (phaseT > 7) return PREMIOS.comeca();
  }
  game.step(dt); stepParts(dt);
}
function stepTiles(dt) {
  for (const t of tiles) {
    if (t.s === 1 && (t.t -= dt) <= 0) { t.s = 2; t.t = 0; }
    else if (t.s === 2) { t.t += dt; t.y = 260 * t.t * t.t; if (t.t > 0.75) t.s = 3; }
  }
}
function stepParts(dt) {
  for (const q of parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; q.life -= dt; }
  parts = parts.filter((q) => q.life > 0);
}

function movePlayer(p, dt) {
  if (p.fall) { p.fall += dt; p.x += p.vx * dt * 0.5; p.y += p.vy * dt * 0.5; return; }
  if (!p.alive) return;
  if (p.bot && (p.think -= dt) <= 0) { p.think = 0.09 + Math.random() * 0.12; game.mode.bot(game, p); }
  p.cool -= dt; p.stun -= dt; p.dash -= dt; p.hitT -= dt; p.wantDash -= dt; p.safe -= dt;
  const l = Math.hypot(p.ix, p.iy);
  if (l > 0.2) { p.fx = p.ix / l; p.fy = p.iy / l; }
  if (phase === 'count') return;
  if (p.wantDash > 0 && p.cool <= 0 && p.stun <= 0) {
    p.safe = 0; p.dash = TUNE.dashTime; p.cool = TUNE.dashCooldown; p.wantDash = 0;
    p.vx = p.fx * TUNE.dashSpeed; p.vy = p.fy * TUNE.dashSpeed;
    puff(p.x, p.y + 4, 5, '#fff3df'); sfx('dash');
  }
  if (p.dash <= 0) {
    const k = Math.min(1, (p.stun > 0 ? TUNE.stunGrip : TUNE.grip) * dt);
    p.vx += (p.ix * TUNE.speed - p.vx) * k; p.vy += (p.iy * TUNE.speed - p.vy) * k;
  }
  p.x += p.vx * dt; p.y += p.vy * dt;
}

function collide() {
  const live = players.filter((p) => p.alive && !p.fall && p.safe <= 0), R = TUNE.radius * 2;
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j];
    let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d >= R) continue;
    if (d < 0.01) { dx = 1; dy = 0; d = 1; }
    const nx = dx / d, ny = dy / d, o = Math.max(0, R - d) / 2;
    a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o;
    const ad = a.dash > 0, bd = b.dash > 0;
    if (ad || bd) { if (ad) shove(a, b, nx, ny); if (bd) shove(b, a, -nx, -ny); if (!ad) b.vx *= .2, b.vy *= .2; if (!bd) a.vx *= .2, a.vy *= .2; a.dash = b.dash = 0; }
  }
}
function shove(by, to, nx, ny) {
  to.vx = nx * TUNE.push; to.vy = ny * TUNE.push;
  to.stun = TUNE.stunTime; to.hitBy = by; to.hitT = 2.2;
  shake = 3; puff(to.x - nx * 6, to.y - ny * 6, 9, '#ffd23f'); sfx('hit');
  toPhone(to, { t: 'buzz', ms: 90 }); toPhone(by, { t: 'buzz', ms: 30 });
}

// ---------- efeitos ----------
function puff(x, y, n, color) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 20 + Math.random() * 60; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 0, life: .2 + Math.random() * .25, color }); }
}
function confetti() {
  parts.push({ x: Math.random() * 480, y: -4, vx: (Math.random() - .5) * 30, vy: 50 + Math.random() * 40, g: 20, life: 3, color: COLORS[Math.floor(Math.random() * 8)].c });
}

let audio = null;
// Botão HOME da TV: o navegador some, mas a página continua viva. Sem tela, o som para e a partida pausa.
let fora = false;
function saiu(on) {
  if (fora === on) return;
  fora = on;
  if (audio) (on ? audio.suspend() : audio.resume()).catch(() => {});
}
const olhaTela = () => {
  if (document.hidden) { if (!pausado && ['count', 'play', 'end'].includes(phase)) { pausar(true); refresh(); } saiu(true); } else { last = performance.now(); saiu(false); }
};
document.addEventListener('visibilitychange', olhaTela); addEventListener('pageshow', olhaTela);
addEventListener('pagehide', () => saiu(true)); document.addEventListener('freeze', () => saiu(true));
// Há navegador de TV que não avisa que saiu da tela. Aí a pista é outra: ele para de pedir quadros novos.
setInterval(() => { if (!fora && performance.now() - last > 1500) saiu(true); }, 500);
const wake = () => { if (fora) return; try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} };
addEventListener('keydown', wake); addEventListener('pointerdown', wake); wake();
function tone(f0, f1, len, type, vol, at) {
  const t = audio.currentTime + (at || 0), o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
}
function sfx(n) {
  if (!audio || audio.state !== 'running') return;
  if (n === 'join') { tone(520, 520, .07, 'square', .06); tone(780, 780, .1, 'square', .06, .07); }
  if (n === 'roda') tone(620, 560, .035, 'square', .05);
  if (n.startsWith('seta')) { const f = { l: 392, d: 330, u: 659, r: 523 }[n[4]]; tone(f, f, .16, 'square', .08); }
  if (n === 'conta') tone(330, 330, .22, 'triangle', .09); if (n === 'conta1') tone(440, 440, .3, 'triangle', .09);
  if (n === 'tick') tone(440, 440, .09, 'square', .07);
  if (n === 'go') tone(880, 880, .3, 'square', .07);
  if (n === 'dash') tone(300, 720, .1, 'triangle', .1);
  if (n === 'hit') { tone(220, 60, .16, 'square', .13); tone(900, 200, .06, 'sawtooth', .06); }
  if (n === 'crack') tone(130, 70, .06, 'square', .035);
  if (n === 'fall') tone(700, 90, .55, 'square', .06);
  if (n === 'crown') { tone(660, 990, .1, 'square', .07); tone(990, 1320, .16, 'square', .07, .1); }
  if (n === 'jump') tone(260, 520, .1, 'square', .035);
  if (n === 'boing') tone(180, 760, .2, 'triangle', .12);
  if (n === 'stomp') tone(480, 120, .1, 'square', .09);
  if (n === 'coin') { tone(990, 990, .05, 'square', .05); tone(1320, 1320, .1, 'square', .05, .05); }
  if (n === 'boom') { tone(160, 30, .35, 'sawtooth', .14); tone(90, 25, .4, 'square', .1); }
  if (n === 'throw') tone(900, 380, .12, 'triangle', .1);
  if (n === 'win') [523, 659, 784].forEach((f, i) => tone(f, f, .13, 'square', .07, i * .11));
  if (n === 'champ') [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, f, .16, 'square', .07, i * .13));
}

// ---------- desenho ----------
const cv = $('game'), g = cv.getContext('2d', { alpha: false });
g.imageSmoothingEnabled = false;
// Quadro certo do boneco: lado para onde olha e passo da corrida.
const spriteOf = (p, passo = 0) => makeSprite(p.fant, p.skin, p.fx < 0, passo);
// Desenha antes, um por quadro, as poses que a partida vai usar. Sem isso a primeira corrida de cada um engasga.
function aquece() {
  for (const p of players) for (const passo of [0, 1, 2]) for (const vira of [false, true]) {
    const k = `${p.fant}/${p.skin}/${passo}/${vira}`; if (aquecidos.has(k)) continue;
    aquecidos.add(k); makeSprite(p.fant, p.skin, vira, passo); return;
  }
  for (const [w, h] of [[384, 216], [480, 270]]) if (!REI.ceus || !REI.ceus[w]) return REI.artDe(w, h);
}
const aquecidos = new Set();
const passoOf = (p) => 1 + Math.floor(clock * 9 + p.skin * .37) % 2;

// Bairro visto de cima, no fim da tarde.
const sky = document.createElement('canvas'); sky.width = 480; sky.height = 270;
(() => {
  const s = sky.getContext('2d'), roofs = ['#4a2f5e', '#553565', '#3f2a57', '#5f3a62', '#47305a'];
  s.fillStyle = '#2a1c42'; s.fillRect(0, 0, 480, 270);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = -6; y < 270; y += 34) for (let x = -10 - rnd() * 20; x < 480;) {
    const w = 26 + Math.floor(rnd() * 26), h = 24 + Math.floor(rnd() * 6);
    x = Math.floor(x);
    s.fillStyle = '#22163a'; s.fillRect(x + 2, y + 3, w, h);
    s.fillStyle = roofs[Math.floor(rnd() * 5)]; s.fillRect(x, y, w, h);
    s.fillStyle = 'rgba(255,255,255,.05)'; s.fillRect(x, y, w, 2);
    const k = rnd();
    if (k < .3) { s.fillStyle = '#35568c'; s.fillRect(x + 6, y + 7, 9, 9); s.fillStyle = '#4b74ad'; s.fillRect(x + 7, y + 8, 5, 4); }
    else if (k < .55) { s.fillStyle = '#d99a4e'; s.fillRect(x + w - 10, y + h - 9, 4, 4); }
    else if (k < .75) { s.fillStyle = 'rgba(0,0,0,.14)'; for (let i = 4; i < h; i += 4) s.fillRect(x, y + i, w, 1); }
    x += w + 4 + rnd() * 5;
  }
})();

// Blocos: piso de caquinho.
const tileArt = [0, 1, 2, 3].map((v) => {
  const c = document.createElement('canvas'); c.width = T; c.height = T;
  const s = c.getContext('2d'), reds = ['#b9533f', '#b04c3a', '#c05a44', '#a94737', '#c98a4c', '#8a3a35'];
  s.fillStyle = '#cf7f5f'; s.fillRect(0, 0, T, T);
  let seed = 91 + v * 577; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < T; y += 6) for (let x = 0; x < T; x += 6) {
    const k = rnd(); s.fillStyle = reds[k > .93 ? 5 : k > .84 ? 4 : Math.floor(rnd() * 4)];
    const cut = Math.floor(rnd() * 3);
    s.fillRect(x, y + (cut === 1 ? 1 : 0), 5, cut === 1 ? 4 : 5);
    if (cut === 2) { s.fillStyle = '#cf7f5f'; s.fillRect(x + 4, y, 1, 2); }
  }
  return c;
});

function draw() {
  if (phase === 'roleta') ROLETA.pinta(); else if (phase === 'carta') MALUCA.pinta(); else if (phase === 'premios') ; else if (phase === 'replay') REPLAY.pinta(); // tapam a tela toda: não precisa desenhar o jogo atrás
  else { if (phase === 'ready') REGRA.draw(); if (phase === 'lobby') LAJE.draw(); else game.draw(); REPLAY.grava(); }
  MALUCA.tela();
  drawTags(); drawBig();
}
// Laje vista de cima, com quem estiver nela.
function pintaArena() {
  g.drawImage(sky, 0, 0);
  g.save();
  if (shake > 0) g.translate(Math.round((Math.random() - .5) * shake), Math.round((Math.random() - .5) * shake));
  const falling = players.filter((p) => p.fall && p.fall < .8);
  falling.forEach(drawPlayer);
  for (const t of tiles) {
    if (t.s === 3) continue;
    const x = OX + t.c * T, y = OY + t.r * T;
    if (t.s === 2) {
      const k = 1 - t.t / .75, w = Math.max(1, Math.round(T * k)), o = (T - w) >> 1;
      g.globalAlpha = k; g.drawImage(tileArt[(t.c * 3 + t.r * 5) % 4], x + o, y + o + Math.round(t.y * .15), w, w); g.globalAlpha = 1;
      continue;
    }
    g.fillStyle = '#6b2b2f'; g.fillRect(x, y + T, T, 6); // espessura; o bloco de baixo cobre
  }
  for (const t of tiles) {
    if (t.s > 1) continue;
    const j = t.s === 1 ? Math.round(Math.sin(clock * 50 + t.c)) : 0, x = OX + t.c * T + j, y = OY + t.r * T;
    g.drawImage(tileArt[(t.c * 3 + t.r * 5) % 4], x, y);
    if (t.s === 1 && Math.floor(t.t * 9) % 2) { g.fillStyle = 'rgba(255,243,223,.6)'; g.fillRect(x, y, T, T); }
  }
  players.filter((p) => p.alive).sort((a, b) => a.y - b.y).forEach(drawPlayer);
  for (const q of parts) { g.fillStyle = q.color; g.fillRect(Math.round(q.x), Math.round(q.y), 2, 2); }
  g.restore();
}

// Bolha de quem acabou de chegar e ainda não pode levar golpe. Ela vai sumindo quando a proteção acaba.
const bolhas = new Map();
function bolha(g, x, y, p, k = 1) {
  let im = bolhas.get(p.skin);
  if (!im) {
    im = document.createElement('canvas'); im.width = im.height = 32; const s = im.getContext('2d');
    for (let b = 0; b < 32; b++) for (let a = 0; a < 32; a++) {
      const d = Math.hypot(a - 15.5, b - 15.5); if (d > 15.5) continue;
      s.globalAlpha = d > 14.5 ? .95 : d > 13.5 ? .4 : .14; s.fillStyle = d > 14.5 ? '#ffffff' : COLORS[p.skin].c; s.fillRect(a, b, 1, 1);
    }
    s.globalAlpha = .9; s.fillStyle = '#ffffff'; for (const [a, b, w, h] of [[7, 7, 4, 1], [6, 8, 2, 3], [12, 6, 2, 1]]) s.fillRect(a, b, w, h);
    bolhas.set(p.skin, im);
  }
  g.save(); g.globalAlpha = Math.min(1, p.safe / .5); g.drawImage(im, Math.round(x) - 16 * k, Math.round(y) - 16 * k, 32 * k, 32 * k); g.restore();
}

function drawPlayer(p) {
  const moving = !p.fall && Math.hypot(p.vx, p.vy) > 15, im = spriteOf(p, moving ? passoOf(p) : 0), x = Math.round(p.x), y = Math.round(p.y);
  if (p.fall) {
    const k = Math.max(.1, 1 - p.fall / .8), w = Math.round(68 * k), h = Math.round(62 * k);
    g.drawImage(im, x - (w >> 1), y - Math.round(h * .7) + Math.round(p.fall * 20), w, h);
    return;
  }
  g.fillStyle = 'rgba(29,20,48,.35)'; g.fillRect(x - 13, y + 8, 26, 4);
  const hop = moving ? Math.abs(Math.round(Math.sin(clock * 16 + p.skin) * 2)) : 0;
  // Setinha mostrando para onde o tranco vai.
  if (p.cool <= 0) { g.fillStyle = COLORS[p.skin].c; g.fillRect(Math.round(x + p.fx * 21) - 2, Math.round(y + p.fy * 21) - 2, 4, 4); }
  if (p.dash > 0) { g.globalAlpha = .4; g.drawImage(im, x - 34 - Math.round(p.fx * 11), y - 48 - Math.round(p.fy * 11), 68, 62); g.globalAlpha = 1; }
  const sq = p.stun > 0 ? 2 : 0;
  g.drawImage(im, x - 34 - sq, y - 48 - hop + sq, 68 + sq * 2, 62 - sq);
  if (p.safe > 0) bolha(g, x, y - 13, p, 2);
}

const tagEls = new Map();
function drawTags() {
  for (const [p, el] of tagEls) if (!players.includes(p)) { el.remove(); tagEls.delete(p); }
  const u = cv.clientWidth / cv.width;
  for (const p of players) {
    let el = tagEls.get(p);
    if (!el) { el = document.createElement('div'); el.append(document.createElement('span')); $('tags').append(el); tagEls.set(p, el); }
    const sala = phase === 'lobby' && LAJE.nome(p), show = !!sala; // na partida, nome e pontos ficam no placar de cima
    if (p.nota && p.nota.textContent !== (p.note || '')) p.nota.textContent = p.note || '';
    if (el.hidden === show) el.hidden = !show;
    if (!show) continue;
    const cor = sala ? COLORS[p.skin].c : ''; if (el.dataset.cor !== cor) { el.dataset.cor = cor; el.style.color = cor; el.className = sala ? 'sala' : ''; }
    if (el.firstChild.textContent !== p.name) el.firstChild.textContent = p.name;
    el.style.transform = `translate(${(sala[0] * u).toFixed(1)}px,${(sala[1] * u).toFixed(1)}px)`;
  }
}

let lastBig = null;
function drawBig() {
  let a = '', b = '';
  if (phase === 'count') { a = game.name; b = game.tip; }
  else if (phase === 'play' && phaseT < .7) a = 'VALENDO!';
  else if (phase === 'end') { a = result ? result.name : 'EMPATE'; b = result ? 'levou a rodada' : 'todo mundo caiu junto'; }
  else if (phase === 'champ') { a = result.name; b = 'MANDA NA LAJE!'; }
  if (game.big && phase !== 'lobby' && phase !== 'replay') { const t = game.big(); if (t[0]) [a, b] = t; }
  const n = phase === 'count' ? Math.max(1, 3 - Math.floor(phaseT / (game.countTime || 2.7) * 3)) : 0, key = a + '|' + b + n; $('conta').hidden = !n;
  if (key === lastBig) return;
  if (n) { sfx(n > 1 ? 'conta' : 'conta1'); const c = $('conta-n'); c.textContent = n; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; }
  lastBig = key;
  const el = $('big'); el.textContent = a;
  el.style.color = result && (phase === 'end' || phase === 'champ') ? COLORS[result.skin].c : '';
  if (b) { const s = document.createElement('small'); s.textContent = b; s.style.color = '#fff3df'; el.append(s); }
}

// ---------- loop ----------
const STEP = 1 / 60;
let last = performance.now(), acc = 0;
function frame(now) {
  acc = Math.min(.1, acc + (now - last) / 1000); last = now;
  if (fora && !document.hidden) saiu(false); // voltou a desenhar: voltou para a tela
  while (acc >= STEP) { step(STEP); acc -= STEP; }
  if (phase === 'ready' || phase === 'count' || phase === 'lobby') { aquece(); ROLETA.aquece(); }
  draw();
  requestAnimationFrame(frame);
}
$('versao').textContent = 'versão ' + VERSAO;
REI.fora.add('segura'); // guardada: só entra no sorteio se alguém ligar em "escolher provas"
try { const f = JSON.parse(localStorage.getItem('fora')); if (f) REI.fora.clear(); for (const k of f || []) if (PROVAS.some((q) => q.id === k)) REI.fora.add(k); if (!REI.valem().length) REI.fora.clear(); } catch {}
EXTRAS.ler(); RESENHA.ler(); MUSICA.fase('lobby'); refresh(); connect(); requestAnimationFrame(frame);
