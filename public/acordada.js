'use strict';
// Não deixa a TV entrar na tela de descanso enquanto o jogo está aberto.
// Três caminhos, porque cada navegador de TV aceita um: pedido oficial (wakeLock),
// vídeo mudo atrás do jogo e tela cheia ao apertar OK.
const ACORDADA = {
  SOZINHA: 30 * 60 * 1000, // sem nenhum celular por esse tempo, a TV pode descansar
  lock: null, asking: false, video: null, seen: Date.now(),
  start() {
    const v = this.video = document.createElement('video');
    v.muted = v.loop = v.playsInline = true; v.setAttribute('aria-hidden', 'true');
    v.disableRemotePlayback = true;
    v.style.cssText = 'position:fixed;left:0;top:0;width:100%;height:100%;object-fit:cover;z-index:-1;pointer-events:none';
    for (const t of ['mp4', 'webm']) { const s = document.createElement('source'); s.src = `vendor/acordada.${t}`; s.type = `video/${t}`; v.append(s); }
    document.body.append(v);
    this.tick(); setInterval(() => this.tick(), 15000);
    document.addEventListener('visibilitychange', () => this.tick());
    const tap = () => { this.seen = Date.now(); this.tick(); };
    addEventListener('pointerup', () => { tap(); this.full(); });
    addEventListener('keydown', (e) => { tap(); if (e.key === 'Enter') this.full(); });
  },
  full() {
    if (window.localPad) return; // no PC quem cuida da tela cheia é o pc.js (tecla F)
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  },
  tick() {
    if (leader()) this.seen = Date.now();
    if (Date.now() - this.seen > this.SOZINHA) {
      if (this.lock) this.lock.release().catch(() => {});
      this.video.pause(); return;
    }
    if (document.hidden) { this.video.pause(); return; }
    if (this.video.paused) this.video.play().catch(() => {});
    if (!navigator.wakeLock || this.lock || this.asking) return;
    this.asking = true;
    navigator.wakeLock.request('screen').then((l) => {
      this.lock = l; l.addEventListener('release', () => { this.lock = null; });
    }).catch(() => {}).then(() => { this.asking = false; });
  },
};
ACORDADA.start();
