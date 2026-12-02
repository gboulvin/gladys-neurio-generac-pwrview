// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  client_id: '',
  client_secret: '',
  sensor_id: '', // empty = the first sensor of the account
  // Seconds between two reads. Gladys polls at most once a minute: slower
  // intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
  // Power (W) above which the `high_consumption` trigger fires; 0 = disabled.
  power_threshold: 0,
};

/**
 * Merge the user config with the defaults and force the types.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  const num = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    client_id: String(raw.client_id ?? '').trim(),
    client_secret: String(raw.client_secret ?? '').trim(),
    sensor_id: String(raw.sensor_id ?? '').trim(),
    poll_frequency: num('poll_frequency'),
    power_threshold: num('power_threshold'),
  };
}

export function isConfigured(config) {
  return config.client_id !== '' && config.client_secret !== '';
}
