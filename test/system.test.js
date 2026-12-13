import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createClient } from '../src/actron.js';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';
import { buildDiscoveredDevices, runCommand } from '../src/devices/index.js';
import { externalIdsOf } from '../src/ids.js';
import { createSystemStore, parseStatus } from '../src/system.js';
import { createFakeCloud, STATUS } from './helpers.js';

async function setup() {
  const cloud = createFakeCloud();
  const client = createClient({
    fetchImpl: cloud.fetch,
    dataDir: await mkdtemp(join(tmpdir(), 'actron-')),
  });
  client.setCredentials({ email: 'me@example.com', password: 'pw' });
  let clock = 1_000_000;
  const store = createSystemStore({
    client,
    getConfig: () => DEFAULT_CONFIG,
    now: () => clock,
  });
  const gladys = createFakeGladys();
  return { cloud, client, store, gladys, tick: (ms) => (clock += ms) };
}

const clone = (value) => JSON.parse(JSON.stringify(value));

test('normalizeConfig trims and coerces', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
  const config = normalizeConfig({ email: ' a@b.c ', poll_frequency: '120' });
  assert.equal(config.email, 'a@b.c');
  assert.equal(config.poll_frequency, 120);
});

test('parseStatus flattens the cloud status and skips non-existing zones', () => {
  const snapshot = parseStatus({ serial: 'AB12', name: 'Home' }, STATUS);
  assert.equal(snapshot.mode, 'COOL');
  assert.equal(snapshot.zones.length, 2);
  assert.deepEqual(
    snapshot.zones.map((z) => z.on),
    [true, false],
  );
});

test('Gladys accepts the discovery payload (one device per system and zone)', async () => {
  const { store, gladys } = await setup();
  await store.sync(gladys, { force: true });
  const devices = buildDiscoveredDevices(gladys, store.snapshots());
  assert.equal(devices.length, 3);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 3);
});

test('every feature carries name, min, max, read_only and has_feedback', async () => {
  const { store, gladys } = await setup();
  await store.sync(gladys, { force: true });
  for (const device of buildDiscoveredDevices(gladys, store.snapshots())) {
    for (const feature of device.features) {
      for (const key of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[key], undefined, `${feature.external_id}: ${key}`);
      }
      assert.ok(feature.min <= feature.max);
    }
  }
});

test('sync publishes the states of the systems and zones', async () => {
  const { store, gladys } = await setup();
  await store.sync(gladys, { force: true });
  const ids = externalIdsOf(gladys, 'AB12');
  assert.equal(gladys.fake.lastState(ids.ac.power), 1);
  assert.equal(gladys.fake.lastState(ids.ac.mode), 1);
  assert.equal(gladys.fake.lastState(ids.ac.fan), 1);
  assert.equal(gladys.fake.lastState(ids.ac.target), 23);
  assert.equal(gladys.fake.lastState(ids.ac.temperature), 24.5);
  assert.equal(gladys.fake.lastState(ids.zone(1).power), 0);
  assert.equal(gladys.fake.lastState(ids.zone(0).temperature), 24);
});

test('polls inside the refresh interval do not hit the cloud again', async () => {
  const { store, gladys, cloud, tick } = await setup();
  assert.equal(await store.sync(gladys), true);
  const calls = cloud.calls.length;
  tick(10_000);
  assert.equal(await store.sync(gladys), false);
  assert.equal(cloud.calls.length, calls);
  tick(60_000);
  assert.equal(await store.sync(gladys), true);
});

test('mode_changed fires on a change, not on the first read; system_offline too', async () => {
  const { store, gladys, cloud } = await setup();
  await store.sync(gladys, { force: true });
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read fires nothing');

  const changed = clone(STATUS);
  changed.lastKnownState.UserAirconSettings.Mode = 'HEAT';
  cloud.status = changed;
  await store.sync(gladys, { force: true });
  const device = externalIdsOf(gladys, 'AB12').ac.device;
  assert.deepEqual(gladys.fake.sceneEvents, [
    { key: 'mode_changed', data: { device, mode: 'HEAT' } },
  ]);

  cloud.status = { ...changed, isOnline: false };
  await store.sync(gladys, { force: true });
  assert.deepEqual(gladys.fake.sceneEvents.at(-1), { key: 'system_offline', data: { device } });
});

test('scene event data only carries declared keys', async () => {
  const { readFile } = await import('node:fs/promises');
  const manifest = JSON.parse(
    await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
  );
  const { store, gladys, cloud } = await setup();
  await store.sync(gladys, { force: true });
  const changed = clone(STATUS);
  changed.lastKnownState.UserAirconSettings.Mode = 'FAN';
  cloud.status = changed;
  await store.sync(gladys, { force: true });
  const { key, data } = gladys.fake.sceneEvents[0];
  const trigger = manifest.scene_triggers.find((t) => t.key === key);
  const declared = [...trigger.fields, ...trigger.variables].map((f) => f.key);
  for (const k of Object.keys(data)) assert.ok(declared.includes(k), k);
});

async function command(featureOf, value) {
  const s = await setup();
  await s.store.sync(s.gladys, { force: true });
  const ids = externalIdsOf(s.gladys, 'AB12');
  await runCommand(
    { gladys: s.gladys, client: s.client, store: s.store },
    { external_id: featureOf(ids) },
    value,
  );
  return { ...s, sent: JSON.parse(s.cloud.calls.at(-1).body).command, ids };
}

test('power, mode and fan commands map to Actron values', async () => {
  assert.equal((await command((i) => i.ac.power, 0)).sent['UserAirconSettings.isOn'], false);
  assert.equal((await command((i) => i.ac.mode, 2)).sent['UserAirconSettings.Mode'], 'HEAT');
  assert.equal((await command((i) => i.ac.fan, 3)).sent['UserAirconSettings.FanMode'], 'HIGH');
});

test('the setpoint targets the cooling one, or the heating one in heat mode', async () => {
  const cool = await command((i) => i.ac.target, 21);
  assert.equal(cool.sent['UserAirconSettings.TemperatureSetPoint_Cool_oC'], 21);
  assert.equal(cool.gladys.fake.lastState(cool.ids.ac.target), 21, 'commanded value published');

  const s = await setup();
  const heat = clone(STATUS);
  heat.lastKnownState.UserAirconSettings.Mode = 'HEAT';
  s.cloud.status = heat;
  await s.store.sync(s.gladys, { force: true });
  const ids = externalIdsOf(s.gladys, 'AB12');
  await runCommand(
    { gladys: s.gladys, client: s.client, store: s.store },
    { external_id: ids.ac.target },
    19,
  );
  assert.equal(
    JSON.parse(s.cloud.calls.at(-1).body).command['UserAirconSettings.TemperatureSetPoint_Heat_oC'],
    19,
  );
});

test('zone commands send the whole enabled-zones array and per-zone setpoints', async () => {
  const on = await command((i) => i.zone(1).power, 1);
  assert.deepEqual(on.sent['UserAirconSettings.EnabledZones'], [true, true, false]);
  const target = await command((i) => i.zone(1).target, 22);
  assert.equal(target.sent['RemoteZoneInfo[1].TemperatureSetpoint_Cool_oC'], 22);
});

test('commands on read-only or unknown features fail', async () => {
  await assert.rejects(
    command((i) => i.ac.temperature, 20),
    /read-only/,
  );
  const s = await setup();
  await s.store.sync(s.gladys, { force: true });
  await assert.rejects(
    runCommand({ gladys: s.gladys, client: s.client, store: s.store }, { external_id: 'nope' }, 1),
    /Unknown feature/,
  );
});
