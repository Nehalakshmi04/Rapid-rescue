// End-to-end API test. Needs a running MongoDB; uses a throwaway database.
//   MONGODB_URI=mongodb://127.0.0.1:27017/rapid-rescue-test npm test
process.env.MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rapid-rescue-test';
process.env.JWT_SECRET = 'test-secret';

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { io: ioClient } = require('socket.io-client');
const connectDB = require('../config/db');
const User = require('../models/User');
const { server } = require('../server');

let base;
const call = async (method, path, token, body, isForm) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  const res = await fetch(base + path, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined });
  return { status: res.status, body: await res.json() };
};

const CENTER = { latitude: 12.9716, longitude: 77.5946 };
const tokens = {};

before(async () => {
  await connectDB();
  await mongoose.connection.db.dropDatabase();
  await connectDB();
  await new Promise(r => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
  await User.create({ name: 'Admin', email: 'admin@test.io', phoneNumber: '+910000000000', password: 'Admin@123', userType: 'admin', isVerified: true });
});

after(async () => {
  await mongoose.connection.db.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('help seeker registers and logs in', async () => {
  const fd = new FormData();
  Object.entries({ name: 'Priya', email: 'priya@test.io', phoneNumber: '+919000000001', password: 'secret1', userType: 'helpSeeker' })
    .forEach(([k, v]) => fd.append(k, v));
  const r = await call('POST', '/api/auth/register', null, fd, true);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.user.userType, 'helpSeeker');
  assert.equal(r.body.user.password, undefined);

  const bad = await call('POST', '/api/auth/login', null, { identifier: 'priya@test.io', password: 'wrong' });
  assert.equal(bad.status, 401);
  const ok = await call('POST', '/api/auth/login', null, { identifier: '+919000000001', password: 'secret1' });
  assert.equal(ok.status, 200);
  tokens.seeker = ok.body.token;

  const dup = await call('POST', '/api/auth/register', null, fd, true);
  assert.equal(dup.status, 409);
});

test('volunteer must upload ID and be approved by admin', async () => {
  const fd = new FormData();
  Object.entries({ name: 'Arjun', email: 'arjun@test.io', phoneNumber: '+919000000002', password: 'secret1', userType: 'volunteer', domains: JSON.stringify(['medical', 'accident']) })
    .forEach(([k, v]) => fd.append(k, v));
  const noId = await call('POST', '/api/auth/register', null, fd, true);
  assert.equal(noId.status, 400);

  fd.append('idProof', new Blob(['fake image'], { type: 'image/png' }), 'id.png');
  const r = await call('POST', '/api/auth/register', null, fd, true);
  assert.equal(r.status, 201, JSON.stringify(r.body));
  assert.equal(r.body.user.isVerified, false);
  tokens.vol = r.body.token;
  tokens.volId = r.body.user._id;

  const goOnline = await call('PUT', '/api/users/me/availability', tokens.vol, { isAvailable: true, ...CENTER });
  assert.equal(goOnline.status, 403);

  const admin = await call('POST', '/api/auth/login', null, { identifier: 'admin@test.io', password: 'Admin@123' });
  tokens.admin = admin.body.token;
  const forbidden = await call('GET', '/api/admin/stats', tokens.seeker);
  assert.equal(forbidden.status, 403);
  const pending = await call('GET', '/api/admin/users?role=volunteer&status=pending', tokens.admin);
  assert.equal(pending.body.items.length, 1);
  assert.equal(pending.body.items[0].verificationDocuments.length, 1);

  const approve = await call('POST', `/api/admin/users/${tokens.volId}/verify`, tokens.admin, { approve: true });
  assert.equal(approve.body.user.isVerified, true);
  const online = await call('PUT', '/api/users/me/availability', tokens.vol, { isAvailable: true, latitude: CENTER.latitude + 0.01, longitude: CENTER.longitude });
  assert.equal(online.status, 200);
  assert.equal(online.body.user.isAvailable, true);
});

test('SOS matches nearby volunteer, live tracking and full lifecycle', async () => {
  const volSocket = ioClient(base, { auth: { token: tokens.vol }, transports: ['websocket'] });
  const seekerSocket = ioClient(base, { auth: { token: tokens.seeker }, transports: ['websocket'] });
  await Promise.all([new Promise(r => volSocket.on('connect', r)), new Promise(r => seekerSocket.on('connect', r))]);
  const alert = new Promise(r => volSocket.once('request:new', r));

  const created = await call('POST', '/api/requests', tokens.seeker, { domain: 'medical', severity: 'high', description: 'Chest pain', ...CENTER });
  assert.equal(created.status, 201, JSON.stringify(created.body));
  assert.equal(created.body.matched, 1);
  const id = created.body.request._id;
  assert.equal(created.body.request.priority, 5);
  const alerted = await alert;
  assert.equal(alerted._id, id);
  assert.ok(alerted.distance > 1000 && alerted.distance < 1200);

  const second = await call('POST', '/api/requests', tokens.seeker, { domain: 'fire', severity: 'low', ...CENTER });
  assert.equal(second.status, 409);

  const nearby = await call('GET', '/api/requests/nearby', tokens.vol);
  assert.equal(nearby.body.items.length, 1);

  const accepted = await call('POST', `/api/requests/${id}/accept`, tokens.vol);
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.request.status, 'accepted');
  assert.equal(accepted.body.request.assignedTo.name, 'Arjun');
  const again = await call('POST', `/api/requests/${id}/accept`, tokens.vol);
  assert.equal(again.status, 409);

  // Live location reaches the requester watching the request.
  await new Promise(r => seekerSocket.emit('request:watch', id, r));
  const moved = new Promise(r => seekerSocket.once('volunteer:location', r));
  volSocket.emit('volunteer:location', { latitude: CENTER.latitude + 0.005, longitude: CENTER.longitude });
  const pos = await moved;
  assert.equal(pos.requestId, id);
  assert.equal(pos.latitude, CENTER.latitude + 0.005);

  assert.equal((await call('POST', `/api/requests/${id}/arrive`, tokens.vol)).body.request.status, 'inProgress');
  assert.equal((await call('POST', `/api/requests/${id}/complete`, tokens.vol)).body.request.status, 'completed');
  const fb = await call('POST', `/api/requests/${id}/feedback`, tokens.seeker, { rating: 5, comment: 'Thank you' });
  assert.equal(fb.body.request.feedback.rating, 5);

  const me = await call('GET', '/api/auth/me', tokens.vol);
  assert.equal(me.body.user.completedRequests, 1);
  assert.equal(me.body.user.rating, 5);
  assert.equal(me.body.user.activeRequest, null);

  const stats = await call('GET', '/api/admin/stats', tokens.admin);
  assert.equal(stats.body.completedRequests, 1);
  assert.ok(stats.body.avgResponseSec >= 0);

  volSocket.close();
  seekerSocket.close();
});

test('skill filter, admin assign, escalate and cancel', async () => {
  const r = await call('POST', '/api/requests', tokens.seeker, { domain: 'fire', severity: 'medium', ...CENTER });
  assert.equal(r.body.matched, 0, 'volunteer without fire skill must not be matched');
  const id = r.body.request._id;

  const assigned = await call('POST', `/api/admin/requests/${id}/assign`, tokens.admin, { volunteerId: tokens.volId });
  assert.equal(assigned.body.request.status, 'accepted');
  const esc = await call('POST', `/api/admin/requests/${id}/escalate`, tokens.admin, { type: 'fire', contact: '101', reason: 'Spreading' });
  assert.equal(esc.body.request.status, 'escalated');
  const cancel = await call('POST', `/api/requests/${id}/cancel`, tokens.seeker, { reason: 'Fire brigade arrived' });
  assert.equal(cancel.body.request.status, 'cancelled');
  const me = await call('GET', '/api/auth/me', tokens.vol);
  assert.equal(me.body.user.activeRequest, null);
});

test('blocked users are locked out', async () => {
  const seeker = await call('GET', '/api/auth/me', tokens.seeker);
  await call('POST', `/api/admin/users/${seeker.body.user._id}/block`, tokens.admin, { blocked: true });
  const r = await call('GET', '/api/requests/mine', tokens.seeker);
  assert.equal(r.status, 403);
});
