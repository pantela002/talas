import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { randomInt } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { execFile } from 'node:child_process';
import QRCode from 'qrcode';
import { WebSocket, WebSocketServer } from 'ws';
import { library } from './library.mjs';
import { GameError, Room } from './room.mjs';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
function roomCode(rooms) {
  let code;
  do {
    code = Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('');
  } while (rooms.has(code));
  return code;
}

function localAddresses() {
  const addresses = [];
  for (const [label, items] of Object.entries(networkInterfaces())) {
    for (const item of items) {
      if (item.family !== 'IPv4' || item.internal || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(item.address)) continue;
      addresses.push({ label, ip: item.address });
    }
  }
  const rank = a => /wi-?fi|wlan/i.test(a.label) ? 0 : /virtual|vethernet|vpn|vmware/i.test(a.label) ? 2 : 1;
  return addresses.sort((a, b) => rank(a) - rank(b));
}

function assets() {
  const files = new Map();
  const types = {
    js: 'text/javascript', html: 'text/html', css: 'text/css', svg: 'image/svg+xml',
    woff2: 'font/woff2', webmanifest: 'application/manifest+json'
  };
  function add(route, path) {
    const type = types[path.split('.').at(-1)];
    files.set(route, { type, data: readFileSync(new URL(path, import.meta.url)) });
  }
  for (const file of ['index.html', 'controller.webmanifest', 'app.css', 'app.js', 'catalog.js', 'art.js', 'stage.js', 'water.js', 'arcade.js', 'tide.svg', 'logo.svg']) {
    add('/' + file, './public/' + file);
  }
  for (const lang of ['latin', 'latin-ext']) {
    add(`/title-${lang}.woff2`, `./node_modules/@fontsource/lilita-one/files/lilita-one-${lang}-400-normal.woff2`);
    add(`/text-${lang}.woff2`, `./node_modules/@fontsource-variable/nunito/files/nunito-${lang}-wght-normal.woff2`);
  }
  return files;
}

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}

function httpsOrigin(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.href !== `${url.origin}/`) {
    throw new Error('Javna adresa mora biti HTTPS adresa bez putanje, npr. https://igra.example.com');
  }
  return url.origin;
}

