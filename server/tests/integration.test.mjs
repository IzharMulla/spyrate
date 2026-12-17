import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';

let server;
let baseUrl;

test.before(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/spyrate_integration_test');
  await mongoose.connection.dropDatabase();
  const app = createApp();
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  server?.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('End-to-end: Seller creation -> duplicate handle 409 -> Report -> Admin verification -> Risk update', async () => {
  // 1. Register normal user
  const userReg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Reporter One',
      email: 'reporter@spyrate.test',
      password: 'Password123',
    }),
  });
  assert.equal(userReg.status, 201);
  const userCookie = userReg.headers.get('set-cookie').split(';')[0];

  // 2. Register and promote an admin directly in test DB
  const adminReg = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Mod One',
      email: 'mod@spyrate.test',
      password: 'Password123',
    }),
  });
  assert.equal(adminReg.status, 201);
  await User.updateOne({ email: 'mod@spyrate.test' }, { role: 'admin' });
  const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'mod@spyrate.test', password: 'Password123' }),
  });
  const adminCookie = adminLogin.headers.get('set-cookie').split(';')[0];

  // 3. Create seller
  const createRes = await fetch(`${baseUrl}/api/sellers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({
      businessName: 'Sketchy Sneakers',
      platform: 'instagram',
      handle: '@Sketchy_Kicks',
      category: 'fashion',
    }),
  });
  assert.equal(createRes.status, 201);
  const { seller } = await createRes.json();
  assert.equal(seller.normalizedHandle, 'sketchy_kicks');

  // 4. Duplicate normalized handle should return 409
  const dupRes = await fetch(`${baseUrl}/api/sellers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({
      businessName: 'Sketchy Sneakers Mirror',
      platform: 'instagram',
      handle: 'sketchy_kicks/',
    }),
  });
  assert.equal(dupRes.status, 409);

  // 5. Submit report (multipart FormData)
  const form = new FormData();
  form.append('type', 'scam_report');
  form.append('category', 'blocked_after_payment');
  form.append('amountLost', '5000');
  form.append('description', 'Transferred 5000 via UPI and was immediately blocked.');

  const reportRes = await fetch(`${baseUrl}/api/sellers/${seller._id}/reports`, {
    method: 'POST',
    headers: { Cookie: userCookie },
    body: form,
  });
  assert.equal(reportRes.status, 201);
  const { report } = await reportRes.json();
  assert.equal(report.status, 'pending');

  // 6. Normal user cannot moderate (403)
  const forbiddenMod = await fetch(`${baseUrl}/api/admin/reports/${report._id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ decision: 'verified' }),
  });
  assert.equal(forbiddenMod.status, 403);

  // 7. Admin verifies report -> seller riskScore rises
  const verifyRes = await fetch(`${baseUrl}/api/admin/reports/${report._id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ decision: 'verified', moderationNote: 'Confirmed UPI receipt' }),
  });
  assert.equal(verifyRes.status, 200);
  const verifiedPayload = await verifyRes.json();
  assert.equal(verifiedPayload.seller.verifiedReportCount, 1);
  assert.ok(verifiedPayload.seller.riskScore >= 35);
  assert.equal(verifiedPayload.seller.riskLevel, 'MEDIUM');

  // 8. Duplicate seller by normalized phone (+91 vs 10-digit) -> 409 Conflict
  const phoneSellerRes = await fetch(`${baseUrl}/api/sellers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({
      businessName: 'Phone Only Seller',
      platform: 'whatsapp',
      phone: '+91 98765 11111',
    }),
  });
  assert.equal(phoneSellerRes.status, 201);
  const { seller: phoneSeller } = await phoneSellerRes.json();

  const dupPhoneRes = await fetch(`${baseUrl}/api/sellers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({
      businessName: 'Phone Only Seller Duplicate',
      platform: 'whatsapp',
      phone: '9876511111',
    }),
  });
  assert.equal(dupPhoneRes.status, 409);

  // 9. Manual admin flag survives subsequent positive review verification
  const flagRes = await fetch(
    `${baseUrl}/api/admin/sellers/${phoneSeller._id}/verification`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ verificationStatus: 'flagged' }),
    }
  );
  assert.equal(flagRes.status, 200);
  const flaggedData = await flagRes.json();
  assert.equal(flaggedData.seller.manualFlagged, true);

  const posForm = new FormData();
  posForm.append('type', 'positive_review');
  posForm.append('category', 'genuine_experience');
  posForm.append('amountLost', '0');
  posForm.append('description', 'Order delivered on time with valid receipt.');
  const posReportRes = await fetch(`${baseUrl}/api/sellers/${phoneSeller._id}/reports`, {
    method: 'POST',
    headers: { Cookie: userCookie },
    body: posForm,
  });
  assert.equal(posReportRes.status, 201);
  const { report: posReport } = await posReportRes.json();

  const verifyPosRes = await fetch(`${baseUrl}/api/admin/reports/${posReport._id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ decision: 'verified' }),
  });
  assert.equal(verifyPosRes.status, 200);
  const afterPosData = await verifyPosRes.json();
  assert.equal(afterPosData.seller.verificationStatus, 'flagged');
  assert.equal(afterPosData.seller.manualFlagged, true);

  // 10. Repeated search query param (?q=a&q=b) returns 400 instead of crashing
  const badSearchRes = await fetch(`${baseUrl}/api/sellers/search?q=a&q=b`);
  assert.equal(badSearchRes.status, 400);
});
