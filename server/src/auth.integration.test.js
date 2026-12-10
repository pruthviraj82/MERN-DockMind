import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/index.js';

const email = `test-${Date.now()}@example.com`;
const password = 'Password123';

before(async () => {
  await connectDB();
});

after(async () => {
  await User.deleteOne({ email });
  await disconnectDB();
});

test('register, duplicate register, login, wrong password, and /me', async () => {
  const registered = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Integration Test', email, password });
  assert.equal(registered.status, 201);
  assert.ok(registered.body.token);

  const duplicate = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Integration Test', email, password });
  assert.equal(duplicate.status, 409);

  const loggedIn = await request(app).post('/api/auth/login').send({ email, password });
  assert.equal(loggedIn.status, 200);

  const wrongPassword = await request(app).post('/api/auth/login').send({ email, password: 'wrong' });
  assert.equal(wrongPassword.status, 401);

  const me = await request(app)
    .get('/api/auth/me')
    .set('Authorization', `Bearer ${loggedIn.body.token}`);
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, email);
});