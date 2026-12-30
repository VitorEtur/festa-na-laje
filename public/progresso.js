'use strict';
// Progresso do jogador: fica guardado neste aparelho (localStorage). A TV manda o que aconteceu ("feito")
// e aqui a gente soma e descobre o que desbloqueou. As condições estão em FANTASIAS (sprites.js), no campo "trava".
// Seções do vestiário, na ordem em que aparecem. Personagem novo que não estiver aqui cai em "Recém-chegados".
const GRUPOS = [
  ['Lendas da Resenha', WELLITOS.map((f) => f.id)],
  ['Originais da Laje', ['funkeiro', 'churrasqueiro', 'motoboy', 'seguranca', 'craque', 'cria', 'capivara', 'pedreiro', 'choque']],
  ['Procurados da Laje', ['cejota', 'tomasversatil', 'claudinhomudo']],
  ['Fantasiados: Heróis', ['morcego', 'claudiovento', 'zecorreria', 'brutamontes', 'aranha', 'lataria', 'chiclete', 'marmita', 'vento', 'lampada']],
  ['Fantasiados: Vilões', ['curinga', 'tita', 'entulhao', 'espeto', 'gosma', 'doutordesgraca']],
  ['Lendas', ['ninja', 'pirata', 'cangaceiro', 'lutador', 'astronauta', 'zeus', 'farao', 'dourado']],
  ['Bichos e criaturas', ['gato', 'caramelo', 'dino', 'et', 'caveira', 'pombo', 'sapo', 'cofrinho', 'foguinho']],
  ['Clima de festa', ['palhaco', 'noel', 'duende', 'neve']],
];
// Devolve [título, índices em FANTASIAS] de cada seção.
function secoes() {
  const usados = new Set(), v = GRUPOS.map(([nome, ids]) => [nome, ids.map((id) => FANTASIAS.findIndex((F) => F.id === id)).filter((i) => i >= 0 && !usados.has(i) && usados.add(i))]);
  v.push(['Recém-chegados', FANTASIAS.map((_, i) => i).filter((i) => !usados.has(i))]);
  return v.filter(([, is]) => is.length);
}
const PROGRESSO = {
  tudo: false, // true: todos os personagens liberados, sem pedir as conquistas do campo "trava"
  s: null,
  ler() {
    let q = null; try { q = JSON.parse(localStorage.getItem('progresso')); } catch {}
    q = q && typeof q === 'object' ? q : {};
    const n = (v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0), provas = {};
    for (const [k, v] of Object.entries(q.provas || {})) provas[k] = n(v);
    this.s = { coroas: n(q.coroas), partidas: n(q.partidas), rodadas: n(q.rodadas), vitorias: n(q.vitorias), abates: n(q.abates), provas, vistos: Array.isArray(q.vistos) ? q.vistos : [], novos: Array.isArray(q.novos) ? q.novos : [] };
  },
  gravar() { try { localStorage.setItem('progresso', JSON.stringify(this.s)); } catch {} },
  quanto(i) { i %= ELA; const t = FANTASIAS[i].trava; return t ? Math.min(t.meta, t.v(this.s) || 0) : 0; },
  livre(i) { i %= ELA; const F = FANTASIAS[i]; return !!F && (this.tudo || !F.trava || this.quanto(i) >= F.trava.meta); },
  sorteia() { const v = FANTASIAS.map((_, i) => i).filter((i) => this.livre(i)); return v[Math.random() * v.length | 0]; },
  total() { return FANTASIAS.filter((_, i) => this.livre(i)).length; },
  // Soma o que a TV mandou e devolve os índices recém-desbloqueados. Cada aviso só conta uma vez.
  soma(e) {
    if (!e || typeof e.n !== 'string') return [];
    this.ler(); const s = this.s; if (s.vistos.includes(e.n)) return [];
    s.vistos.push(e.n); s.vistos = s.vistos.slice(-120);
    const antes = FANTASIAS.map((_, i) => this.livre(i));
    if (e.k === 'rodada') { s.rodadas++; s.abates += Math.max(0, e.abates | 0); if (e.venceu) s.vitorias++; if (e.pedaco) s.provas[e.prova] = (s.provas[e.prova] || 0) + 1; }
    if (e.k === 'fim') { s.partidas++; if (e.venceu && e.jogo === 'rei') s.coroas++; }
    const novos = FANTASIAS.map((_, i) => i).filter((i) => !antes[i] && this.livre(i));
    for (const i of novos) s.novos.push(FANTASIAS[i].id);
    this.gravar(); return novos;
  },
  novo(i) { i %= ELA; return this.s.novos.includes(FANTASIAS[i].id); },
  viu(i) { i %= ELA; if (!this.novo(i)) return; this.ler(); this.s.novos = this.s.novos.filter((k) => k !== FANTASIAS[i].id); this.gravar(); },
};
PROGRESSO.ler();
