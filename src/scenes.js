// Scene actions: handlers keyed by the manifest `scene_actions` keys.
// The `high_consumption` TRIGGER is fired by src/devices/index.js.

import { createLogger } from '@gladysassistant/integration-sdk';
import { refresh } from './devices/index.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  // Read the sensor right now and expose the values to the next actions.
  async refresh_now(gladys, { config }) {
    logger.info('Scene action refresh_now');
    const reading = await refresh(gladys, config);
    return {
      consumption_power: reading.consumptionPower,
      generation_power: reading.generationPower,
      daily_consumption: reading.dailyConsumption,
    };
  },
};
