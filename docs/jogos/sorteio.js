'use strict';
// O que acontece entre uma prova e outra: a roleta que sorteia a prova e, no modo Fase Maluca, as três cartas.

// ---------- cartas da Fase Maluca ----------
// Quem está em último escolhe uma de três: uma doideira para todos, uma vantagem para si ou um castigo para o líder.
// serve(m): em que provas a carta faz sentido. m.passo = prova com motor próprio, onde a física comum não vale.
const fisica = (m) => !m.passo;
const CARTAS = [
  { id: 'lua', tipo: 'todos', nome: 'LUA', txt: 'Todo mundo pula igual astronauta', serve: fisica, cor: '#7f8cf0', icone: ['..kkkk..', '.kwwwwk.', 'kwwkkwwk', 'kwwk.kkk', 'kwwk.kkk', 'kwwkkwwk', '.kwwwwk.', '..kkkk..'] },
  { id: 'sabao', tipo: 'todos', nome: 'SABÃO', txt: 'Chão ensaboado: ninguém freia', serve: fisica, cor: '#4fc3d8', icone: ['...kk...', '..kwwk..', '..kwwk..', 'kkkkkkkk', 'kppppppk', 'kpwwpppk', 'kppppppk', 'kkkkkkkk'] },
  { id: 'turbo', tipo: 'todos', nome: 'TURBO', txt: 'Todo mundo corre muito mais', serve: fisica, cor: '#f0785a', icone: ['...kkkkk', '..kyyyk.', '.kyyyk..', 'kyyyykkk', 'kkkyyyyk', '..kyyyk.', '.kyyk...', '.kkk....'] },
  { id: 'ponta', tipo: 'todos', nome: 'PONTA-CABEÇA', txt: 'A tela vira de cabeça para baixo', cor: '#b277ff', icone: ['...kk...', '...kk...', '...kk...', '...kk...', 'kkkkkkkk', '.kwwwwk.', '..kwwk..', '...kk...'] },
  { id: 'espelho', tipo: 'todos', nome: 'ESPELHO', txt: 'Esquerda vira direita na tela', cor: '#58b0a0', icone: ['..k..k..', '.kk..kk.', 'kwk..kwk', 'wwwwwwww', 'wwwwwwww', 'kwk..kwk', '.kk..kk.', '..k..k..'] },
  { id: 'apagao', tipo: 'todos', nome: 'LUZ RUIM', txt: 'A luz cai de vez em quando', cor: '#43395a', icone: ['..kkkk..', '.kyyyyk.', 'kyyyyyyk', 'kyykkyyk', '.kyyyyk.', '..kwwk..', '..kwwk..', '...kk...'] },
  { id: 'mola', tipo: 'meu', nome: 'TÊNIS DE MOLA', txt: 'Você corre mais e pula mais alto', serve: fisica, cor: '#58d05a', icone: ['kkkk....', 'krrk....', 'krrrkkk.', 'krrrrrrk', 'kwwwwwwk', '.k.kk.k.', 'k.k..k.k', '.k.kk.k.'] },
  { id: 'vida', tipo: 'meu', nome: 'VIDA EXTRA', txt: 'Você aguenta uma queda a mais', serve: (m) => cabeVida(m), cor: '#ff86c3', icone: ['.kk..kk.', 'krrkkrrk', 'krwrrrrk', 'krrrrrrk', '.krrrrk.', '..krrk..', '...kk...', '........'] },
  { id: 'dobro', tipo: 'meu', nome: 'VALE DOBRADO', txt: 'Se você vencer, leva 2 pedaços', cor: '#e8a020', icone: ['k..kk..k', 'kykyykyk', 'kyyyyyyk', 'kkkkkkkk', 'k..kk..k', 'kykyykyk', 'kyyyyyyk', 'kkkkkkkk'] },
  { id: 'roubo', tipo: 'meu', nome: 'MÃO LEVE', txt: (a) => `Se você vencer, tira um pedaço de ${a.name}`, serve: (m, a) => a.score > 0, cor: '#c25f74', icone: ['.k.k.k..', 'kwkwkwk.', 'kwkwkwkk', 'kwwwwwwk', 'kwwwwwwk', 'kwwwwwk.', '.kwwwk..', '..kkk...'] },
  { id: 'chumbo', tipo: 'castigo', nome: 'PÉ DE CHUMBO', txt: (a) => `${a.name} fica com os pés pesados`, serve: fisica, cor: '#7a86a8', icone: ['..kkkk..', '..k..k..', '.kkkkkk.', 'kggggggk', 'kgwggggk', 'kggggggk', 'kggggggk', 'kkkkkkkk'] },
  { id: 'trocado', tipo: 'castigo', nome: 'CONTROLE TROCADO', txt: (a) => `${a.name} joga com os lados trocados`, serve: (m) => !['pombo', 'puxadinho', 'monte'].includes(m.id), cor: '#5f86c4', icone: ['..kk....', '.kwkkkk.', 'kwwwwwwk', '.kwkkkk.', '.kkkkwk.', 'kwwwwwwk', '.kkkkwk.', '....kk..'] },
  { id: 'soluco', tipo: 'castigo', nome: 'SOLUÇO', txt: (a) => `${a.name} pula sem querer. Hic!`, serve: (m) => !m.topo && !['travessia', 'puxadinho', 'cade', 'passinho', 'monte'].includes(m.id), cor: '#4a9a68', icone: ['.kk.....', 'kwwk.kk.', 'kwwkkwwk', '.kk.kwwk', '..kk.kk.', '.kwwk...', '.kwwk...', '..kk....'] },
  { id: 'pedagio', tipo: 'castigo', nome: 'NA CORDA BAMBA', txt: (a) => `Se ${a.name} não vencer, perde um pedaço`, serve: (m, a) => a.score > 0, cor: '#b5533f', icone: ['...kk...', '..kyyk..', '..kyyk..', '.kykkyk.', '.kykkyk.', 'kyyyyyyk', 'kyykkyyk', 'kkkkkkkk'] },
];
const TIPOS = { todos: 'PRA TODO MUNDO', meu: 'VANTAGEM', castigo: 'CASTIGO' };

