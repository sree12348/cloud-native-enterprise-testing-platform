import { test, expect } from '@playwright/test';

test('GET /hello should return success', async ({ request }) => {
  const response = await request.get('/hello');

  expect(response.status()).toBe(200);

  const body = await response.text();
  expect(body.length).toBeGreaterThan(0);
});

test('GET /api/platform should return platform information', async ({ request }) => {
  const response = await request.get('/api/platform');

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('application/json');

  const body = await response.json();

  expect(body.projectName).toBe('Enterprise Testing Platform');
  expect(body.status).toBe('Running');
  expect(body.version).toBe('1.0');
});

test('GET /actuator/health should return UP', async ({ request }) => {
  const response = await request.get('/actuator/health');

  expect(response.status()).toBe(200);

  const body = await response.json();
  expect(body.status).toBe('UP');
});

test('GET /actuator/prometheus should return metrics', async ({ request }) => {
  const response = await request.get('/actuator/prometheus');

  expect(response.status()).toBe(200);

  const body = await response.text();
  expect(body).toContain('jvm_');
});


test('GET invalid endpoint should return 404', async ({ request }) => {
  const response = await request.get('/invalid-endpoint');

  expect(response.status()).toBe(404);

  const body = await response.json();

  expect(body.status).toBe(404);
  expect(body.error).toBe('Not Found');
  expect(body.message).toBe('The requested endpoint was not found');
});

