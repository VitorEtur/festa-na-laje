'use strict';
const $ = (id) => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };

// Identidade do aparelho: permite voltar para o mesmo boneco se a conexão cair.
let id = store.get('id');
if (!id) { id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join(''); store.set('id', id); }

// Dentro da página do PC (pc.html), a conexão é direta com o jogo ao lado.
let PC = null;
try { if (parent !== window) PC = parent.PC || null; } catch {}

let ws = null, wanted = null, state = null, tvOn = true, retry = 0;
$('room').value = (new URLSearchParams(location.search).get('s') || '').slice(0, 6).toUpperCase();
$('name').value = store.get('nome') || '';
if ($('room').value.length === 6) { $('convite').lastElementChild.textContent = $('room').value; $('convite').hidden = false; $('l-sala').hidden = $('ler').hidden = true; } // veio pelo QR code: falta só o nome
document.querySelectorAll('.versao').forEach((p) => { p.textContent = 'versão ' + VERSAO; });

const tell = (m) => { if (ws && ws.readyState === 1) { if (ws.manda) ws.manda(m); else ws.send(JSON.stringify(m)); } };

// Tela cheia: o Android esconde as barras e deita a tela. O iPhone só permite pela Tela de Início.
function goFull() {
  const el = document.documentElement;
  if (el.requestFullscreen && !document.fullscreenElement && matchMedia('(pointer: coarse)').matches) el.requestFullscreen({ navigationUI: 'hide' }).then(lie, () => {});
}
let lying = false;
function lie() {
  const o = screen.orientation, want = !!document.fullscreenElement && document.body.classList.contains('side');
  if (!o || !o.lock || want === lying) return;
  lying = want;
  if (want) o.lock('landscape').catch(() => {}); else o.unlock();
}
document.addEventListener('fullscreenchange', lie);
$('ios').hidden = !/iPhone|iPod/.test(navigator.userAgent) || !!navigator.standalone;
$('room').onfocus = () => $('room').select();

$('enter').onsubmit = (e) => {
  e.preventDefault();
  $('err').textContent = '';
  wanted = { code: $('room').value.trim().toUpperCase(), name: $('name').value.trim() };
  store.set('nome', wanted.name);
  if (document.activeElement) document.activeElement.blur();
  goFull();
  connect();
};

$('ler').hidden = !LEITOR.pode || !$('convite').hidden;
$('ler').onclick = () => LEITOR.abre((c) => {
  $('room').value = c;
  if ($('name').value.trim()) $('enter').requestSubmit(); else { $('err').textContent = `Sala ${c}! Agora escreva seu nome.`; $('name').focus(); }
});
$('l-fecha').onclick = () => { LEITOR.fecha(); $('ler').focus(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !$('leitor').hidden) LEITOR.fecha(); });

