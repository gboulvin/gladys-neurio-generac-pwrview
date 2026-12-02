// Dashboard widget: live power tiles (bound to the device features), the
// connection state and a refresh button.

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { isConfigured } from './config.js';
import { DEVICE_TYPE, monitor, refresh } from './devices/index.js';

const logger = createLogger({ name: 'widgets' });

export const NEURIO_STATUS_WIDGET = 'neurio_status';
const ACTIONS = { REFRESH: 'refresh' };

const STATUS = {
  offline: {
    value: { en: 'Unreachable', fr: 'Injoignable', de: 'Nicht erreichbar', es: 'Inaccesible' },
    color: WIDGET_COLORS.DANGER,
  },
  online: {
    value: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
    color: WIDGET_COLORS.SUCCESS,
  },
  unknown: {
    value: { en: 'Waiting', fr: 'En attente', de: 'Wartet', es: 'En espera' },
    color: WIDGET_COLORS.NEUTRAL,
  },
  unconfigured: {
    value: {
      en: 'Not configured',
      fr: 'Non configuré',
      de: 'Nicht konfiguriert',
      es: 'Sin configurar',
    },
    color: WIDGET_COLORS.WARNING,
  },
};

function statusOf(config) {
  if (!isConfigured(config)) return STATUS.unconfigured;
  if (monitor.online === true) return STATUS.online;
  if (monitor.online === false) return STATUS.offline;
  return STATUS.unknown;
}

const tile = (gladys, sensorId, feature, label, icon) => ({
  type: 'value',
  label,
  icon,
  device_feature: gladys.externalIds(DEVICE_TYPE, sensorId).feature(feature),
});

export const WIDGETS = {
  [NEURIO_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${NEURIO_STATUS_WIDGET}`);
      const components = [];
      const sensorId = config.sensor_id || monitor.sensorId;
      if (isConfigured(config) && sensorId) {
        components.push(
          tile(
            gladys,
            sensorId,
            'consumption-power',
            { en: 'Consumption', fr: 'Consommation', de: 'Verbrauch', es: 'Consumo' },
            'zap',
          ),
          tile(
            gladys,
            sensorId,
            'daily-consumption',
            { en: 'Today', fr: "Aujourd'hui", de: 'Heute', es: 'Hoy' },
            'activity',
          ),
        );
      }
      components.push({
        type: 'status',
        items: [
          {
            label: {
              en: 'Neurio cloud',
              fr: 'Cloud Neurio',
              de: 'Neurio-Cloud',
              es: 'Nube Neurio',
            },
            icon: 'wifi',
            ...statusOf(config),
          },
        ],
      });
      if (isConfigured(config)) {
        components.push({
          type: 'button',
          label: {
            en: 'Refresh now',
            fr: 'Rafraîchir',
            de: 'Jetzt aktualisieren',
            es: 'Actualizar',
          },
          icon: 'refresh-cw',
          style: 'secondary',
          action: { key: ACTIONS.REFRESH, params: {} },
        });
      }
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${NEURIO_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        const { consumptionPower } = await refresh(gladys, config);
        return {
          en: `${consumptionPower} W`,
          fr: `${consumptionPower} W`,
          de: `${consumptionPower} W`,
          es: `${consumptionPower} W`,
        };
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
