'use strict';
// Faz o papel do server.js usando a "room" das páginas do claude.ai.
// Só presença: cada celular publica o próprio controle, a TV publica o estado de cada um.
window.GameSocket = class {
  constructor() {
    this.readyState = 0; this.pads = {}; this.seen = new Map(); this.mine = {}; this.n = 0; this.tvOn = false;
    window.salaPronta.then((room) => {
      if (!room || this.readyState > 1) return;
      this.room = room;
      const off = room.onConnection((on) => {
        if (!on || this.readyState) return;
        this.readyState = 1; this.onopen && this.onopen();
        room.onPeers(({ peers }) => this.readyState === 1 && this.look(peers), () => window.salaCaiu());
      }, () => window.salaCaiu());
      this.off = off;
    });
  }
  give(m) { if (this.onmessage) this.onmessage({ data: JSON.stringify(m) }); }
  put(p) { this.room.presence(p).catch(() => {}); }
  close() { if (this.readyState === 1) this.put({ role: null }); this.readyState = 3; }

  send(text) {
    const m = JSON.parse(text);
    if (m.t === 'host') { this.role = 'tv'; this.put({ role: 'tv', since: Date.now(), pads: this.pads }); this.give({ t: 'room', code: 'TV', key: '', link: window.LINK_CONTROLE }); this.look(this.room.peers()); }
    else if (m.t === 'to') {
      const p = this.pads[m.id] || (this.pads[m.id] = {});
      if (m.m.t === 'state') p.s = m.m; else if (m.m.t === 'buzz') p.b = { n: ++this.n, ms: m.m.ms }; else if (m.m.t === 'pong') p.p = m.m.ts;
      this.put({ pads: this.pads });
    }
    else if (m.t === 'fora') { (this.pads[m.id] || (this.pads[m.id] = {})).k = m.msg; this.put({ pads: this.pads }); }
    else if (m.t === 'join') { this.role = 'pad'; this.id = m.id; this.put({ role: 'pad', pid: m.id, name: m.name, x: 0, y: 0, n: 0, c: null, ping: 0 }); this.look(this.room.peers()); this.give({ t: 'joined', tv: this.tvOn }); }
    else if (m.t === 'in') this.put({ x: m.x, y: m.y, j: m.j, jn: m.jn });
    else if (m.t === 'btn') this.put({ n: ++this.n });
    else if (m.t === 'cmd') this.put({ c: { n: ++this.n, c: m.c } });
    else if (m.t === 'ping') this.put({ ping: m.ts });
  }
  look(peers) { if (this.role === 'tv') this.lookPads(peers); else if (this.role === 'pad') this.lookTv(peers); }

  lookPads(peers) {
    const now = new Map();
    for (const q of peers) {
      const p = q.presence;
      if (p.role !== 'pad' || !/^[0-9a-f]{32}$/.test(p.pid)) continue;
      const other = now.get(p.pid);
      if (!other || q.updatedAt > other.updatedAt) now.set(p.pid, q);
    }
    for (const id of [...this.seen.keys()]) if (!now.has(id)) { this.seen.delete(id); delete this.pads[id]; this.give({ t: 'leave', id }); this.put({ pads: this.pads }); }
    for (const [id, q] of now) {
      const p = q.presence, old = this.seen.get(id);
      this.seen.set(id, q);
      if (!old && now.size > 6 && this.seen.size > 6) { this.seen.delete(id); continue; }
      if (!old || old.presence.name !== p.name) this.give({ t: 'join', id, name: String(p.name || 'Jogador').slice(0, 10) });
      if (!old || old.peer !== q.peer) continue; // primeira leitura desse aparelho: só guarda os contadores
      const o = old.presence;
      if (o.x !== p.x || o.y !== p.y || o.j !== p.j || o.jn !== p.jn) this.give({ t: 'in', id, x: p.x, y: p.y, j: p.j, jn: p.jn });
      if (o.n !== p.n) this.give({ t: 'btn', id });
      if (p.c && (!o.c || o.c.n !== p.c.n)) this.give({ t: 'cmd', id, c: p.c.c });
      if (o.ping !== p.ping) this.give({ t: 'ping', id, ts: p.ping });
    }
  }
  lookTv(peers) {
    let tv = null;
    for (const q of peers) if (q.presence.role === 'tv' && (!tv || q.presence.since > tv.presence.since)) tv = q;
    if (!!tv !== this.tvOn) { this.tvOn = !!tv; this.give({ t: 'tv', on: this.tvOn }); }
    const me = tv && tv.presence.pads && tv.presence.pads[this.id];
    if (!me) return;
    if (me.k) { this.give({ t: 'err', msg: me.k }); return; }
    const s = JSON.stringify(me.s), o = this.mine;
    if (me.s && s !== o.s && COLORS[me.s.skin] && fantasia(me.s.fant)) this.give(me.s);
    if (me.b && o.s && (!o.b || o.b.n !== me.b.n)) this.give({ t: 'buzz', ms: me.b.ms });
    if (me.p && me.p !== o.p) this.give({ t: 'pong', ts: me.p });
    this.mine = { s, b: me.b, p: me.p };
  }
};
