// -----------------------------------------------------------------------------
// Neurio / Generac PWRview cloud client (https://api.neur.io/v1).
//
// Auth: OAuth2 client credentials (the key and secret of a developer app).
// The token is cached until shortly before it expires. `fetch` is injectable
// so the tests never touch the network.
// -----------------------------------------------------------------------------

const API = 'https://api.neur.io/v1';
const TOKEN_MARGIN_MS = 60_000;
const REQUEST_TIMEOUT_MS = 10_000;

export class NeurioClient {
  constructor({ clientId, clientSecret, fetchImpl = globalThis.fetch }) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.fetch = fetchImpl;
    this.token = null;
    this.tokenExpiresAt = 0;
  }

  async #request(url, options = {}) {
    const response = await this.fetch(url, {
      ...options,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) {
      // Never include headers or credentials in the message.
      throw new Error(`Neurio API answered HTTP ${response.status}`);
    }
    return response.json();
  }

  async #getToken() {
    if (this.token && Date.now() < this.tokenExpiresAt - TOKEN_MARGIN_MS) {
      return this.token;
    }
    const body = await this.#request(`${API}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
      }),
    });
    this.token = body.access_token;
    this.tokenExpiresAt = Date.now() + Number(body.expires_in ?? 3600) * 1000;
    return this.token;
  }

  async #get(path, params = {}) {
    const token = await this.#getToken();
    const query = new URLSearchParams(params).toString();
    return this.#request(`${API}${path}${query ? `?${query}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  /** First sensor of the account, used when the user gives no sensor id. */
  async findSensorId() {
    const user = await this.#get('/users/current');
    for (const location of user.locations ?? []) {
      const sensor = (location.sensors ?? [])[0];
      if (sensor?.sensorId) {
        return sensor.sensorId;
      }
    }
    throw new Error('No Neurio sensor found on this account');
  }

  /**
   * Read the live power (W) and the energy of the current day (kWh).
   * The API gives energy in watt-seconds.
   */
  async readSensor(sensorId, now = new Date()) {
    const live = await this.#get('/samples/live/last', { sensorId });
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const stats = await this.#get('/samples/stats', {
      sensorId,
      start: startOfDay.toISOString(),
      end: now.toISOString(),
      granularity: 'days',
      frequency: '1',
    });
    const day = Array.isArray(stats) ? (stats[0] ?? {}) : {};
    const toKwh = (wattSeconds) => Math.round((Number(wattSeconds ?? 0) / 3_600_000) * 100) / 100;
    return {
      consumptionPower: Math.round(Number(live.consumptionPower ?? 0)),
      generationPower: Math.round(Number(live.generationPower ?? 0)),
      dailyConsumption: toKwh(day.consumptionEnergy),
      dailyGeneration: toKwh(day.generationEnergy),
    };
  }
}
