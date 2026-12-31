import {describe, it, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const PORT = 4391;
const BASE_URL = `http://localhost:${PORT}`;

async function waitForServer(url, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/orders`);
      if (res.ok) return;
    } catch {
      // retry until server is ready
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Server did not start in time');
}

describe('Bug #7: 10% discount from 5 kg', () => {
  let serverProc;
  let tempDir;

  before(async () => {
    tempDir = mkdtempSync(join(tmpdir(), 'laundry-bug7-'));
    const dbPath = join(tempDir, 'test.db');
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

  it('applies 10% discount for exactly 5 kg wash_dry (90,000 instead of 100,000)', async () => {
    const res = await fetch(`${BASE_URL}/api/orders`, {
      method: 'POST',
      headers: {'content-type': 'application/json'},
      body: JSON.stringify({
        customer: 'Chị Lan',
        phone: '0901999888',
        service: 'wash_dry',
        weight: 5,
      }),
    });
    assert.equal(res.status, 201);
    const order = await res.json();
    assert.equal(order.total, 90000);
  });

  it('applies 10% discount for exactly 5 kg wash (67,500) and wash_iron (135,000)', async () => {
    const cases = [
      {service: 'wash', weight: 5, expected: 67500},
      {service: 'wash_iron', weight: 5, expected: 135000},
      {service: 'wash_dry', weight: 4.9, expected: 98000},
      {service: 'wash_dry', weight: 7, expected: 126000},
    ];
    for (const c of cases) {
      const res = await fetch(`${BASE_URL}/api/orders`, {
        method: 'POST',
        headers: {'content-type': 'application/json'},
        body: JSON.stringify({
          customer: 'Khách Test',
          phone: '0901234567',
          service: c.service,
          weight: c.weight,
        }),
      });
      assert.equal(res.status, 201);
      const order = await res.json();
      assert.equal(order.total, c.expected, `Failed for ${c.service} ${c.weight}kg`);
    }
  });
});
