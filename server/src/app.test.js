import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from './app.js';

test('GET /health returns ok', async () => {
  const res = await request(app).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
});

test('GET /unknown-route returns 404', async () => {
  const res = await request(app).get('/unknown-route');
  assert.equal(res.status, 404);
  assert.match(res.body.message, /Route not found/);
});

test('register rejects an invalid email', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test', email: 'not-an-email', password: 'Password123' });
  assert.equal(res.status, 400);
});

test('register rejects a short password', async () => {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test', email: 'test@example.com', password: '123' });
  assert.equal(res.status, 400);
});

test('GET /api/auth/me without a token is rejected', async () => {
  const res = await request(app).get('/api/auth/me');
  assert.equal(res.status, 401);
});

test('GET /api/auth/me with a garbage token is rejected', async () => {
  const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer garbage');
  assert.equal(res.status, 401);
});

test('POST /api/documents without auth is rejected before any file is read', async () => {
  const res = await request(app).post('/api/documents');
  assert.equal(res.status, 401);
});