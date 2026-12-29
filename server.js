'use strict';
// Servidor: entrega as páginas e repassa mensagens entre a TV e os celulares.
// O jogo em si roda na página da TV (public/tv.js).
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 3000;
const MAX_PLAYERS = 6;
const ROOM_TTL = 10 * 60 * 1000; // sala sem TV por 10 min é apagada
const PUBLIC = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.png': 'image/png', '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8',
};

// ---------- endereço na rede local ----------
function lanAddresses() {
  const virtual = /virtual|vethernet|vmware|vbox|docker|wsl|hyper-v|tailscale|zerotier|vpn|^br-|^veth|^tun|^utun/i;
  const found = [];
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const a of list) {
      if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
      let score = virtual.test(name) ? 100 : 0;
      if (!a.address.startsWith('192.168.')) score += a.address.startsWith('10.') ? 1 : 2;
      found.push({ address: a.address, name, score });
    }
  }
  return found.sort((a, b) => a.score - b.score);
}

// ---------- arquivos ----------
const server = http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400).end(); return; }
  if (url === '/') url = '/tv.html';
  if (url === '/j') url = '/controle.html';
  if (url === '/pc' || url === '/pc/') url = '/pc.html';
  const file = path.normalize(path.join(PUBLIC, url));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403).end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não achei essa página.'); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ---------- salas ----------
const rooms = new Map(); // código -> { code, key, tv, phones: Map(id -> {ws, name}), emptySince }
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function newCode() {
  let code;
  do code = Array.from({ length: 6 }, () => LETTERS[crypto.randomInt(LETTERS.length)]).join('');
  while (rooms.has(code));
  return code;
}
const send = (ws, m) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(m)); };
const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 10) || 'Jogador';

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });

wss.on('connection', (ws) => {
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('error', () => {});
  ws.on('message', (raw) => {
    let m;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (ws.role === 'tv') return fromTv(ws, m);
    if (ws.role === 'phone') return send(ws.room.tv, { ...m, id: ws.id });
    if (m.t === 'host') return hostRoom(ws, m);
    if (m.t === 'join') return joinRoom(ws, m);
  });
  ws.on('close', () => {
    const room = ws.room;
    if (!room) return;
    if (ws.role === 'tv' && room.tv === ws) {
      room.tv = null;
      room.emptySince = Date.now();
      for (const p of room.phones.values()) send(p.ws, { t: 'tv', on: false });
    }
    if (ws.role === 'phone' && room.phones.get(ws.id)?.ws === ws) {
      room.phones.delete(ws.id);
      send(room.tv, { t: 'leave', id: ws.id });
    }
  });
});

function hostRoom(ws, m) {
  let room = rooms.get(m.code);
  if (!room || room.key !== m.key) {
    room = { code: newCode(), key: crypto.randomUUID(), tv: null, phones: new Map(), emptySince: 0 };
    rooms.set(room.code, room);
  }
  const old = room.tv;
  ws.role = 'tv'; ws.room = room; room.tv = ws;
  if (old) old.close(4000, 'outra TV assumiu');
  send(ws, { t: 'room', code: room.code, key: room.key, lan: lanAddresses()[0]?.address || null, port: PORT });
  for (const [id, p] of room.phones) {
    send(ws, { t: 'join', id, name: p.name });
    send(p.ws, { t: 'tv', on: true });
  }
}

function joinRoom(ws, m) {
  const room = rooms.get(String(m.code || '').toUpperCase());
  const id = String(m.id || '');
  if (!room) return send(ws, { t: 'err', msg: 'Sala não encontrada. Confere o código na TV.' });
  if (!/^[\w-]{8,64}$/.test(id)) return send(ws, { t: 'err', msg: 'Não consegui te identificar. Recarrega a página.' });
  const before = room.phones.get(id);
  if (!before && room.phones.size >= MAX_PLAYERS) return send(ws, { t: 'err', msg: 'A sala já está cheia (6 jogadores).' });
  const name = cleanName(m.name);
  ws.role = 'phone'; ws.room = room; ws.id = id;
  room.phones.set(id, { ws, name });
  if (before) before.ws.close(4000, 'abriu em outra aba');
  send(ws, { t: 'joined', code: room.code, tv: !!room.tv });
  send(room.tv, { t: 'join', id, name });
}

function fromTv(ws, m) {
  if (m.t === 'to') send(ws.room.phones.get(m.id)?.ws, m.m);
  else if (m.t === 'fora') { // expulso, ou tentando voltar depois de expulso
    const p = ws.room.phones.get(m.id); if (!p) return;
    ws.room.phones.delete(m.id); p.ws.role = 'fora'; send(p.ws, { t: 'err', msg: m.msg }); p.ws.close(4002, 'fora da sala');
  }
  else if (m.t === 'all') for (const p of ws.room.phones.values()) send(p.ws, m.m);
}

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
  for (const r of rooms.values()) {
    if (!r.tv && Date.now() - r.emptySince > ROOM_TTL) {
      rooms.delete(r.code);
      for (const p of r.phones.values()) p.ws.close(4001, 'sala encerrada');
    }
  }
}, 5000);

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`\n  A porta ${PORT} já está em uso. O jogo já está aberto em outra janela?\n`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  const ips = lanAddresses();
  console.log('\n  FESTA NA LAJE no ar!\n');
  console.log(`  Neste computador:  http://localhost:${PORT}`);
  if (ips[0]) console.log(`  Na TV:             http://${ips[0].address}:${PORT}`);
  if (ips.length > 1) console.log(`  Se não abrir, tenta: ${ips.slice(1).map((i) => `http://${i.address}:${PORT} (${i.name})`).join(', ')}`);
  console.log('\n  Os celulares entram pelo QR code da tela.  Ctrl+C fecha.\n');
});
