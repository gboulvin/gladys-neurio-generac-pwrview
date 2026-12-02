// -----------------------------------------------------------------------------
// Entry point: SDK wiring only. The logic lives in src/.
// Handlers are registered BEFORE connect().
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { isConfigured, normalizeConfig } from './src/config.js';
import {
  buildDiscoveredDevices,
  isMonitorDevice,
  monitor,
  pollMonitor,
  resetMonitor,
  testConnection,
} from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
let config = normalizeConfig();

const NOT_CONFIGURED = {
  en: 'Enter the Neurio client ID and secret.',
  fr: "Renseignez l'identifiant et le secret client Neurio.",
  de: 'Tragen Sie Client-ID und Secret von Neurio ein.',
  es: 'Introduzca el ID y el secreto de cliente de Neurio.',
};

async function publishDevices() {
  try {
    await gladys.publishDiscoveredDevices(await buildDiscoveredDevices(gladys, config));
    await gladys.setConnectionStatus(
      isConfigured(config),
      isConfigured(config) ? undefined : NOT_CONFIGURED,
    );
  } catch (err) {
    logger.error('Device discovery failed', err.message);
    await gladys
      .setConnectionStatus(false, {
        en: 'Cannot reach the Neurio cloud, check the credentials.',
        fr: 'Le cloud Neurio est injoignable, vérifiez les identifiants.',
        de: 'Neurio-Cloud nicht erreichbar, prüfen Sie die Zugangsdaten.',
        es: 'No se puede acceder a la nube Neurio, compruebe las credenciales.',
      })
      .catch(() => {});
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await publishDevices();
});

gladys.onPoll(async (device) => {
  if (!isMonitorDevice(device)) return;
  try {
    if (!(await pollMonitor(gladys, config))) {
      logger.debug('onPoll skipped (not due)');
    }
  } finally {
    // The widget shows the connection state: re-pull it after each read.
    refreshWidgets(gladys);
  }
});

gladys.onAction('test_connection', (fields) => testConnection(gladys, { fields, config }));

for (const [key, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(key, (fields) => handler(gladys, { fields, config }));
}

for (const [key, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(key, (request) => widget.get(gladys, { ...request, config }));
  gladys.onWidgetAction(key, (actionKey, params, { settings }) =>
    widget.action(gladys, { actionKey, params, settings, config }),
  );
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  resetMonitor();
  await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err.message);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
  resetMonitor();
});

logger.info(`Starting the Neurio integration (online: ${monitor.online})...`);
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
