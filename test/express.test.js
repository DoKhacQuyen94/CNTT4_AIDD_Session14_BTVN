import {describe, it, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {calculateOrderTotal} from '../src/pricing.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = 4392;
const BASE_URL = `http://localhost:${PORT}`;

async function waitForServer(url, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/orders`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server did not start in time');
}

function formatDateOffset(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

describe('Change Request: Express laundry + legacy DB migration', () => {
  let serverProc;
  let tempDir;

  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'laundry-express-'));
    const dbPath = join(tempDir, 'legacy.db');

    // Create a legacy database WITHOUT the express column to verify safe migration
    const legacyDb = new DatabaseSync(dbPath);
    legacyDb.exec(`CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer TEXT, phone TEXT, service TEXT, weight REAL, total INTEGER,
      status TEXT, received_date TEXT, pickup_date TEXT, delivered_date TEXT
    )`);
    legacyDb
      .prepare(
        'INSERT INTO orders (customer,phone,service,weight,total,status,received_date,pickup_date,delivered_date) VALUES (?,?,?,?,?,?,?,?,?)'
      )
      .run('Chị Hạnh', '0901000444', 'wash_dry', 5, 100000, 'received', '2026-12-30', '2027-01-01', null);
    legacyDb.close();

    serverProc = spawn(process.execPath, [join(root, 'server.js')], {
      cwd: root,
      env: {...process.env, PORT: String(PORT), DB_PATH: dbPath},
      stdio: 'pipe',
    });
    await waitForServer(BASE_URL);
  });

  after(async () => {
    if (serverProc && serverProc.exitCode === null) {
      await new Promise((resolve) => {
        serverProc.once('exit', resolve);
        serverProc.kill();
      });
    }
    if (tempDir) rmSync(tempDir, {recursive: true, force: true, maxRetries: 5, retryDelay: 100});
  });

  it('preserves legacy orders with original total and express=false', async () => {
    const res = await fetch(`${BASE_URL}/api/orders`);
    assert.equal(res.status, 200);
    const orders = await res.json();
    assert.equal(orders.length, 1);
    assert.equal(orders[0].customer, 'Chị Hạnh');
    assert.equal(orders[0].total, 100000);
    assert.equal(orders[0].pickupDate, '2027-01-01');
    assert.equal(orders[0].express, false);
  });

  it('calculates 3 kg wash_dry express = 78,000 with same-day pickup', async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        customer: 'Anh Minh',
        phone: '0901222333',
        service: 'wash_dry',
        weight: 3,
        express: true,
      }),
    });
    assert.equal(res.status, 201);
    const order = await res.json();
    assert.equal(order.total, 78000);
    assert.equal(order.express, true);
    assert.equal(order.pickupDate, formatDateOffset(0));
    assert.equal(order.total, calculateOrderTotal('wash_dry', 3, true));
  });

  it('calculates 5 kg wash_dry express = 117,000 (10% discount first, then +30%)', async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        customer: 'Chị Nga',
        phone: '0901333444',
        service: 'wash_dry',
        weight: 5,
        express: true,
      }),
    });
    assert.equal(res.status, 201);
    const order = await res.json();
    assert.equal(order.total, 117000);
    assert.equal(order.express, true);
    assert.equal(order.pickupDate, formatDateOffset(0));
    assert.equal(order.total, calculateOrderTotal('wash_dry', 5, true));
  });

  it('defaults express to false and pickupDate to +2 days when omitted', async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        customer: 'Cô Hoa',
        phone: '0901444555',
        service: 'wash_dry',
        weight: 5,
      }),
    });
    assert.equal(res.status, 201);
    const order = await res.json();
    assert.equal(order.total, 90000);
    assert.equal(order.express, false);
    assert.equal(order.pickupDate, formatDateOffset(2));
    assert.equal(order.total, calculateOrderTotal('wash_dry', 5, false));
  });
});
