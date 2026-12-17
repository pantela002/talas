import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import WebSocket from 'ws';
import { library } from '../library.mjs';
import { station } from '../server.mjs';

async function openRoom(t, config, host) {
  const bind = '127.0.0.1';
  const server = station({ bind, deck: library(), ...config });
  server.listen(0, bind);
  await once(server, 'listening');
  const local = `${bind}:${server.address().port}`;
  const ws = new WebSocket(`ws://${local}/live`, host ? { origin: `https://${host}`, headers: { Host: host } } : {});
  t.after(() => {
    ws.terminate();
    return new Promise(resolve => server.close(resolve));
  });
  await once(ws, 'open');
  const result = new Promise((resolve, reject) => {
    ws.on('error', reject);
    ws.on('message', bytes => {
      const msg = JSON.parse(bytes);
      if (msg.type === 'state' || msg.type === 'error') resolve(msg);
    });
  });
  ws.send(JSON.stringify({ type: 'create' }));
  return { local, msg: await result };
}

test('Railway serves health checks and invites over the HTTPS domain used by the TV', { timeout: 5000 }, async t => {
  const { local, msg } = await openRoom(t, { hosted: true, railwayDomain: 'talas.up.railway.app' }, 'play.example.com');
  assert.equal(msg.links.length, 1);
  assert.equal(msg.links[0].invite, `https://play.example.com/join?room=${msg.code}`);
  const health = await fetch(`http://${local}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });
  const qr = await fetch(`http://${local}/invite/${msg.code}/0`);
  assert.equal(qr.headers.get('content-type'), 'image/svg+xml');
  assert.match(await qr.text(), /<svg/);
});

test('a configured public URL overrides the Railway domain and survives a trailing slash', { timeout: 5000 }, async t => {
  const { msg } = await openRoom(t, {
    publicUrl: 'https://igra.example.com/', railwayDomain: 'talas.up.railway.app'
  }, 'talas.up.railway.app');
  assert.equal(msg.links[0].invite, `https://igra.example.com/join?room=${msg.code}`);
});

test('Railway falls back to its assigned domain, never a private container address', { timeout: 5000 }, async t => {
  const { msg } = await openRoom(t, { hosted: true, railwayDomain: 'talas.up.railway.app' });
  assert.equal(msg.links[0].invite, `https://talas.up.railway.app/join?room=${msg.code}`);
  const missing = await openRoom(t, { hosted: true });
  assert.equal(missing.msg.type, 'error');
  assert.match(missing.msg.message, /PUBLIC_URL/);
});

test('offline practice and local rooms do not need a public domain', { timeout: 5000 }, async t => {
  const { local, msg } = await openRoom(t, {});
  assert.equal(msg.links[0].invite, `http://${local}/join?room=${msg.code}`);
});
