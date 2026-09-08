import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = 'http://127.0.0.1:5000';

test('1. Backend Server Health Check', async () => {
  const res = await fetch(`${BASE_URL}/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, 'healthy');
  assert.equal(data.components.mongodb.status, 'connected');
  assert.equal(data.components.securityEngine.status, 'healthy');
});

test('2. Authentication System & RBAC', async () => {
  // Test invalid credentials
  const failRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@quantumshield.demo', password: 'wrongpassword' })
  });
  assert.equal(failRes.status, 401);

  // Test valid admin credentials
  const successRes = await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@quantumshield.demo', password: 'password123' })
  });
  assert.equal(successRes.status, 200);
  const authData = await successRes.json();
  assert.ok(authData.data.token);
  assert.equal(authData.data.user.role, 'ADMIN');
});

test('3. CBOM Inventory Management', async () => {
  const auth = await (await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@quantumshield.demo', password: 'password123' })
  })).json();
  const token = auth.data.token;

  const res = await fetch(`${BASE_URL}/api/v1/assets`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  const list = Array.isArray(data.data) ? data.data : data.data.assets;
  assert.ok(list.length > 0, 'Should return seeded assets');
  assert.ok(list[0].name, 'Asset should have a name');
  assert.ok(list[0].algorithm, 'Asset should have an algorithm');
  assert.ok(list[0].overallScore !== undefined, 'Asset should have risk score');
});

test('4. Future Risk Simulation (Mosca Horizon)', async () => {
  const auth = await (await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@quantumshield.demo', password: 'password123' })
  })).json();
  const token = auth.data.token;

  const res = await fetch(`${BASE_URL}/api/v1/simulator`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      algorithm: 'RSA-2048',
      keySize: 2048,
      sensitivity: 'HIGH',
      lifetime: 'YEARS_10',
      exposure: 'INTERNET'
    })
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.data.migrationPriority, 'immediate');
  assert.ok(data.data.currentScore >= 60);
  assert.ok(data.data.timelineEvents.length >= 3);
});

test('5. PQC Migration Recommendations (NIST Standards)', async () => {
  const auth = await (await fetch(`${BASE_URL}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@quantumshield.demo', password: 'password123' })
  })).json();
  const token = auth.data.token;

  const res = await fetch(`${BASE_URL}/api/v1/recommendations`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.data.length >= 4);
  assert.ok(data.data.some(r => r.recommendedDirection.includes('ML-KEM')));
});