const MALUCA = {
  TEMPO: 14, // segundos para escolher; passou disso, sai no sorteio
  carta: null, alvo: null, quem: null, opcoes: [], escolhida: -1,
  on() { return REI.modo === 'maluca' && !REI.only; },
  // A carta desta prova está valendo para esta pessoa?
  vale(id, p) { return !!this.carta && this.carta.id === id && (this.carta.tipo === 'todos' || p === this.alvo); },
  texto(c) { return typeof c.txt === 'function' ? c.txt(this.lider) : c.txt; },
  limpa() { this.carta = this.alvo = null; this.escolhida = -1; this.opcoes = []; },
  comeca() {
    this.limpa(); const m = REI.mode, sorte = players.filter((p) => !p.reserva).sort(() => Math.random() - .5);
    const baixo = Math.min(...sorte.map((p) => p.score)), v = sorte.filter((p) => p.score === baixo);
    this.quem = v.find((p) => p !== this.quem) || v[0]; // empatou em último: quem escolheu da outra vez passa a vez
    this.lider = sorte.filter((p) => p !== this.quem).sort((a, b) => b.score - a.score)[0]; this.empate = v.length > 1;
    for (const t of ['todos', 'meu', 'castigo']) { // se não sobrar carta do tipo (acontece no começo, com todo mundo zerado), repete a última ou pega de outro tipo
      const serve = CARTAS.filter((q) => !this.opcoes.includes(q) && (!q.serve || q.serve(m, this.lider))), tipo = serve.filter((q) => q.tipo === t), nova = tipo.filter((q) => q !== this.ultima), c = nova.length ? nova : tipo.length ? tipo : serve;
      this.opcoes.push(c[Math.random() * c.length | 0]);
    }
    this.pensa = 1.4 + Math.random() * 1.4; toPhone(this.quem, { t: 'buzz', ms: [80, 60, 80] });
  },
  escolhe(i) {
    if (phase !== 'carta' || this.escolhida >= 0 || !this.opcoes[i]) return;
    this.escolhida = i; this.quando = phaseT; const c = this.carta = this.ultima = this.opcoes[i]; this.alvo = c.tipo === 'castigo' ? this.lider : c.tipo === 'meu' ? this.quem : null; sfx('win');
    if (c.id === 'vida') vidaExtra(this.alvo);
    if (this.alvo) { this.alvo.hic = 1.5; toPhone(this.alvo, { t: 'buzz', ms: [60, 40, 200] }); } refresh();
  },
  // Devolve true quando pode seguir para a regra.
  step() {
    if (this.escolhida >= 0) return phaseT - this.quando > 2.1;
    if ((this.quem.bot || !this.quem.online) && phaseT > this.pensa) this.escolhe(Math.random() * 3 | 0); else if (phaseT > this.TEMPO) this.escolhe(Math.random() * 3 | 0);
    return false;
  },
  ui(p) {
    if (phase === 'roleta') return { txt: 'Sorteando a prova...' };
    const q = this.quem, e = this.escolhida; if (e >= 0) return { txt: `${p === q ? 'Você' : q.name} escolheu ${this.carta.nome}` };
    return p === q ? { opcoes: this.opcoes.map((c) => [TIPOS[c.tipo], c.nome, this.texto(c), c.cor]) } : { txt: `${q.name} está escolhendo a carta...` };
  },
  // Soluço: um pulo sem pedir, de tempos em tempos.
  passo(dt) { const p = this.alvo; if (this.carta && this.carta.id === 'soluco' && p.alive && (p.hic -= dt) <= 0) { p.hic = 1.6 + Math.random() * 2; p.hold = p.hold || p.bot; game.press(p); say(`${p.name}: HIC!`); toPhone(p, { t: 'buzz', ms: 40 }); } },
  // Acerto de contas da carta no fim da rodada.
  conta(p) {
    const c = this.carta, a = this.lider; if (!c) return ''; const tira = (q) => { if (!q.score) return ''; q.score--; return `${q.name} perdeu um pedaço!`; };
    if (c.id === 'roubo' && p === this.alvo) return tira(a); if (c.id === 'pedagio' && p !== a && p.par !== a) return tira(a); return '';
  },
  // Efeitos que mexem só na tela: valem em qualquer prova.
  tela() {
    const on = phase === 'play' && this.carta ? this.carta.id : '', cl = cv.classList;
    if (cl.contains('ponta') !== (on === 'ponta')) cl.toggle('ponta'); if (cl.contains('espelho') !== (on === 'espelho')) cl.toggle('espelho');
    if (on === 'apagao') { const t = game.t % 5; if (t > 3.9 && (t < 4 || t > 4.12)) { g.fillStyle = 'rgba(8,5,20,.94)'; g.fillRect(0, 0, game.W, game.H); } }
    const s = phase === 'play' && this.carta ? this.carta.nome + (this.alvo ? ': ' + this.alvo.name : '') : phase === 'replay' ? 'REPLAY' : ''; if ($('selo').textContent !== s) { $('selo').textContent = s; $('selo').hidden = !s; }
  },
  icones: new Map(),
  icone(c) { let im = this.icones.get(c.id); if (!im) this.icones.set(c.id, im = pixels(c.icone.map((l) => l.replace(/ /g, 'g')), { k: '#1d1430', w: '#fff3df', y: '#ffd23f', r: '#ff5a4e', p: '#ff86c3', g: '#9aa4c4' })); return im; },
  monta() {
    const m = REI.mode; $('c-prova').textContent = m.name; $('c-foto').src = `fotos/${m.id}.png`; const caras = $('c-quem'); caras.textContent = ''; const b = document.createElement('b'); b.textContent = this.quem.name; b.style.color = COLORS[this.quem.skin].c;
    const t = document.createElement('span'); t.append(b, this.empate ? ' ganhou no sorteio e escolhe' : ' está em último e escolhe'); caras.append(rosto(this.quem.fant, this.quem.skin), t); const box = $('c-cartas'); box.textContent = '';
    this.opcoes.forEach((c, i) => {
      const d = document.createElement('div'), im = this.icone(c), v = document.createElement('canvas'), a = document.createElement('div'), n = document.createElement('b'), p = document.createElement('p'), s = document.createElement('small');
      v.width = im.width; v.height = im.height; v.getContext('2d').drawImage(im, 0, 0); a.className = 'arte'; a.style.background = c.cor; a.append(v); s.textContent = TIPOS[c.tipo]; n.textContent = c.nome; p.textContent = this.texto(c); d.className = 'carta'; d.append(s, a, n, p); box.append(d);
    }); this.visto = -2;
  },
  pinta() {
    const resta = Math.max(0, Math.ceil(this.TEMPO - phaseT)), e = this.escolhida, t = e >= 0 ? (this.alvo ? `${this.carta.nome} para ${this.alvo.name}!` : `${this.carta.nome} para todo mundo!`) : this.quem.bot ? 'Pensando...' : this.quem.id === 'pc' ? `Aperte 1, 2 ou 3 no teclado: ${resta}` : `Escolha no celular: ${resta}`;
    if ($('c-fim').textContent !== t) $('c-fim').textContent = t; if (this.visto === e) return; this.visto = e;
    [...$('c-cartas').children].forEach((d, i) => { d.className = 'carta' + (e < 0 ? '' : i === e ? ' sim' : ' nao'); });
  },
};

