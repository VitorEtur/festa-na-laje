'use strict';
// Tira a foto de cada prova que aparece na seleção do celular (public/fotos/).
// Rode quando criar uma prova nova. Precisa do Playwright e do jogo aberto:
// A foto da Travessia sai grande (desenho liso): reduza para 256 cores (Pillow: quantize com method=1, kmeans=3) e confira as cores antes de publicar.
//   node server.js   e, em outro terminal,   node site-online/fotos.js http://localhost:3000
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const out = path.join(__dirname, '..', 'public', 'fotos');

(async () => {
  const b = await chromium.launch(), tv = await b.newPage({ viewport: { width: 960, height: 540 } });
  await tv.goto(process.argv[2] || 'http://localhost:3000');
  await tv.waitForFunction(() => { try { return !!room; } catch { return false; } });
  const fotos = await tv.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    const LW = 176, LH = 99, saida = {};
    // O que tem de aparecer em cada foto, em coordenadas da tela.
    const foco = {
      chuva: (J) => J.booms.filter((q) => q.t > .04 && q.t < .14), chinelo: (J) => J.shoes.filter((q) => !q.stuck && q.t > .12 && vivos().every((p) => Math.hypot(p.x - q.x, p.y - q.y) > 22)),
      base: (J) => (J.ossos.length > 2 && J.t > 8 ? [{ x: 240, y: 140 }] : []),
      corrida: (J) => J.saws.filter((q) => q.x > J.camX + 90 && q.x < J.camX + 300).map((q) => ({ x: q.x - J.camX, y: 150 })), trator: (J) => (J.camX > 200 && J.becos.some((q) => q.c0 * 16 < J.camX + 120 && q.c1 * 16 > J.camX + 60) ? [{ x: 88, y: 130 }] : []),
      enchente: (J) => (J.flood ? vivos().filter((p) => J.flood - p.y < 90).map((p) => ({ x: p.x, y: 190 })) : []),
      rojao: (J) => J.bombs.map((q) => q.by), segura: (J) => (J.prize && J.prize.by ? [J.prize.by] : []),
      piso: (J) => J.crumbs.filter((c) => c.vy < 160 && c.vy > 40), moedas: (J) => J.coins.filter((c) => J.coins.some((d) => d !== c && Math.hypot(c.x - d.x, c.y - d.y) < 80)),
      pombo: (J) => J.voo.torres.filter((q) => q.x > 90 && q.x < 200).map((q) => ({ x: q.x + 12, y: q.y + q.alto / 2 - 18 })), jato: (J) => (J.teto > 40 ? vivos().filter((p) => p.jato).map((p) => ({ x: p.x, y: J.teto + 24 })) : []),
      travessia: (J) => (J.rua.cam > 5 ? [{ x: 240, y: 150 }] : []),
      pinta: (J) => (J.tinta.size > 24 ? vivos() : []), baile: (J) => (J.som.faz === 'parou' ? [{ x: 150, y: 206 }] : []), pipa: () => vivos().filter((p) => p.dash > 0).map((p) => ({ x: p.x, y: 130 })), gol: (J) => J.bolas.filter((q) => q.espera <= 0 && q.y > 170 && (q.x < 130 || q.x > 350)).map((q) => ({ x: q.x, y: 200 })),
      treta: () => (tiles.some((t) => t.s === 2) ? vivos() : []),
      pisao: () => vivos().filter((p) => p.squash > .05), varal: (J) => J.wires.filter((w) => w.wait <= 0).map((w) => ({ x: w.x, y: w.floor - 40 })),
    };
    const c = document.createElement('canvas'), g2 = c.getContext('2d');
    PROVAS.forEach((m, n) => {
      let sd = 7 + n * 1013, melhor = -1; // sorteio fixo: a foto sai sempre igual
      Math.random = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      const w = m.id === 'fuga' || m.id === 'trator' || m.larga ? 288 : LW, h = m.id === 'fuga' || m.id === 'trator' || m.larga ? 162 : LH; const k = m.fina ? RUA.E : 1; c.width = w * k; c.height = h * k;
      for (let r = 0; r < 24; r++) {
        REI.only = m.id; REI.series = null; players = []; parts = []; leu = m.id;
        while (players.length < 5) newPlayer('b' + Math.random(), 'B', true);
        players.forEach((p, i) => { p.fant = [1, 0, 5, 7, 14][i]; p.skin = [1, 0, 2, 3, 6][i]; p.score = 0; p.bot = true; });
        players[0].bot = false; startRound(); players[0].bot = true;
        for (let i = 0; i < 1500 && phase !== 'end' && phase !== 'champ'; i++) {
          step(1 / 60);
          if (phase !== 'play' || i % 3 || REI.t < 1) continue;
          let x, y, nota;
          if (m.id === 'fuga') {
            const perto = REI.fuga.objs.some((o) => o.z > 7 && o.z < 9 && o.t !== 'buraco') && REI.fuga.objs.some((o) => o.z > 18);
            x = 48; y = 54; nota = perto && vivos().every((p) => p.x > 80 && p.x < 304) ? vivos().filter((p) => p.fy3 > .3).length + vivos().length : -1;
          } else {
            const f = (foco[m.id] ? foco[m.id](REI) : vivos())[0]; if (!f) continue;
            const cam = f.y > 216 ? REI.cam : 0;
            x = Math.max(0, Math.min(REI.W - w, Math.round(f.x - w / 2))); y = Math.max(0, Math.min(REI.H - h, Math.round(f.y - cam - h * .55)));
            const dentro = vivos().filter((p) => p.x - REI.camX > x + 14 && p.x - REI.camX < x + w - 14 && p.y - REI.cam - (m.climb ? 30 : 0) > y + 20 && p.y - REI.cam - (m.climb ? 30 : 0) < y + h - 8);
            const juntos = dentro.filter((p) => dentro.some((q) => q !== p && Math.hypot(p.x - q.x, p.y - q.y) < 22)).length;
            nota = dentro.length * 2 - juntos + (m.id === 'piso' ? REI.crumbs.filter((q) => q.x > x && q.x < x + w - 16 && q.y > y && q.y < y + h - 16).length * 1.5 : 0);
          }
          if (nota <= melhor) continue;
          melhor = nota; shake = 0; players.forEach((p) => { p.safe = 0; }); REI.theme = n % 4;
          const sobe = m.climb ? 30 : 0; REI.cam += sobe; draw(); REI.cam -= sobe; // mostra mais água
          g2.drawImage(cv, x * k, y * k, w * k, h * k, 0, 0, w * k, h * k); saida[m.id] = c.toDataURL('image/png');
        }
      }
    });
    return saida;
  });
  fs.mkdirSync(out, { recursive: true });
  for (const [id, url] of Object.entries(fotos)) fs.writeFileSync(path.join(out, id + '.png'), Buffer.from(url.split(',')[1], 'base64'));
  console.log(Object.keys(fotos).length + ' fotos');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