function connect() {
  clearTimeout(retry);
  if (ws) { ws.onclose = null; ws.close(); }
  ws = new (PC ? PC.Socket : window.GameSocket || WebSocket)(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.onopen = () => tell({ t: 'join', id, ...wanted });
  ws.onmessage = (e) => onMessage(typeof e.data === 'string' ? JSON.parse(e.data) : e.data);
  ws.onclose = (e) => {
    if (!wanted) return;
    if (e.code === 4000) return leave('Você abriu o controle em outra aba.');
    if (e.code === 4001) return leave('A sala foi encerrada.');
    $('info').textContent = 'reconectando...';
    if ($('pad').hidden) $('err').textContent = 'Sem conexão. Tentando de novo...';
    retry = setTimeout(connect, 1000);
  };
}
function leave(msg) {
  wanted = null; clearTimeout(retry); vestiario(false); turma(false); $('pad').hidden = true; $('enter').hidden = false; $('convite').hidden = true; $('l-sala').hidden = false; $('ler').hidden = !LEITOR.pode; $('err').textContent = msg; layout();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (ws) { const s = ws; s.onclose = s.onmessage = null; setTimeout(() => s.close(), 250); } // dá tempo de o aviso de saída chegar na TV
}

function onMessage(m) {
  if (m.t === 'err') leave(m.msg);
  else if (m.t === 'joined') { tvOn = m.tv; lookSent = false; $('enter').hidden = true; $('pad').hidden = false; $('err').textContent = ''; render(); }
  else if (m.t === 'tv') { tvOn = m.on; lookSent = false; render(); }
  else if (m.t === 'state') {
    state = m;
    // Ao entrar, veste o que a pessoa escolheu da última vez.
    if (!lookSent) { lookSent = true; const [f, c] = (store.get('visual') || '').split(':').map(Number); if (PROGRESSO.livre(f) && COLORS[c] && (f !== m.fant || c !== m.skin)) tell({ t: 'cmd', c: `visual:${f}:${c}` }); else if (!PROGRESSO.livre(m.fant)) tell({ t: 'cmd', c: `visual:${PROGRESSO.sorteia() + (m.fant >= ELA ? ELA : 0)}:${m.skin}` }); }
    render();
  }
  else if (m.t === 'feito') { for (const i of PROGRESSO.soma(m.e)) desbloqueou(i); if (state) render(); }
  else if (m.t === 'buzz') { if (navigator.vibrate) navigator.vibrate(m.ms); }
  else if (m.t === 'pong') { demora = Math.round(performance.now() - m.ts); $('ms').textContent = demora + ' ms'; }
}

let demora = -1; // ida e volta até a TV, em ms: a TV desconta nas provas de reflexo
let shownLook = '', wasPlaying = false, lookSent = false;
function render() {
  if (!tvOn || !state) { $('info').textContent = tvOn ? '' : 'a TV desconectou'; $('visual').hidden = !state; if (!state) { $('ready').hidden = true; $('lobby').hidden = false; $('play').hidden = true; $('boss').hidden = true; $('wait').textContent = 'Conectando com a TV...'; } return; }
  const lobby = state.phase === 'lobby', c = COLORS[state.skin];
  const look = `${state.fant}:${state.skin}`;
  if (shownLook !== look) {
    shownLook = look;
    for (const [el, im] of [['me', rosto(state.fant, state.skin)], ['boneco', corpo(state.fant, state.skin)]]) { $(el).width = im.width; $(el).height = im.height; $(el).getContext('2d').drawImage(im, 0, 0); }
    $('fant').textContent = fantasia(state.fant).nome;
    document.body.style.setProperty('--c', c.c); document.body.style.setProperty('--d', c.d);
  }
  if (lobby) document.querySelectorAll('#cores button').forEach((b, i) => { b.disabled = (state.cores || []).includes(i); b.setAttribute('aria-pressed', i === state.skin); });
  $('who').textContent = state.name;
  if (lobby) { const n = PROGRESSO.tudo ? 0 : PROGRESSO.s.novos.length; $('quantos').className = n ? 'novo' : ''; $('quantos').textContent = n ? `${n} NOVO${n > 1 ? 'S' : ''}! toque para ver` : PROGRESSO.tudo ? 'trocar personagem' : `trocar (${PROGRESSO.total()} de ${FANTASIAS.length})`; }
  if (!lobby) vestiario(false); else if (!$('vest').hidden) pintaVest();
  $('visual').hidden = false;
  const regra = state.phase === 'ready' && state.regra, carta = state.carta;
  $('lobby').hidden = !lobby; $('play').hidden = lobby || !!regra || !!carta; pintaCarta(carta); $('ready').hidden = !regra;
  if (regra) {
    $('g-nome').textContent = regra.nome; $('g-tip').textContent = regra.tip; $('g-dicas').textContent = '';
    for (const d of regra.dicas) { const li = document.createElement('li'); li.textContent = d; $('g-dicas').append(li); }
    $('ok').disabled = regra.pronto || !regra.dentro; $('ok').textContent = !regra.dentro ? 'VOCÊ ENTRA NA PRÓXIMA' : regra.pronto ? 'BELEZA!' : 'PRONTO';
    $('g-falta').textContent = regra.pronto && regra.falta.length ? `Falta ${regra.falta.join(', ')}` : regra.pronto ? '' : 'A animação está na TV';
    $('ja').hidden = !regra.forcar;
  }
  if (wasPlaying && lobby) release();
  wasPlaying = !lobby;
  $('boss').hidden = !state.leader; $('lobby').classList.toggle('manda', !!state.leader);
  $('visual').style.gridColumn = state.leader ? '' : '1 / -1';
  $('wait').textContent = state.leader ? 'Você manda na sala' : `Você está dentro! Esperando ${state.bossName} começar.`;
  $('bots').textContent = state.bots ? `${state.bots} ${state.bots > 1 ? 'robôs' : 'robô'}` : 'sem robôs';
  for (const l of document.querySelectorAll('.musica')) {
    const q = l.querySelector('select'); l.hidden = !state.leader || !state.musicas; if (l.hidden) continue;
    if (q.options.length !== state.musicas.length) q.replaceChildren(...state.musicas.map(([v, n]) => new Option(n, v)));
    if (document.activeElement !== q) q.value = state.musica;
    q.onchange = () => { tell({ t: 'cmd', c: 'musica:' + q.value }); q.blur(); };
  }
  $('start').disabled = state.count < 2; $('zera').hidden = !state.temPlacar; pintaExtras();
  document.body.classList.toggle('dead', state.phase === 'play' && !state.alive);
  const dead = state.phase === 'play' && !state.alive;
  $('info').textContent = lobby ? '' : state.info;
  $('jump').firstElementChild.textContent = state.pulo || 'PULO';
  $('dash').firstElementChild.textContent = state.act || 'EMPURRÃO';
  layout();
  $('skip').hidden = lobby || !state.leader || !state.side || !!state.only;
  const pode = ['count', 'play', 'end'].includes(state.phase); $('pausar').hidden = !pode || !state.leader; $('pausar').textContent = state.pausado ? 'continuar' : 'pausar';
  if ($('parado').hidden === !!state.pausado) { $('parado').hidden = !state.pausado; release(); openMenu(false); }
  $('d-titulo').textContent = state.pausado === 2 ? 'PREPARA!' : 'PAUSADO'; $('d-ok').hidden = !state.leader || state.pausado === 2; $('d-txt').textContent = state.pausado === 2 ? 'Já vai voltar' : state.leader ? '' : `${state.bossName} manda continuar`;
  $('quit').hidden = lobby || !state.leader;
  $('galera').hidden = !!PC && !(state.turma || []).length; $('galera').textContent = state.leader ? (PC ? 'jogadores' : 'jogadores / sair') : 'sair da sala';
  if (!$('turma').hidden) pintaTurma();
  if (!lobby || !state.leader) abreFolha(''); pintaSala(); if (querFoto && state.only) { querFoto = false; abreFolha('provas'); }
}
// Sala de quem manda: quatro linhas, e cada uma abre uma folha com as opções.
let folha = '', querFoto = false;
function abreFolha(k) {
  if (k === folha) return; folha = k; $('folha').hidden = !k; if (!k) return;
  for (const d of document.querySelectorAll('[data-folha]')) d.hidden = d.dataset.folha !== k; $('folha').querySelector(`[data-folha=${k}]`).scrollTop = 0; pintaSala();
  const v = k === 'provas' && state.only && $('lista').querySelector(`[data-id="${state.only}"]`); if (v) v.scrollIntoView({ block: 'center' });
}
document.querySelectorAll('[data-abre]').forEach((b) => { b.onclick = () => abreFolha(b.dataset.abre); });
$('f-fecha').onclick = () => abreFolha('');
const poe = (el, t) => { if (el.textContent !== t) el.textContent = t; };
function pintaSala() {
  if (!state.provas) return;
  const fora = state.fora || [], total = state.provas.length, uma = !!state.only, [, modo, oque] = $('a-modo').children, [, rot, nome, info] = $('a-provas').children;
  const m = document.querySelector(`[data-m=${state.modo}]`); poe(modo, m.firstChild.textContent); poe(oque, m.lastChild.textContent); document.querySelectorAll('[data-m]').forEach((b) => b.setAttribute('aria-pressed', b === m));
  $('a-provas').classList.toggle('uma', uma); $('foto').hidden = !uma; if (uma && $('foto').dataset.id !== state.only) { $('foto').dataset.id = state.only; $('foto').src = `fotos/${state.only}.png`; }
  poe(rot, uma ? 'Prova escolhida' : 'Provas no sorteio'); poe(nome, uma ? (state.provas.find((q) => q[0] === state.only) || [])[1] || '' : fora.length ? `${total - fora.length} de ${total}` : `todas as ${total}`); poe(info, uma ? state.onlyTip || '' : fora.length ? 'toque para mudar' : 'toque para tirar alguma');
  const x = state.extras || []; poe($('a-ajustes').lastElementChild, x.every((e) => e[2]) ? 'música, vitórias e extras' : `desligado: ${x.filter((e) => !e[2]).map((e) => e[1].toLowerCase()).join(', ')}`);
  if (!folha) return;
  poe($('f-titulo'), { modo: 'MODO DE JOGO', provas: uma ? 'QUAL PROVA?' : 'O QUE ENTRA NO SORTEIO', ajustes: 'AJUSTES' }[folha]);
  poe($('f-dica'), uma ? 'Toque na prova que vocês vão jogar' : `Toque para tirar ou pôr. Valendo: ${total - fora.length} de ${total}`);
  $('l-rounds').hidden = !['coroa', 'uma'].includes(state.modo); poe($('rounds'), `${state.rounds} ${state.rounds > 1 ? 'vitórias' : 'vitória'}`);
  if (folha !== 'provas') return;
  const box = $('lista'), quais = state.provas.map((p) => p[0]).join(); box.classList.toggle('uma', uma);
  if (box.dataset.k !== quais) { // monta uma vez só, para o cartão não sumir debaixo do dedo
    box.dataset.k = quais; const t = document.createElement('button'); t.id = 'todas'; t.textContent = 'marcar todas'; t.onclick = () => tell({ t: 'cmd', c: 'todas' });
    box.replaceChildren(t, ...state.provas.map(([v, n]) => {
      const b = document.createElement('button'), im = document.createElement('img'); im.loading = 'lazy'; im.src = `fotos/${v}.png`; im.alt = ''; im.onerror = () => im.remove(); b.dataset.id = v; b.append(im, n);
      b.onclick = () => { tell({ t: 'cmd', c: (state.only ? 'prova:' : 'fora:') + v }); if (state.only) abreFolha(''); }; return b;
    }));
  }
  $('todas').hidden = uma || !fora.length; for (const b of box.querySelectorAll('[data-id]')) b.setAttribute('aria-pressed', uma ? b.dataset.id === state.only : !fora.includes(b.dataset.id));
}
// Extras que quem manda pode desligar: roleta, replay e prêmios.
function pintaExtras() {
  const v = state.extras || [], box = $('x-lista'); $('extras').hidden = !v.length;
  if (box.children.length !== v.length) box.replaceChildren(...v.map(([k]) => { const b = document.createElement('button'); b.onclick = () => tell({ t: 'cmd', c: 'extra:' + k }); return b; }));
  v.forEach(([, n, on], i) => { const b = box.children[i], t = `${n}: ${on ? 'ligado' : 'desligado'}`; if (b.textContent !== t) b.textContent = t; b.setAttribute('aria-pressed', on); });
}
// Fase Maluca: quem está em último escolhe uma das três cartas.
let cartaVista = '';
function pintaCarta(c) {
  $('carta').hidden = !c; const k = c ? JSON.stringify(c) : ''; if (k === cartaVista) return; cartaVista = k; if (!c) return;
  $('ca-txt').textContent = c.opcoes ? 'Escolha uma carta!' : c.txt; $('ca-lista').textContent = '';
  (c.opcoes || []).forEach(([tipo, nome, txt, cor], i) => { const b = document.createElement('button'), s = document.createElement('small'), n = document.createElement('b'); s.textContent = tipo; s.style.background = cor; n.textContent = nome; b.append(s, n, txt); b.onclick = () => tell({ t: 'cmd', c: 'carta:' + i }); $('ca-lista').append(b); });
}
// Escolheu "uma prova": já vai para as fotos.
document.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { tell({ t: 'cmd', c: 'modo:' + b.dataset.m }); if (b.dataset.m !== 'uma') abreFolha(''); else if (state.only) abreFolha('provas'); else querFoto = true; }; });
document.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => tell({ t: 'cmd', c: b.dataset.c }); });

