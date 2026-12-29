'use strict';
// Faz o papel do server.js sem servidor: TV e celulares se ligam direto (WebRTC).
// O PeerJS só apresenta um ao outro; depois os comandos vão de aparelho para aparelho.
window.GameSocket = class {
  constructor() {
    this.readyState = 0; this.conns = new Map(); this.last = Date.now();
    setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen(); }, 0);
  }
  give(m) { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: m }); }
  close() { this.end(false); }
  end(tell = true) {
    if (this.readyState > 1) return;
    this.readyState = 3; clearInterval(this.watch); clearTimeout(this.wait);
    if (this.peer) this.peer.destroy();
    if (tell && this.onclose) this.onclose({ code: 1006 });
  }
  send(text) { this.manda(JSON.parse(text)); }
  // Recebe o objeto direto: virar texto e voltar a cada toque custava caro na TV.
  manda(m) {
    if (m.t === 'host') this.host(m);
    else if (m.t === 'to') { const c = this.conns.get(m.id); if (c && c.open) c.send(m.m); }
    else if (m.t === 'fora') { const c = this.conns.get(m.id); if (c) { this.conns.delete(m.id); if (c.open) c.send({ t: 'err', msg: m.msg }); setTimeout(() => c.close(), 500); } } // expulso
    else if (m.t === 'join') this.join(m);
    else if (this.conn && this.conn.open) this.conn.send(m);
  }

  // ---------- TV ----------
  host(m, tries = 0) {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const code = tries < 4 && /^[A-Z]{6}$/.test(m.code || '') ? m.code
      : Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => abc[b % abc.length]).join('');
    const peer = this.peer = new Peer('festa-na-laje-' + code, window.PEER_OPTS);
    let opened = false;
    peer.on('open', () => {
      if (opened) return;
      opened = true;
      this.give({ t: 'room', code, key: 'p2p', base: new URL('.', location.href).href.replace(/\/$/, '') });
    });
    peer.on('connection', (c) => this.guest(c));
    // Perder o PeerJS não derruba quem já está jogando; só impede gente nova de entrar.
    peer.on('disconnected', () => setTimeout(() => { if (opened && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 2000));
    peer.on('error', (e) => {
      if (opened) return;
      peer.destroy();
      // Ao recarregar a TV, o código antigo demora um pouco para ser liberado.
      if (e.type === 'unavailable-id') setTimeout(() => { if (this.readyState === 1) this.host(m, tries + 1); }, 1200);
      else this.end();
    });
    this.watch = this.watch || setInterval(() => { for (const [id, c] of this.conns) if (Date.now() - c.last > 6000) this.gone(id, c); }, 1000);
  }
  guest(c) {
    let id = null;
    c.on('data', (m) => {
      if (!m || typeof m !== 'object') return;
      c.last = Date.now();
      if (id) { if (this.conns.get(id) === c && ['in', 'btn', 'cmd', 'ping'].includes(m.t)) this.give({ ...m, id }); return; }
      if (m.t !== 'join' || !/^[0-9a-f]{32}$/.test(m.id)) return;
      const old = this.conns.get(m.id);
      if (!old && this.conns.size >= 6) { c.send({ t: 'err', msg: 'A sala já está cheia (6 jogadores).' }); return; }
      id = m.id; this.conns.set(id, c);
      if (old) old.close();
      c.send({ t: 'joined', tv: true });
      this.give({ t: 'join', id, name: String(m.name || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 10) || 'Jogador' });
    });
    c.on('close', () => { if (id) this.gone(id, c); });
    c.on('error', () => {});
  }
  gone(id, c) { if (this.conns.get(id) !== c) return; this.conns.delete(id); c.close(); this.give({ t: 'leave', id }); }

  // ---------- celular ----------
  join(m) {
    const peer = this.peer = new Peer(window.PEER_OPTS);
    this.wait = setTimeout(() => this.end(), 15000);
    peer.on('open', () => {
      if (this.conn) return;
      const c = this.conn = peer.connect('festa-na-laje-' + m.code, { reliable: true, serialization: 'json' });
      c.on('open', () => { clearTimeout(this.wait); this.last = Date.now(); c.send(m); this.watch = setInterval(() => { if (Date.now() - this.last > 6000) this.end(); }, 1000); });
      c.on('data', (d) => { this.last = Date.now(); if (d.t === 'joined') window.jaEntrou = true; this.give(d); });
      c.on('close', () => this.end());
      c.on('error', () => this.end());
    });
    peer.on('error', (e) => {
      if (this.conn && this.conn.open) return;
      if (e.type === 'peer-unavailable' && !window.jaEntrou) this.give({ t: 'err', msg: 'Sala não encontrada. Confere o código na TV.' });
      else this.end();
    });
  }
};
