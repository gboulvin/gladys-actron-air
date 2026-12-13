import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createClient } from '../src/actron.js';
import { DEFAULT_CONFIG } from '../src/config.js';
import { externalIdsOf } from '../src/ids.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { createSystemStore } from '../src/system.js';
import { STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { createFakeCloud } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

async function setup({ sync = true } = {}) {
  const cloud = createFakeCloud();
  const client = createClient({
    fetchImpl: cloud.fetch,
    dataDir: await mkdtemp(join(tmpdir(), 'a-')),
  });
  client.setCredentials({ email: 'me@example.com', password: 'pw' });
  const store = createSystemStore({ client, getConfig: () => DEFAULT_CONFIG });
  const gladys = createFakeGladys();
  if (sync) await store.sync(gladys, { force: true });
  return { cloud, gladys, ctx: { client, store } };
}

test('set_mode sends the mode and returns the declared outputs', async () => {
  const { cloud, gladys, ctx } = await setup();
  const device = externalIdsOf(gladys, 'AB12').ac.device;
  const outputs = await SCENE_ACTIONS.set_mode(gladys, { fields: { device, mode: 'heat' }, ctx });
  assert.deepEqual(outputs, { applied: true });
  assert.equal(JSON.parse(cloud.calls.at(-1).body).command['UserAirconSettings.Mode'], 'HEAT');
  assert.equal(gladys.fake.sceneEvents.length, 0, 'an action never fires a trigger');
  const declared = manifest.scene_actions
    .find((a) => a.key === 'set_mode')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs), declared);
});

test('set_mode fails on an unknown device or mode', async () => {
  const { gladys, ctx } = await setup();
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { device: 'x', mode: 'cool' }, ctx }),
    /Unknown/,
  );
  const device = externalIdsOf(gladys, 'AB12').ac.device;
  await assert.rejects(
    SCENE_ACTIONS.set_mode(gladys, { fields: { device, mode: 'zzz' }, ctx }),
    /Unsupported/,
  );
});

test('refresh reads the cloud and returns the system count', async () => {
  const { gladys, ctx } = await setup({ sync: false });
  assert.deepEqual(await SCENE_ACTIONS.refresh(gladys, { ctx }), { systems: 1 });
});

test('every scene action key has a handler and the reverse', () => {
  assert.deepEqual(
    Object.keys(SCENE_ACTIONS).sort(),
    manifest.scene_actions.map((a) => a.key).sort(),
  );
});

test('the widget content is valid, live tiles point at published features', async () => {
  const { gladys, ctx } = await setup();
  const content = await WIDGETS[STATUS_WIDGET].get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    ctx,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 1);
  assert.equal(tiles[0].device_feature, externalIdsOf(gladys, 'AB12').ac.temperature);
});

test('the widget explains an empty account, and stays valid', async () => {
  const { gladys, ctx } = await setup({ sync: false });
  const content = await WIDGETS[STATUS_WIDGET].get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    ctx,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button refreshes and answers a short toast; unknown actions fail', async () => {
  const { gladys, ctx } = await setup({ sync: false });
  const widget = WIDGETS[STATUS_WIDGET];
  const toast = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    ctx,
  });
  assert.ok(toast.en && toast.en.length <= 200);
  assert.equal(ctx.store.snapshots().length, 1);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, settings: {}, ctx }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