confirma($('zera'), () => tell({ t: 'cmd', c: 'zera' }));
for (const k of ['skip', 'pausar']) $(k).addEventListener('click', () => openMenu(false));
// Vestiário: o aparelho guarda a escolha para a próxima festa.
function dress(f, c) { store.set('visual', `${f}:${c}`); tell({ t: 'cmd', c: `visual:${f}:${c}` }); }
let vendo = 0, animado = 0, ela = 0; // ela: 0 ou ELA, somado ao número da fantasia
document.querySelectorAll('[data-ela]').forEach((b) => { b.onclick = () => { ela = Number(b.dataset.ela) * ELA; if (state.fant - state.fant % ELA !== ela) dress(state.fant % ELA + ela, state.skin); pintaVest(); }; });
function vestiario(on) {
  if (on === !$('vest').hidden) return;
  $('vest').hidden = !on; clearInterval(animado);
  if (!on) return;
  PROGRESSO.ler(); vendo = state.fant % ELA; ela = state.fant - vendo; $('v-grade').textContent = '';
  for (const [nome, is] of secoes()) {
    const h = document.createElement('h3'), n = document.createElement('span'); h.textContent = nome; h.dataset.is = is.join(); h.append(n); $('v-grade').append(h);
    for (const i of is) {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i;
      b.onclick = () => { vendo = i; if (PROGRESSO.livre(i)) { PROGRESSO.viu(i); dress(i + ela, state.skin); } pintaVest(); render(); };
      $('v-grade').append(b);
    }
  }
  pintaVest(); $('v-grade').querySelector('.vendo').scrollIntoView({ block: 'nearest' });
  // Prévia andando no palco.
  let n = 0; const passo = () => { const g = $('v-boneco').getContext('2d'); g.clearRect(0, 0, 34, 31); g.drawImage(makeSprite(vendo + ela, state.skin, false, PROGRESSO.livre(vendo) ? 1 + n++ % 2 : 0), 0, 0); }; passo(); animado = setInterval(passo, 170);
}
function pintaVest() {
  const F = fantasia(vendo + ela), ok = PROGRESSO.livre(vendo), t = F.trava;
  $('v-palco').classList.toggle('preso', !ok); $('v-nome').textContent = F.nome;
  $('v-txt').textContent = ok ? (t && !PROGRESSO.tudo ? `Conquistado: ${t.txt.toLowerCase()}` : 'Liberado') : `${t.txt} para desbloquear`;
  $('v-genero').hidden = !!F.variacao;
  if (F.variacao) $('v-txt').textContent = F.variacao;
  $('v-barra').hidden = ok || t.meta < 2; $('v-barra').firstElementChild.style.width = t ? PROGRESSO.quanto(vendo) / t.meta * 100 + '%' : 0;
  if (!ok && t.meta > 1) $('v-txt').textContent += ` (${PROGRESSO.quanto(vendo)} de ${t.meta})`;
  $('cores').hidden = !ok; document.querySelectorAll('[data-ela]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.ela * ELA === ela));
  for (const h of $('v-grade').querySelectorAll('h3')) { const v = h.dataset.is.split(',').map(Number); h.lastChild.textContent = PROGRESSO.tudo ? '' : `${v.filter((i) => PROGRESSO.livre(i)).length} de ${v.length}`; }
  for (const b of $('v-grade').querySelectorAll('button')) {
    const i = Number(b.dataset.i), livre = PROGRESSO.livre(i), k = `${state.skin}/${ela}`;
    if (b.dataset.k !== k) { b.dataset.k = k; b.textContent = ''; b.append(corpo(i + ela, state.skin)); }
    b.className = `${livre ? '' : 'preso'} ${i === vendo ? 'vendo' : ''} ${i === state.fant % ELA ? 'usando' : ''} ${livre && !PROGRESSO.tudo && PROGRESSO.novo(i) ? 'novo' : ''}`;
    const opcao = fantasia(i + ela);
    b.setAttribute('aria-label', [opcao.nome, opcao.variacao].filter(Boolean).join(' · ') + (livre ? '' : ', bloqueado')); b.setAttribute('aria-pressed', i === state.fant % ELA);
  }
  const s = PROGRESSO.s; $('v-placar').textContent = `${PROGRESSO.tudo ? '' : `${PROGRESSO.total()} de ${FANTASIAS.length} | `}coroas: ${s.coroas} | vitórias: ${s.vitorias}`;
}
$('abre').onclick = () => { if (state) vestiario(true); };
$('v-ok').onclick = () => vestiario(false);
addEventListener('keydown', (e) => { if (e.code === 'Escape') { vestiario(false); abreFolha(''); } });
// Desbloqueou: avisa aqui e na TV. O aviso não recebe toque, para não atrapalhar quem está jogando.
const fila = [];
function desbloqueou(i) { tell({ t: 'cmd', c: 'novo:' + FANTASIAS[i].id }); fila.push(i); if (fila.length === 1) avisa(); }
function avisa() {
  const box = $('aviso-novo'), i = fila[0] + (state && state.fant >= ELA ? ELA : 0), d = document.createElement('div'), b = document.createElement('b'); b.textContent = fantasia(i).nome; d.append('Desbloqueou!', b);
  box.textContent = ''; box.append(corpo(i, state ? state.skin : 0), d); box.hidden = false; if (navigator.vibrate) navigator.vibrate([60, 40, 60, 40, 200]);
  setTimeout(() => { box.hidden = true; fila.shift(); if (fila.length) avisa(); }, 4000);
}
COLORS.forEach((c, i) => { const b = document.createElement('button'); b.style.background = c.c; b.setAttribute('aria-label', c.name); b.onclick = () => { if (state) dress(state.fant, i); }; $('cores').append(b); });

// Sair, encerrar e expulsar pedem um segundo toque, para ninguém fazer sem querer.
function confirma(b, faz) {
  let sure = 0; const nome = b.textContent, volta = () => { clearTimeout(sure); sure = 0; b.textContent = nome; b.classList.remove('sure'); };
  b.onclick = () => { if (sure) { volta(); faz(); } else { sure = setTimeout(volta, 2500); b.textContent = 'certeza?'; b.classList.add('sure'); } };
}
confirma($('quit'), () => tell({ t: 'cmd', c: 'stop' }));
confirma($('sair'), () => { tell({ t: 'cmd', c: 'sai' }); leave('Você saiu da sala.'); });
let turmaVista = '';
function turma(on) { $('turma').hidden = !on; turmaVista = ''; if (on) { release(); openMenu(false); pintaTurma(); } }
function pintaTurma() {
  const v = state.turma || [], k = JSON.stringify([v, state.leader]); if (k === turmaVista) return; // não troca os botões debaixo do dedo
  turmaVista = k; $('t-titulo').textContent = !state.leader ? 'Quer sair da sala?' : v.length ? 'Quem está na sala' : 'Só tem você na sala'; $('sair').hidden = !!PC; $('t-lista').textContent = '';
  for (const [num, nome, fant, cor] of v) {
    const d = document.createElement('div'), n = document.createElement('b'), b = document.createElement('button'); n.textContent = nome; b.textContent = 'EXPULSAR'; b.setAttribute('aria-label', 'Expulsar ' + nome);
    confirma(b, () => tell({ t: 'cmd', c: 'expulsa:' + num })); d.append(rosto(fant, cor), n, b); $('t-lista').append(d);
  }
}
$('galera').onclick = () => { if (state) turma(true); };
$('t-ok').onclick = () => turma(false);

// ---------- analógico ou setas, em pé ou deitado ----------
let turned = false, arrows = false, cruz = false;
function layout() {
  const playing = !!state && state.phase !== 'lobby' && !$('pad').hidden, side = playing && !!state.side;
  cruz = side && !!state.cruz; // prova de um bloco por vez: só setas, sem diagonal
  const antes = arrows; arrows = cruz || store.get('direcional') === 'setas'; if (antes !== arrows && finger !== null) release(); // o padrão é o analógico; as setas ficam no menu
  turned = side && innerHeight > innerWidth;
  const c = document.body.classList;
  c.toggle('side', side); c.toggle('turn', turned); c.toggle('arrows', arrows); c.toggle('um', side && (!!state.um || state.so === 'botao')); c.toggle('sosetas', side && state.so === 'setas'); c.toggle('sobotao', side && state.so === 'botao');
  c.toggle('full', playing && (side || innerWidth > innerHeight)); if (!playing) openMenu(false);
  lie();
  $('mode').hidden = !playing || cruz; $('mode').textContent = arrows ? 'analógico' : 'setas';
}
function openMenu(on) { document.body.classList.toggle('open', on); $('menu').setAttribute('aria-expanded', on); }
$('menu').onclick = () => openMenu(!document.body.classList.contains('open'));
$('play').addEventListener('pointerdown', () => openMenu(false));
// Se a tela cheia caiu (gesto de voltar, troca de app), o próximo toque no controle traz de volta.
$('play').addEventListener('pointerup', goFull);
$('ok').addEventListener('click', goFull);
$('mode').onclick = () => { openMenu(false); store.set('direcional', arrows ? 'analogico' : 'setas'); release(); layout(); };
addEventListener('resize', layout);
// Com a tela virada, o eixo do dedo também vira.
const local = (dx, dy) => turned ? [dy, -dx] : [dx, dy];

// ---------- direcional: o centro nasce onde o dedo encosta ----------
const stick = $('stick'), base = $('base'), knob = $('knob'), REACH = 48;
let held = false, taps = 0, sentTaps = 0, sentHeld = false;
let finger = null, cx = 0, cy = 0, x = 0, y = 0, sentX = 0, sentY = 0, sentAt = 0, timer = 0;

function flush() {
  timer = 0;
  if (x === sentX && y === sentY && held === sentHeld && taps === sentTaps) return;
  sentX = x; sentY = y; sentHeld = held; sentTaps = taps; sentAt = performance.now();
  tell({ t: 'in', x, y, j: held ? 1 : 0, jn: taps });
}
function setDir(nx, ny) {
  x = Math.round(nx * 100) / 100; y = Math.round(ny * 100) / 100;
  knob.style.transform = `translate(${x * REACH}px,${y * REACH}px)`;
  for (const [d, on] of [['u', y < -.3], ['d', y > .3], ['l', x < -.3], ['r', x > .3]]) document.querySelector(`#cross [data-d=${d}]`).classList.toggle('on', on);
  const since = performance.now() - sentAt;
  if ((!x && !y) || since > 16 || cruz) { clearTimeout(timer); flush(); } // em prova de seta cada toque conta: vai na hora
  else if (!timer) timer = setTimeout(flush, 16 - since);
}
function release() { finger = null; held = false; base.style.left = base.style.top = ''; setDir(0, 0); flush(); }

// Setas: oito direções a partir do centro da cruz.
function arrowDir(e) {
  const r = stick.getBoundingClientRect(), [dx, dy] = local(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
  if (Math.hypot(dx, dy) < 14) return setDir(0, 0);
  const passo = cruz ? Math.PI / 2 : Math.PI / 4, a = Math.round(Math.atan2(dy, dx) / passo) * passo;
  setDir(Math.cos(a), Math.sin(a));
}
stick.onpointerdown = (e) => {
  if (finger !== null) return;
  finger = e.pointerId; stick.setPointerCapture(finger);
  if (arrows) return arrowDir(e);
  cx = e.clientX; cy = e.clientY; centro();
};
function centro() {
  const r = stick.getBoundingClientRect(), [lx, ly] = local(cx - r.left - r.width / 2, cy - r.top - r.height / 2);
  base.style.left = lx + stick.clientWidth / 2 + 'px'; base.style.top = ly + stick.clientHeight / 2 + 'px';
}
stick.onpointermove = (e) => {
  if (e.pointerId !== finger) return;
  if (arrows) return arrowDir(e);
  let [dx, dy] = local((e.clientX - cx) / REACH, (e.clientY - cy) / REACH);
  const l = Math.hypot(dx, dy);
  if (l < .16) return setDir(0, 0);
  if (l > 1) { // o dedo passou da borda: o centro vai atrás, para virar de lado na hora
    const k = 1 - 1 / l; cx += (e.clientX - cx) * k; cy += (e.clientY - cy) * k; centro();
    dx /= l; dy /= l;
  }
  setDir(dx, dy);
};
stick.onpointerup = stick.onpointercancel = (e) => { if (e.pointerId === finger) { finger = null; base.style.left = base.style.top = ''; setDir(0, 0); } };

const dash = $('dash');
const hit = () => { tell({ t: 'btn' }); dash.classList.add('on'); setTimeout(() => dash.classList.remove('on'), 90); };
dash.onpointerdown = hit;
const jump = $('jump');
const leap = (on) => { if (on === held) return; held = on; if (on) taps++; jump.classList.toggle('on', on); flush(); };
jump.onpointerdown = (e) => { jump.setPointerCapture(e.pointerId); leap(true); };
jump.onpointerup = jump.onpointercancel = () => leap(false);
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('touchmove', (e) => { if (!$('play').hidden && !$('pad').hidden) e.preventDefault(); }, { passive: false });

// Teclado, para testar no PC: setas/WASD, espaço = pulo (ou tranco, nos jogos vistos de cima), J ou X = ação.
const keys = {}, K = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
function key(e, on) {
  if ($('play').hidden || $('pad').hidden || !$('parado').hidden) return;
  if (e.code === 'Space' && state.side) { leap(on); e.preventDefault(); return; }
  if (e.code === 'Space' || e.code === 'KeyX' || e.code === 'KeyJ') { if (on && !e.repeat) hit(); e.preventDefault(); return; }
  const k = K[e.code]; if (!k) return;
  keys[k] = on; e.preventDefault();
  const dx = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), dy = (keys.d ? 1 : 0) - (keys.u ? 1 : 0), l = Math.hypot(dx, dy) || 1;
  setDir(dx / l, dy / l);
}
addEventListener('keydown', (e) => key(e, true)); addEventListener('keyup', (e) => key(e, false));

setInterval(() => { if (!$('pad').hidden) tell({ t: 'ping', ts: performance.now(), r: demora }); }, 1000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) release();
  else if (wanted && (!ws || ws.readyState > 1)) connect();
});
if (PC) { wanted = { code: 'PC', name: store.get('nome') || 'PC' }; $('enter').hidden = true; $('ios').hidden = true; connect(); }
