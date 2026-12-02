// -----------------------------------------------------------------------------
// The Neurio monitor: one device per sensor, read from the cloud API.
//
// `monitor` holds the runtime state (client, resolved sensor id, last reading)
// shared by the poller, the scene action and the widget.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { NeurioClient } from '../neurio.js';
import { isConfigured } from '../config.js';

const logger = createLogger({ name: 'neurio' });

export const DEVICE_TYPE = 'neurio-sensor';
export const HIGH_CONSUMPTION_TRIGGER = 'high_consumption';
export const SCENE_TRIGGER_KEYS = [HIGH_CONSUMPTION_TRIGGER];

// Used before the real sensor id is known (never as a stored identity of a
// published device: discovery publishes it only once resolved).
const FEATURE = {
  CONSUMPTION_POWER: 'consumption-power',
  GENERATION_POWER: 'generation-power',
  DAILY_CONSUMPTION: 'daily-consumption',
  DAILY_GENERATION: 'daily-generation',
};

const GLADYS_POLL_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES;

export const monitor = {
  client: null,
  clientKey: '',
  sensorId: null,
  last: null, // last successful reading
  online: null, // null = never read
  above: false, // is the power currently above the threshold?
  lastPoll: 0,
};

/** Forget the cached state (credentials or sensor changed). */
export function resetMonitor() {
  Object.assign(monitor, {
    client: null,
    clientKey: '',
    sensorId: null,
    last: null,
    online: null,
    above: false,
    lastPoll: 0,
  });
}

async function ensureSensorId(config) {
  if (config.sensor_id) {
    return config.sensor_id;
  }
  if (!monitor.sensorId) {
    monitor.sensorId = await getClient(config).findSensorId();
  }
  return monitor.sensorId;
}

export function getClient(config, fetchImpl) {
  const key = `${config.client_id}\n${config.client_secret}`;
  if (!monitor.client || monitor.clientKey !== key) {
    monitor.client = new NeurioClient({
      clientId: config.client_id,
      clientSecret: config.client_secret,
      fetchImpl,
    });
    monitor.clientKey = key;
    monitor.sensorId = null;
  }
  return monitor.client;
}

/** Device payload for a given sensor id (the platform's unique id). */
export function buildDevice(gladys, sensorId) {
  const ids = gladys.externalIds(DEVICE_TYPE, sensorId);
  const common = { read_only: true, has_feedback: false, keep_history: true };
  return {
    name: 'Neurio / Generac PWRview',
    external_id: ids.device,
    should_poll: true,
    poll_frequency: GLADYS_POLL_MS,
    features: [
      {
        ...common,
        name: 'Consumption power',
        external_id: ids.feature(FEATURE.CONSUMPTION_POWER),
        category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
        type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.POWER,
        unit: DEVICE_FEATURE_UNITS.WATT,
        min: 0,
        max: 100000,
      },
      {
        ...common,
        name: 'Daily consumption',
        external_id: ids.feature(FEATURE.DAILY_CONSUMPTION),
        category: DEVICE_FEATURE_CATEGORIES.ENERGY_SENSOR,
        type: DEVICE_FEATURE_TYPES.ENERGY_SENSOR.DAILY_CONSUMPTION,
        unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
        min: 0,
        max: 100000,
      },
      {
        ...common,
        name: 'Generation power',
        external_id: ids.feature(FEATURE.GENERATION_POWER),
        category: DEVICE_FEATURE_CATEGORIES.ENERGY_PRODUCTION_SENSOR,
        type: DEVICE_FEATURE_TYPES.ENERGY_PRODUCTION_SENSOR.POWER,
        unit: DEVICE_FEATURE_UNITS.WATT,
        min: 0,
        max: 100000,
      },
      {
        ...common,
        name: 'Daily generation',
        external_id: ids.feature(FEATURE.DAILY_GENERATION),
        category: DEVICE_FEATURE_CATEGORIES.ENERGY_PRODUCTION_SENSOR,
        type: DEVICE_FEATURE_TYPES.ENERGY_PRODUCTION_SENSOR.DAILY_PRODUCTION,
        unit: DEVICE_FEATURE_UNITS.KILOWATT_HOUR,
        min: 0,
        max: 100000,
      },
    ],
  };
}

