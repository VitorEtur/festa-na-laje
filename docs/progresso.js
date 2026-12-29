'use strict';
// Progresso do jogador: fica guardado neste aparelho (localStorage). A TV manda o que aconteceu ("feito")
// e aqui a gente soma e descobre o que desbloqueou. As condições estão em FANTASIAS (sprites.js), no campo "trava".
const PROGRESSO = {
  tudo: true, // todos os personagens liberados. false: volta a pedir as conquistas do campo "trava"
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
