import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, isConfigured, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings and trims credentials', () => {
  const config = normalizeConfig({
    client_id: ' id ',
    client_secret: 'secret\n',
    poll_frequency: '600',
    power_threshold: '2500',
  });
  assert.equal(config.client_id, 'id');
  assert.equal(config.client_secret, 'secret');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.power_threshold, 2500);
});

test('normalizeConfig falls back to the default for a non-numeric value', () => {
  assert.equal(normalizeConfig({ poll_frequency: 'abc' }).poll_frequency, 300);
});

test('isConfigured needs both the client id and the secret', () => {
  assert.equal(isConfigured(normalizeConfig()), false);
  assert.equal(isConfigured(normalizeConfig({ client_id: 'a' })), false);
  assert.equal(isConfigured(normalizeConfig({ client_id: 'a', client_secret: 'b' })), true);
});
