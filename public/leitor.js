'use strict';
// Lê o QR code da TV com a câmera, na tela de entrada. Só aproveita o código da sala: nunca abre o endereço lido.
const LEITOR = {
  fluxo: null, relogio: 0, vez: 0,
  pode: !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia), // só existe em site https
  codigo(t) { const m = /[?&]s=([a-z0-9]{6})(?![a-z0-9])/i.exec(t || ''); return m ? m[1].toUpperCase() : ''; },
  carrega() {
    return window.jsQR ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  },
  async abre(achou) {
    const vez = ++this.vez, v = $('l-video'), dica = (t) => { $('l-dica').textContent = t; };
    $('leitor').hidden = false; dica('Abrindo a câmera...'); $('l-fecha').focus();
    try {
      const [f] = await Promise.all([navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } } }).then((q) => { if (vez !== this.vez) { q.getTracks().forEach((x) => x.stop()); throw 0; } return this.fluxo = q; }), this.carrega()]);
      v.srcObject = f; await v.play();
    } catch (e) {
      if (vez !== this.vez) return; // fechou antes de a câmera abrir
      this.solta();
      return dica(e && e.name === 'NotAllowedError' ? 'A câmera está bloqueada. Libere nas permissões do navegador ou digite o código da sala.' : e && e.name === 'NotFoundError' ? 'Não achei câmera neste aparelho. Digite o código da sala.' : 'A câmera não abriu. Digite o código da sala.');
    }
    if (vez !== this.vez) return;
    dica('Aponte para o QR code da TV');
    const cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true });
    const olha = () => {
      if (vez !== this.vez) return;
      if (v.videoWidth) {
        // Só o quadrado que aparece na mira, sem perder detalhe.
        const l = Math.min(v.videoWidth, v.videoHeight), t = Math.min(800, l); if (cv.width !== t) cv.width = cv.height = t;
        g.drawImage(v, (v.videoWidth - l) / 2, (v.videoHeight - l) / 2, l, l, 0, 0, t, t);
        const r = jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }), c = r && this.codigo(r.data);
        if (c) { if (navigator.vibrate) navigator.vibrate(60); this.fecha(); return achou(c); }
        if (r && r.data) dica('Esse QR code não é de uma sala da Festa na Laje');
      }
      this.relogio = setTimeout(olha, 120);
    };
    olha();
  },
  solta() { clearTimeout(this.relogio); if (this.fluxo) this.fluxo.getTracks().forEach((x) => x.stop()); this.fluxo = null; $('l-video').srcObject = null; },
  fecha() { this.vez++; this.solta(); $('leitor').hidden = true; },
};
