'use strict';
// Funk em 8 bits, tocado na hora (sem arquivo de áudio). Cada compasso tem 16 passos.
const MUSICA = {
  on: true, volume: .5, next: 0, i: 0, song: null, out: null,
  // Tamborzão: tum, tcha, tcha, tum-tum, tcha.
  beat: { tum: 'x.......x.x.....', tcha: '...x..x.....x...', tom: '..............xx', chi: 'x.x.x.x.x.x.x.x.' },
  fill: { tum: 'x.......x.x.....', tcha: '...x..x.....x.xx', tom: '......x..x.x.x.x', chi: 'x.x.x.x.x.x.x.x.' },
  // Notas em semitons a partir da tônica; "." é silêncio.
  songs: {
    lobby: { bpm: 122, root: 45, bass: ['0..0..0.3...5...', '0..0..0.7...5...'], lead: ['................', '12..12..15..12..', '................', '10..12..7.......'], soft: true },
    a: { bpm: 132, root: 45, bass: ['0..0..0.0.0.3...', '0..0..0.0.0.5.3.'], lead: ['12..12.15.12.10.', '12..12.15.17.15.', '19..17.15.12.10.', '12..10.7..7.....'] },
    b: { bpm: 136, root: 43, bass: ['0..0..0.8.8.7...', '0..0..0.5.5.7...'], lead: ['7..8..7..3..7...', '7..8..7..12.....', '12.11.12.8..7...', '3..5..7..0......'] },
    c: { bpm: 140, root: 48, bass: ['0..0..0.0.0.10..', '8..8..8.7.7.7...'], lead: ['0.12.0.12.10.12.', '15..12..10..7...', '0.12.0.12.15.17.', '19..15..12......'] },
    // Jingle Bells (J. Pierpont, 1857, domínio público) em batida de funk. inteira: a melodia entra desde o começo.
    natal: { bpm: 138, root: 48, inteira: true,
      bass: ['0..0..0.0.0.7...', '0..0..0.7.7.0...', '0..0..0.7.7.7...', '0..0..0.0.0.3.4.', '5..5..5.5.5.0...', '0..0..0.0.0.2...', '2..2..2.2.2.2...', '7..7..7.7.7.7...', '0..0..0.0.0.7...', '0..0..0.7.7.0...', '0..0..0.7.7.7...', '0..0..0.0.0.3.4.', '5..5..5.5.5.0...', '0..0..0.0.0.7...', '7..7..7.7.7.7...', '0..0..0.7.7.0...'],
      lead: ['4...4...4.......', '4...4...4.......', '4...7...0.....2.', '4...............', '5...5...5.....5.', '5...4...4...4.4.', '4...2...2...4...', '2.......7.......', '4...4...4.......', '4...4...4.......', '4...7...0.....2.', '4...............', '5...5...5.....5.', '5...4...4...4.4.', '7...7...5...2...', '0...............'] },
    rei: { bpm: 126, root: 48, bass: ['0..0..0.5.5.7...', '0..0..0.7.7.0...'], lead: ['12..16..19..16..', '17..16..14..12..', '12..16..19..24..', '19..19..24......'] },
  },
  // "12..15" vira [12, _, _, 15...]: número ocupa um passo só.
  notes(s) { return this.memo[s] || (this.memo[s] = (() => { const o = []; for (const m of s.matchAll(/\d+|\./g)) { o.push(m[0] === '.' ? null : +m[0]); } while (o.length < 16) o.push(null); return o.slice(0, 16); })()); },
  memo: {},

  // De dezembro ao Dia de Reis, a sala de espera toca a de Natal.
  sala(d = new Date()) { return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6) ? 'natal' : 'lobby'; },
  // Nomes no menu de quem manda. escolha: '' sorteia; 'nada' desliga; ou uma música, que toca na sala e nas partidas.
  nomes: { lobby: 'Sala de Espera', a: 'Funk da Laje', b: 'Baile na Rua', c: 'Pancadão', natal: 'Dingo Béu (Natal)', rei: 'Rei da Laje' },
  escolha: '', antes: '', n: 0,
  lista() { return [['', 'Sortear'], ...Object.entries(this.nomes), ['nada', 'Sem música']]; },
  escolhe(k, fase) {
    if (!this.lista().some(([v]) => v === k)) return;
    if (this.escolha !== 'nada') this.antes = this.escolha;
    this.escolha = k; if ((k !== 'nada') !== this.on) this.toggle(); this.fase(fase);
    try { localStorage.setItem('musica', k); } catch {}
  },
  // Música certa para cada momento. nova: começou outra rodada, pode trocar.
  fase(f, nova) {
    const fixa = this.nomes[this.escolha] && this.escolha;
    if (f === 'champ') this.play('rei'); else if (fixa) this.play(fixa); else if (f === 'lobby' || f === 'ready') this.play(this.sala());
    else if (nova || !this.rodada) { const v = this.sala() === 'natal' ? ['a', 'b', 'natal', 'c'] : ['a', 'b', 'c']; this.play(this.rodada = v[this.n++ % v.length]); } else this.play(this.rodada);
  },
  play(name) { if (this.song !== name) { this.song = name; this.i = 0; } },
  toggle() { this.on = !this.on; if (this.out) this.out.gain.value = this.on ? this.volume : 0; },
  tick() {
    if (!audio || audio.state !== 'running' || !this.song) { this.next = 0; return; }
    if (!this.out) {
      this.out = audio.createGain(); this.out.gain.value = this.on ? this.volume : 0; this.out.connect(audio.destination);
      const n = audio.sampleRate * .3 | 0; this.noise = audio.createBuffer(1, n, audio.sampleRate);
      const d = this.noise.getChannelData(0); let v = 0; for (let i = 0; i < n; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; }
    }
    if (this.next < audio.currentTime) this.next = audio.currentTime + .05;
    if (!this.on || this.quieta) { this.next = 0; return; }
    while (this.next < audio.currentTime + .25) {
      const s = this.songs[this.song]; this.at(s, this.i++, this.next);
      this.next += 15 / (s.bpm * (this.fast ? 1.12 : 1));
    }
  },
  at(s, i, t) {
    const k = i % 16, bar = i >> 4, drums = bar % 8 === 7 ? this.fill : this.beat, hz = (n) => 440 * 2 ** ((n - 69) / 12), hush = s.soft ? .6 : 1;
    if (drums.tum[k] === 'x') this.tone(150, 42, t, .16, 'sine', .55 * hush);
    if (drums.tcha[k] === 'x') { this.hiss(t, .11, .2 * hush, 1400); this.tone(330, 160, t, .07, 'triangle', .22 * hush); }
    if (drums.tom[k] === 'x') this.tone(240 - k * 5, 110, t, .1, 'triangle', .28 * hush);
    if (drums.chi[k] === 'x' && !s.soft) this.hiss(t, .025, .05, 6000);
    const b = this.notes(s.bass[bar % s.bass.length])[k];
    if (b !== null) this.tone(hz(s.root + b), hz(s.root + b), t, .13, 'triangle', .3 * hush);
    if (bar % 16 < 4 && !s.soft && !s.inteira && s !== this.songs.rei) return; // começa só na batida
    const l = this.notes(s.lead[bar % s.lead.length])[k];
    if (l !== null) { this.tone(hz(s.root + 12 + l), hz(s.root + 12 + l), t, .14, 'square', .075 * hush); this.tone(hz(s.root + 12 + l), hz(s.root + 12 + l), t + .18, .1, 'square', .025 * hush); }
  },
  tone(f0, f1, t, len, type, vol) {
    const o = audio.createOscillator(), v = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len);
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(v).connect(this.out); o.start(t); o.stop(t + len);
  },
  hiss(t, len, vol, freq) {
    const n = audio.createBufferSource(), f = audio.createBiquadFilter(), v = audio.createGain();
    n.buffer = this.noise; f.type = 'highpass'; f.frequency.value = freq;
    v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len);
    n.connect(f).connect(v).connect(this.out); n.start(t); n.stop(t + len);
  },
};
try { const k = localStorage.getItem('musica'); if (k && MUSICA.lista().some(([v]) => v === k)) { MUSICA.escolha = k; MUSICA.on = k !== 'nada'; } } catch {}
setInterval(() => MUSICA.tick(), 60);
