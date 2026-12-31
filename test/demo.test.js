const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'radar-demo-'));
process.env.DEMO_MODE = '1';
process.env.DATA_FILE = path.join(dir, 'should-not-exist.json');
const { createServer, handler } = require('../src/server');
const { isDemoMode } = require('../src/store');
let server, base;

test.before(async () => {
  assert.equal(isDemoMode(), true);
  server = createServer();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('demo mode serves seeded items, meta flag, dashboard, and static UI', async () => {
  let r = await fetch(base + '/api/meta');
  assert.deepEqual(await r.json(), { demo: true });
  r = await fetch(base + '/api/items');
  const items = await r.json();
  assert.equal(items.length, 5);
  assert.ok(items.every(x => x.id.startsWith('demo-')));
  const d = await (await fetch(base + '/api/dashboard')).json();
  assert.ok(d.annualCost > 0);
  assert.equal(d.overdue.length, 1);
  assert.equal(d.cancelCandidates.length, 1);
  r = await fetch(base + '/');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Demo mode: fictional sample data/);
  assert.equal((await fetch(base + '/style.css')).status, 200);
  assert.equal((await fetch(base + '/app.js')).status, 200);
});

test('demo mutations stay in memory and never write to disk', async () => {
  const payload = { type: 'bill', name: 'Temporary demo item', amount: 5, dueDate: '2027-01-15', cycle: 'one-time' };
  let r = await fetch(base + '/api/items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
  assert.equal(r.status, 201);
  const created = await r.json();
  assert.equal((await (await fetch(base + '/api/items')).json()).length, 6);
  assert.equal((await fetch(base + `/api/items/${created.id}/paid`, { method: 'POST' })).status, 200);
  assert.equal((await fetch(base + `/api/items/${created.id}`, { method: 'DELETE' })).status, 200);
  assert.equal((await (await fetch(base + '/api/items')).json()).length, 5);
  assert.equal(fs.existsSync(process.env.DATA_FILE), false);
});

test('vercel handler is exported as a request/response function', () => {
  assert.equal(typeof handler, 'function');
});
