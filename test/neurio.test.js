import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { NeurioClient } from '../src/neurio.js';
import { normalizeConfig } from '../src/config.js';
import {
  HIGH_CONSUMPTION_TRIGGER,
  buildDiscoveredDevices,
  getClient,
  isMonitorDevice,
  monitor,
  pollMonitor,
  refresh,
  resetMonitor,
  testConnection,
} from '../src/devices/index.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { NEURIO_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';

const config = normalizeConfig({ client_id: 'id', client_secret: 's3cret', sensor_id: 'S1' });

// A fake fetch answering the four Neurio endpoints; `power` is mutable.
function fakeFetch(state = { power: 1500, fail: false }) {
  const calls = [];
  const impl = async (url, options = {}) => {
    calls.push({ url: String(url), options });
    const json = (body) => ({ ok: true, status: 200, json: async () => body });
    if (state.fail) return { ok: false, status: 401, json: async () => ({}) };
    if (url.includes('/oauth2/token')) return json({ access_token: 'tok', expires_in: 3600 });
    if (url.includes('/users/current'))
      return json({ locations: [{ sensors: [{ sensorId: 'AUTO' }] }] });
    if (url.includes('/samples/live/last'))
      return json({ consumptionPower: state.power, generationPower: 300.4 });
    if (url.includes('/samples/stats'))
      return json([{ consumptionEnergy: 7_200_000, generationEnergy: 3_600_000 }]);
    throw new Error(`unexpected ${url}`);
  };
  return { impl, calls, state };
}

function useFetch(state) {
  const f = fakeFetch(state);
  resetMonitor();
  getClient(config, f.impl);
  return f;
}

beforeEach(() => resetMonitor());

test('the client fetches a token once and converts watt-seconds to kWh', async () => {
  const { impl, calls } = fakeFetch();
  const client = new NeurioClient({ clientId: 'id', clientSecret: 'x', fetchImpl: impl });
  const reading = await client.readSensor('S1');
  await client.readSensor('S1');
  assert.deepEqual(reading, {
    consumptionPower: 1500,
    generationPower: 300,
    dailyConsumption: 2,
    dailyGeneration: 1,
  });
  assert.equal(calls.filter((c) => c.url.includes('/oauth2/token')).length, 1);
  assert.equal(calls.at(-1).options.headers.Authorization, 'Bearer tok');
});

test('the client finds the first sensor of the account', async () => {
  const client = new NeurioClient({
    clientId: 'id',
    clientSecret: 'x',
    fetchImpl: fakeFetch().impl,
  });
  assert.equal(await client.findSensorId(), 'AUTO');
});

test('an API error never leaks the credentials', async () => {
  const { impl } = fakeFetch({ fail: true });
  const client = new NeurioClient({ clientId: 'id', clientSecret: 's3cret', fetchImpl: impl });
  await assert.rejects(client.readSensor('S1'), (err) => {
    assert.match(err.message, /HTTP 401/);
    assert.ok(!err.message.includes('s3cret'));
    return true;
  });
});

test('no device is published before the credentials are filled in', async () => {
  assert.deepEqual(await buildDiscoveredDevices(createFakeGladys(), normalizeConfig()), []);
});

test('Gladys accepts the discovery payload and every feature is complete', async () => {
  useFetch();
  const gladys = createFakeGladys();
  const devices = await buildDiscoveredDevices(gladys, config);
  await gladys.publishDiscoveredDevices(devices);
  assert.equal(gladys.fake.discoveredDevices.length, 1);
  assert.ok(isMonitorDevice(devices[0]));
  for (const f of devices[0].features) {
    assert.ok(f.name && Number.isFinite(f.min) && Number.isFinite(f.max) && f.min <= f.max);
    assert.equal(f.read_only, true);
    assert.equal(f.has_feedback, false);
  }
});

test('the sensor id of the account is used when none is configured', async () => {
  const f = fakeFetch();
  resetMonitor();
  const auto = normalizeConfig({ client_id: 'id', client_secret: 's' });
  getClient(auto, f.impl);
  const gladys = createFakeGladys();
  const [device] = await buildDiscoveredDevices(gladys, auto);
  assert.equal(device.external_id, gladys.externalIds('neurio-sensor', 'AUTO').device);
});

test('refresh publishes the four states', async () => {
  useFetch();
  const gladys = createFakeGladys();
  const reading = await refresh(gladys, config);
  assert.equal(reading.consumptionPower, 1500);
  assert.equal(gladys.fake.states.length, 4);
  assert.equal(monitor.online, true);
});

test('a failed read marks the monitor offline and throws', async () => {
  useFetch({ fail: true });
  await assert.rejects(refresh(createFakeGladys(), config));
  assert.equal(monitor.online, false);
});

test('high_consumption fires once per upward crossing of the threshold', async () => {
  const state = { power: 500 };
  useFetch(state);
  const gladys = createFakeGladys();
  const cfg = { ...config, power_threshold: 1000 };
  await refresh(gladys, cfg);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  state.power = 2000;
  await refresh(gladys, cfg);
  await refresh(gladys, cfg);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'still above: no new event');
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, HIGH_CONSUMPTION_TRIGGER);
  assert.equal(event.data.power, 2000);
  assert.equal(event.data.threshold, 1000);
  state.power = 100;
  await refresh(gladys, cfg);
  state.power = 3000;
  await refresh(gladys, cfg);
  assert.equal(gladys.fake.sceneEvents.length, 2);
});

test('a threshold of 0 disables the trigger', async () => {
  useFetch({ power: 99999 });
  const gladys = createFakeGladys();
  await refresh(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('the poller applies the refresh interval of the config', async () => {
  useFetch();
  const gladys = createFakeGladys();
  assert.equal(await pollMonitor(gladys, config, 1_000_000), true);
  assert.equal(await pollMonitor(gladys, config, 1_000_000 + 60_000), false);
  assert.equal(await pollMonitor(gladys, config, 1_000_000 + 300_000), true);
});

test('test_connection answers in four languages', async () => {
  useFetch();
  const message = await testConnection(createFakeGladys(), { config });
  for (const lang of ['en', 'fr', 'de', 'es']) assert.match(message[lang], /1500/);
  const empty = await testConnection(createFakeGladys(), { config: normalizeConfig() });
  assert.ok(empty.en && empty.fr && empty.de && empty.es);
});

test('the refresh_now scene action returns the declared outputs', async () => {
  useFetch();
  const outputs = await SCENE_ACTIONS.refresh_now(createFakeGladys(), { fields: {}, config });
  assert.deepEqual(outputs, {
    consumption_power: 1500,
    generation_power: 300,
    daily_consumption: 2,
  });
});

test('the widget content is valid, live and refreshable', async () => {
  useFetch();
  const gladys = createFakeGladys();
  await refresh(gladys, config);
  const widget = WIDGETS[NEURIO_STATUS_WIDGET];
  const content = await widget.get(gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    config,
  });
  assert.deepEqual(validateWidgetContent(content), []);
  const ids = new Set(
    (await buildDiscoveredDevices(gladys, config))[0].features.map((f) => f.external_id),
  );
  for (const tile of content.components.filter((c) => c.device_feature)) {
    assert.ok(ids.has(tile.device_feature));
  }
  const button = content.components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.match(toast.en, /1500 W/);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('the widget invites to configure when credentials are missing', async () => {
  const content = await WIDGETS[NEURIO_STATUS_WIDGET].get(createFakeGladys(), {
    config: normalizeConfig(),
  });
  assert.deepEqual(validateWidgetContent(content), []);
  assert.ok(!content.components.some((c) => c.type === 'button'));
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