// ---------- roleta ----------
// Uma fita com a foto de cada prova passa correndo e vai freando até parar na sorteada.
const ROLETA = {
  GIRA: 3.6, MOSTRA: 1.3, N: 27, ALVO: 23, PASSO: 126, // tempo girando, tempo parada, cartões na fita, em qual ela para, distância entre eles (em pontos de 480)
  cartoes: null, fotos: new Map(),
  // Baixa e abre as fotos com antecedência, para a fita não engasgar.
  aquece() { for (const q of PROVAS) if (!this.fotos.has(q.id)) { const im = new Image(); im.src = `fotos/${q.id}.png`; if (im.decode) im.decode().catch(() => {}); this.fotos.set(q.id, im); return; } },
  // Só gira quando há o que sortear.
  precisa() { return EXTRAS.on('roleta') && !REI.only && REI.nova && REI.disponiveis().length > 1; },
  comeca() {
    const fita = $('ro-fita'); if (!this.cartoes) this.cartoes = Array.from({ length: this.N }, () => { const d = document.createElement('div'), im = document.createElement('img'), n = document.createElement('b'); im.alt = ''; im.onerror = () => { im.style.visibility = 'hidden'; }; im.onload = () => { im.style.visibility = ''; }; d.append(im, n); fita.append(d); return d; });
    const todas = REI.disponiveis(), lista = []; let v = [];
    for (let i = 0; i < this.N; i++) { if (!v.length) { v = todas.slice().sort(() => Math.random() - .5); if (v[v.length - 1] === lista[i - 1]) v.reverse(); } lista.push(i === this.ALVO ? REI.mode : v.pop()); }
    for (const i of [this.ALVO - 1, this.ALVO + 1]) if (lista[i] === REI.mode) lista[i] = todas.find((q) => q !== REI.mode); // vizinha repetida confunde
    lista.forEach((q, i) => { const d = this.cartoes[i], src = `fotos/${q.id}.png`; if (d.firstChild.getAttribute('src') !== src) d.firstChild.src = src; d.lastChild.textContent = q.name; d.classList.toggle('ja', q !== REI.mode && !!REI.saiu && REI.saiu.has(q.id)); d.classList.remove('meio', 'foi'); });
    this.torto = (Math.random() - .5) * 70; this.passou = -1; this.parou = false; $('ro-txt').textContent = REI.andamento() || 'Girando...'; const du = $('ro-duplas'); du.textContent = '';
    if (REI.duplas()) for (const p of players) if (p.par && players.indexOf(p) < players.indexOf(p.par)) { const s = document.createElement('span'); s.style.borderColor = DUPLA.cores[p.time][0]; s.append(rosto(p.fant, p.skin), `${p.name} e ${p.par.name}`, rosto(p.par.fant, p.par.skin)); du.append(s); }
  },
  // Devolve true quando acabou.
  step() { return phaseT > this.GIRA + this.MOSTRA; },
  pinta() {
    const k = Math.min(1, phaseT / this.GIRA), f = 1 - (1 - k) ** 3.4, volta = Math.max(0, Math.min(1, (phaseT - this.GIRA) / .25)); // freia quase na borda do cartão e encaixa no meio
    const x = this.ALVO * this.PASSO * f + this.torto * f * (1 - volta), u = cv.clientWidth / 480, i = Math.round(x / this.PASSO);
    $('ro-fita').style.transform = `translate3d(${((240 - this.PASSO / 2 - x) * u).toFixed(1)}px,0,0)`;
    if (i !== this.passou) { if (this.passou >= 0 && this.cartoes[this.passou]) this.cartoes[this.passou].classList.remove('meio'); this.cartoes[i].classList.add('meio'); this.passou = i; if (k < 1) sfx('roda'); }
    if (volta >= 1 && !this.parou) { this.parou = true; this.cartoes[this.ALVO].classList.add('foi'); $('ro-txt').textContent = REI.mode.name + '!'; sfx('win'); }
  },
};
