// Local review harness. Uses only disposable MongoDB, never an application URI.
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';

const backend = new URL(process.env.AUTH_BACKEND_PATH ? `file://${process.env.AUTH_BACKEND_PATH.replace(/\/$/, '')}/` : '../../manly_motorrad_backend/', import.meta.url);
const require = createRequire(new URL('package.json', backend));
const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const storefront = process.env.REVIEW_STOREFRONT_ORIGIN || 'http://localhost:3013';
process.env.NODE_ENV = 'test';
process.env.STOREFRONT_ORIGINS = storefront;
process.env.PASSWORD_RESET_URL = `${storefront}/reset-password`;
process.env.AUTH_MAIL_MODE = 'local';
delete process.env.TRUST_PROXY;
const { app } = await import(new URL('src/app.js', backend));
const { User } = await import(new URL('src/models/user.model.js', backend));
const { Session } = await import(new URL('src/models/session.model.js', backend));
const { AuthRateLimit } = await import(new URL('src/models/auth-rate-limit.model.js', backend));
const { Product } = await import(new URL('src/models/product.models.js', backend));
const { seedCatalogFixtures } = await import(new URL('tests/helpers/catalog-fixtures.js', backend));
const { provisionOwner } = await import(new URL('scripts/provision-owner.js', backend));
const mongo = await MongoMemoryServer.create();
await mongoose.connect(mongo.getUri(), { dbName: 'frontend_auth_m2_review_disposable' });
await Promise.all([User.init(), Session.init(), AuthRateLimit.init(), Product.init()]);
const { category } = await seedCatalogFixtures();
await Product.create({ name: 'Synthetic uncategorized part', category: category._id, price: 0, stock: 0, slug: 'uncategorized-part', publicationState: 'published', publicCatalog: { name: 'Uncategorized review part', category: null } });
const owner = await User.create({ username: 'review-owner', fullname: 'Review Owner', email: 'owner@example.test', password: 'ReviewOwner!2026' });
await provisionOwner(String(owner._id));
await User.create({ username: 'review-rider', fullname: 'Review Rider', email: 'rider@example.test', password: 'ReviewRider!2026' });
const server = app.listen(8000, '127.0.0.1', () => {
  console.log(`Disposable auth/catalogue backend listening on 127.0.0.1:8000 for ${storefront}`);
  console.log('Local owner: review-owner / ReviewOwner!2026');
  console.log('Local customer: review-rider / ReviewRider!2026');
  console.log('Type recovery-check to test the local adapter through the storefront proxy; no tokens are logged.');
  console.log('Type clear-review-limits to clear only this disposable database’s test rate limits.');
});
async function localRecoveryCheck() {
  const assert = (await import('node:assert/strict')).default;
  const username = `recovery-${Date.now()}`;
  const email = `${username}@example.test`;
  await User.create({ username, fullname: 'Local Recovery Test', email, password: 'RecoveryBefore!2026' });
  const request = async (endpoint, body, cookie) => {
    const response = await fetch(`${storefront}/api/users/${endpoint}`, { method: body === undefined ? 'GET' : 'POST',
      headers: { Origin: storefront, 'X-Requested-With': 'manly-storefront', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(cookie ? { Cookie: cookie } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body), redirect: 'manual' });
    return { status: response.status, body: await response.json(), cookies: response.headers.getSetCookie() };
  };
  const login = await request('login', { loginField: email, password: 'RecoveryBefore!2026' });
  assert.equal(login.status, 200);
  const cookie = login.cookies[0].split(';')[0];
  const known = await request('forgot-password', { email });
  const unknown = await request('forgot-password', { email: 'nobody@example.test' });
  assert.equal(known.status, 202); assert.deepEqual(known.body, unknown.body);
  const messages = app.locals.recoveryMailer.messages;
  const mail = messages.findLast(message => message.to === email && message.deliver);
  assert.ok(mail); assert.ok(messages.some(message => message.deliver === false));
  const url = new URL(mail.url);
  assert.equal(url.pathname, '/reset-password'); assert.equal(url.search, '');
  const token = new URLSearchParams(url.hash.slice(1)).get('token');
  assert.ok(token);
  const reset = await request('reset-password', { token, password: 'RecoveryAfter!2026' }, cookie);
  assert.equal(reset.status, 200); assert.ok(reset.cookies.some(value => /manly_session=;/.test(value)));
  assert.equal((await request('me', undefined, cookie)).status, 401);
  assert.equal((await request('reset-password', { token, password: 'RecoveryAfter!2026' })).status, 400);
  assert.equal((await request('login', { loginField: email, password: 'RecoveryBefore!2026' })).status, 401);
  assert.equal((await request('login', { loginField: email, password: 'RecoveryAfter!2026' })).status, 200);
  const mailer = app.locals.recoveryMailer;
  try {
    app.locals.recoveryMailer = undefined;
    const unavailableKnown = await request('forgot-password', { email });
    const unavailableUnknown = await request('forgot-password', { email: 'nobody@example.test' });
    assert.equal(unavailableKnown.status, 503); assert.deepEqual(unavailableKnown.body, unavailableUnknown.body);
  } finally { app.locals.recoveryMailer = mailer; }
  console.log('PASS LOCAL ADAPTER: uniform known/unknown responses; in-memory reset link; reset/clearing cookie; old-session revocation; single-use token; old/new password; uniform unavailable 503. No real email sent.');
}
const input = createInterface({ input: process.stdin });
input.on('line', line => {
  if (line.trim() === 'recovery-check') void localRecoveryCheck().catch(() => console.error('FAIL local recovery adapter check'));
  if (line.trim() === 'clear-review-limits') void AuthRateLimit.deleteMany({}).then(() => console.log('Cleared disposable review rate limits.'));
});
async function stop() {
  input.close();
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect(); await mongo.stop(); process.exit(0);
}
process.once('SIGINT', stop); process.once('SIGTERM', stop);
