import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient } from '../src/actron.js';
import { createFakeCloud } from './helpers.js';

const setup = async (options) => {
  const cloud = createFakeCloud(options);
  const dataDir = await mkdtemp(join(tmpdir(), 'actron-'));
  const client = createClient({ fetchImpl: cloud.fetch, dataDir });
  client.setCredentials({ email: 'me@example.com', password: 'secret-pw' });
  return { cloud, client, dataDir };
};

test('pairs once, saves only the pairing token, then lists the systems', async () => {
  const { cloud, client, dataDir } = await setup();
  assert.deepEqual(await client.listSystems(), [{ serial: 'AB12', name: 'Home' }]);
  await client.listSystems();
  assert.equal(cloud.calls.filter((c) => c.path.endsWith('/user-devices')).length, 1);
  assert.equal(
    cloud.calls.filter((c) => c.path.endsWith('/oauth/token')).length,
    1,
    'token reused',
  );
  const saved = await readFile(join(dataDir, 'actron-pairing.json'), 'utf8');
  assert.ok(saved.includes('pair-1'));
  assert.ok(!saved.includes('secret-pw'), 'the password is never stored');
});

test('a saved pairing token is reused without the password', async () => {
  const first = await setup();
  await first.client.listSystems();
  const cloud = createFakeCloud();
  const again = createClient({ fetchImpl: cloud.fetch, dataDir: first.dataDir });
  again.setCredentials({ email: 'me@example.com', password: '' });
  await again.listSystems();
  assert.equal(cloud.calls.filter((c) => c.path.endsWith('/user-devices')).length, 0);
});

test('a refused pairing surfaces an error without leaking the password', async () => {
  const { client } = await setup({ failPairing: true });
  await assert.rejects(client.listSystems(), (error) => {
    assert.match(error.message, /HTTP 401/);
    assert.ok(!error.message.includes('secret-pw'));
    return true;
  });
});

test('missing credentials are reported', async () => {
  const cloud = createFakeCloud();
  const client = createClient({
    fetchImpl: cloud.fetch,
    dataDir: await mkdtemp(join(tmpdir(), 'a-')),
  });
  await assert.rejects(client.listSystems(), /not configured/);
});

test('sendCommand posts a set-settings command with the bearer token', async () => {
  const { cloud, client } = await setup();
  await client.sendCommand('AB12', { 'UserAirconSettings.isOn': false });
  const call = cloud.calls.at(-1);
  assert.equal(call.headers.Authorization, 'Bearer acc-1');
  assert.deepEqual(JSON.parse(call.body), {
    command: { 'UserAirconSettings.isOn': false, type: 'set-settings' },
  });
});

test('every request carries a deadline, so a silent cloud cannot block the integration', async () => {
  const { cloud, client } = await setup();
  await client.listSystems();
  assert.ok(cloud.calls.length > 0);
  for (const call of cloud.calls) assert.ok(call.signal instanceof AbortSignal, call.path);
});