/**
 * Devices to publish: none until the credentials are filled in and the sensor
 * is known (an unknown id must never become a device).
 */
export async function buildDiscoveredDevices(gladys, config) {
  if (!isConfigured(config)) {
    return [];
  }
  return [buildDevice(gladys, await ensureSensorId(config))];
}

/** Does this Gladys device belong to the monitor? */
export function isMonitorDevice(device) {
  return typeof device.external_id === 'string' && device.external_id.includes(DEVICE_TYPE);
}

/**
 * Read the sensor once, publish the states, and fire the scene trigger when
 * the power crosses the threshold upwards. Throws on a failed read (the
 * online flag is updated first so the widget shows it).
 */
export async function refresh(gladys, config) {
  if (!isConfigured(config)) {
    throw new Error('Neurio credentials are not configured');
  }
  let reading;
  let sensorId;
  try {
    sensorId = await ensureSensorId(config);
    reading = await getClient(config).readSensor(sensorId);
  } catch (err) {
    monitor.online = false;
    throw err;
  }
  monitor.online = true;
  monitor.last = { ...reading, at: Date.now() };
  const ids = gladys.externalIds(DEVICE_TYPE, sensorId);
  await gladys.publishStates([
    {
      device_feature_external_id: ids.feature(FEATURE.CONSUMPTION_POWER),
      state: reading.consumptionPower,
    },
    {
      device_feature_external_id: ids.feature(FEATURE.DAILY_CONSUMPTION),
      state: reading.dailyConsumption,
    },
    {
      device_feature_external_id: ids.feature(FEATURE.GENERATION_POWER),
      state: reading.generationPower,
    },
    {
      device_feature_external_id: ids.feature(FEATURE.DAILY_GENERATION),
      state: reading.dailyGeneration,
    },
  ]);
  await checkThreshold(gladys, config, ids.device, reading.consumptionPower);
  return reading;
}

// Fire once per crossing, not at every read above the threshold.
async function checkThreshold(gladys, config, deviceId, power) {
  if (!(config.power_threshold > 0)) {
    monitor.above = false;
    return;
  }
  const above = power > config.power_threshold;
  if (above && !monitor.above) {
    try {
      await gladys.publishSceneEvent(HIGH_CONSUMPTION_TRIGGER, {
        device: deviceId,
        power,
        threshold: config.power_threshold,
      });
    } catch (err) {
      logger.error('high_consumption publication failed', err);
    }
  }
  monitor.above = above;
}

/** Manifest action `test_connection`. */
export async function testConnection(gladys, { config }) {
  if (!isConfigured(config)) {
    return {
      en: 'Fill in the client ID and secret first.',
      fr: "Renseignez d'abord l'identifiant et le secret client.",
      de: 'Tragen Sie zuerst Client-ID und Secret ein.',
      es: 'Introduzca primero el ID y el secreto de cliente.',
    };
  }
  const { consumptionPower } = await refresh(gladys, config);
  return {
    en: `Neurio OK: ${consumptionPower} W consumed right now.`,
    fr: `Neurio OK : ${consumptionPower} W consommés actuellement.`,
    de: `Neurio OK: aktuell ${consumptionPower} W Verbrauch.`,
    es: `Neurio OK: ${consumptionPower} W consumidos ahora.`,
  };
}

/**
 * Poll dispatcher: Gladys polls once a minute, the user's refresh interval is
 * applied by skipping the polls in between. Resolves true when it read.
 */
export async function pollMonitor(gladys, config, now = Date.now()) {
  if (now - monitor.lastPoll < config.poll_frequency * 1000 - GLADYS_POLL_MS / 2) {
    return false;
  }
  await refresh(gladys, config);
  monitor.lastPoll = now;
  return true;
}