export function station({ bind, deck, publicUrl, railwayDomain, hosted = false }) {
  const files = assets();
  const practiceDeck = library();
  const rooms = new Map();
  const links = new Map();
  const canonical = publicUrl ? httpsOrigin(publicUrl) : null;
  const railway = railwayDomain ? httpsOrigin(`https://${railwayDomain}`) : null;

  function addresses(origin) {
    const base = canonical ?? origin ?? railway;
    if (base) return [{ base, label: 'Internet' }];
    if (hosted) throw new GameError('Uključi javni domen na Railway-u ili podesi PUBLIC_URL.');
    const values = bind === '127.0.0.1' ? [] : localAddresses();
    if (!values.length) values.push({ ip: '127.0.0.1', label: 'Samo ovaj računar' });
    return values.map(({ ip, label }) => ({ base: `http://${ip}:${server.address().port}`, label }));
  }

  const server = createServer(async (req, res) => {
    const path = req.url.split('?')[0];
    const asset = files.get(['/', '/join', '/test', '/test/'].includes(path) ? '/index.html' : path);
    res.setHeader('Cache-Control', 'no-store');
    if (path === '/health') {
      res.setHeader('Content-Type', 'application/json');
      return res.end('{"status":"ok"}');
    }
    if (asset) {
      res.setHeader('Content-Type', asset.type + (asset.type.startsWith('text/') ? '; charset=utf-8' : ''));
      return res.end(asset.data);
    }
    const match = path.match(/^\/invite\/([A-Z]{4})\/(\d+)$/);
    const target = match && rooms.get(match[1])?.links[Number(match[2])];
    if (target) {
      try {
        const qr = await QRCode.toString(target.invite, {
          type: 'svg', margin: 4, errorCorrectionLevel: 'M', color: { dark: '#14173c', light: '#ffffff' }
        });
        res.setHeader('Content-Type', 'image/svg+xml');
        return res.end(qr);
      } catch (err) {
        console.error('QR:', err);
        res.statusCode = 500;
        return res.end('QR kod nije dostupan.');
      }
    }
    res.statusCode = 404;
    res.end('Nije pronađeno.');
  });
  const sockets = new WebSocketServer({ server, path: '/live', maxPayload: 2048 });

  function state(room) {
    for (const [ws, link] of links) {
      if (link.room !== room) continue;
      const data = room.state(link.seat);
      if (data.tv) data.links = room.links;
      send(ws, data);
    }
  }

  function frame(room, tvOnly) {
    const snapshots = new Map();
    for (const [ws, link] of links) {
      if (link.room !== room || ws.bufferedAmount > 32768) continue;
      const tv = link.seat === room.tv;
      if (!tv && tvOnly) continue;
      const id = link.seat.playerId ?? link.seat.id;
      const key = room.current.personal ? id : tv;
      if (!snapshots.has(key)) {
        const view = room.phase === 'countdown' ? { left: room.left } : room.round.frame(tv, id);
        if (view.ink !== undefined) {
          const revision = `${room.rev}:${view.turn}:${view.ink}`;
          if (link.lastDrawing === revision) delete view.strokes;
          else link.lastDrawing = revision;
        }
        snapshots.set(key, { type: 'frame', rev: room.rev, ...view });
      }
      send(ws, snapshots.get(key));
    }
  }

  function end(room, reason, closedByHost = false) {
    for (const [socket, link] of links) {
      if (link.room !== room) continue;
      links.delete(socket);
      send(socket, { type: 'left', reason: closedByHost && link.seat === room.tv ? '' : reason });
    }
    rooms.delete(room.code);
  }

  function leave(ws, voluntary) {
    const link = links.get(ws);
    if (!link) return;
    const { room, seat } = link;
    if (voluntary && room.tv === seat) {
      end(room, 'Domaćin je zatvorio sobu.', true);
      return;
    }
    links.delete(ws);
    room.disconnect(seat);
    if (voluntary) {
      if (room.phase !== 'lobby') room.toLobby();
      room.people = room.people.filter(p => p !== seat);
      send(ws, { type: 'left' });
    }
    state(room);
  }

  function enter(ws, msg, origin) {
    let room, seat;
    if (msg.type === 'create') {
      if (rooms.size >= 64) throw new GameError('Sve sobe su zauzete. Zatvori neku pa probaj ponovo.');
      room = new Room(roomCode(rooms), msg.practice ? practiceDeck : deck, Boolean(msg.practice));
      room.links = room.practice ? [] : addresses(origin).map(({ base, label }) => ({
        label, invite: `${base}/join?room=${room.code}`
      }));
      if (room.practice) room.openPractice(msg.games ?? msg.game, msg.players);
      rooms.set(room.code, room);
      seat = room.tv;
    } else {
      room = rooms.get(msg.code);
      if (!room) throw new GameError('Soba ne postoji. Proveri kod na TV-u.');
      if (msg.type === 'resume') {
        seat = [room.tv, ...room.people].find(p => !p.bot && p.token === msg.token);
        if (!seat) throw new GameError('Mesto više nije zauzeto. Prijavi se ponovo.');
        for (const [old, link] of links) {
          if (link.seat !== seat) continue;
          links.delete(old);
          send(old, { type: 'left', reason: 'Ovaj igrač je otvoren u drugom prozoru.' });
        }
        room.reconnect(seat);
      } else {
        if (room.practice || !room.tv.online) throw new GameError('Soba trenutno ne prima igrače.');
        seat = room.join(msg.name, msg.skin);
      }
    }
    links.set(ws, { room, seat });
    send(ws, { type: 'ticket', code: room.code, token: seat.token, tv: room.tv === seat });
    state(room);
  }

  sockets.on('connection', (ws, req) => {
    // Railway terminates TLS. Keep the domain the TV used, even when several point here.
    const { host, origin } = req.headers;
    const site = host && origin === `https://${host}` ? origin : null;
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    ws.on('error', err => console.warn('Veza:', err.message));
    ws.on('close', () => leave(ws, false));
    ws.on('message', raw => {
      let msg;
      try {
        msg = JSON.parse(raw.toString());
      } catch {
        return send(ws, { type: 'error', message: 'Poruka nije čitljiva.' });
      }
      try {
        if (!msg || typeof msg.type !== 'string') throw new GameError('Nepoznata komanda.');
        if (msg.type === 'ping') return send(ws, { type: 'pong', time: msg.time });
        const link = links.get(ws);
        if (!link) {
          if (!['join', 'create', 'resume'].includes(msg.type)) throw new GameError('Prvo se pridruži sobi.');
          return enter(ws, msg, site);
        }
        if (msg.type === 'leave') return leave(ws, true);
        if (link.room.command(link.seat, msg)) state(link.room);
      } catch (err) {
        if (!(err instanceof GameError)) console.error('Soba:', err);
        send(ws, {
          type: 'error', reset: msg?.type === 'resume',
          message: err instanceof GameError ? err.message : 'Greška u sobi. Pokušaj ponovo.'
        });
      }
    });
  });

  let previous = performance.now();
  let accumulator = 0;
  let tick = 0;
  const clock = setInterval(() => {
    const now = performance.now();
    accumulator += Math.min(0.12, (now - previous) / 1000);
    previous = now;
    while (accumulator >= 1 / 30) {
      accumulator -= 1 / 30;
      tick++;
      for (const room of rooms.values()) {
        if (!room.playing || room.pause || !room.tv.online) continue;
        const before = room.rev;
        try {
          room.tick(1 / 30);
          if (room.rev !== before) state(room);
          if (room.playing) frame(room, tick % 2 === 1 && room.current.pad !== 'hold');
        } catch (err) {
          console.error('Runda:', err);
          end(room, 'Partija je prekinuta zbog greške u igri.');
          console.error(`Prekinuta soba ${room.code}.`);
        }
      }
    }
  }, 12);
  const heartbeat = setInterval(() => {
    for (const ws of sockets.clients) {
      if (!ws.alive) ws.terminate();
      else {
        ws.alive = false;
        ws.ping();
      }
    }
    for (const room of rooms.values()) {
      if (!room.tv.online && Date.now() - room.tv.away > 180000) {
        end(room, 'Glavni ekran se nije vratio. Soba je zatvorena.');
      } else if (room.phase === 'lobby') {
        const seats = room.people.length;
        room.people = room.people.filter(p => p.online || Date.now() - p.away < 45000);
        if (seats !== room.people.length) state(room);
      }
    }
  }, 6000);
  server.on('close', () => {
    clearInterval(clock);
    clearInterval(heartbeat);
    sockets.close();
  });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3210);
  const bind = process.env.HOST ?? '0.0.0.0';
  const hosted = Boolean(process.env.RAILWAY_PROJECT_ID);
  const volume = process.env.RAILWAY_VOLUME_MOUNT_PATH;
  if (hosted && !volume) console.warn('Bez volumena istorija pitanja se gubi pri promeni kontejnera.');
  const deck = library(volume || fileURLToPath(new URL('./.state', import.meta.url)));
  const server = station({
    bind, deck, hosted,
    publicUrl: process.env.PUBLIC_URL,
    railwayDomain: process.env.RAILWAY_PUBLIC_DOMAIN
  });
  server.on('error', error => {
    console.error(error.code === 'EADDRINUSE' ? `Port ${port} je već zauzet. Proveri da li je Talas već pokrenut.` : error);
    process.exit(1);
  });
  server.listen(port, bind, () => {
    if (hosted) {
      console.log(`TALAS!  Port ${server.address().port} · /health`);
      return;
    }
    const url = `http://127.0.0.1:${server.address().port}${process.env.TALAS_TEST === '1' ? '/test' : ''}`;
    console.log(`TALAS!  ${url}\nZa kraj zatvori ovaj prozor ili pritisni Ctrl+C.`);
    if (process.argv.includes('--open') && process.platform === 'win32') {
      execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url], err => {
        if (err) console.error(`Otvori ${url} u pregledaču: ${err.message}`);
      });
    }
  });
}
