import assert from 'node:assert/strict';
const origin = process.env.REVIEW_STOREFRONT_ORIGIN || 'http://localhost:3013';
async function api(endpoint, { method = 'GET', body, cookie, secure = true, headers = {}, raw } = {}) {
  const response = await fetch(`${origin}/api/users/${endpoint}`, {
    method, redirect: 'manual', headers: {
      ...(method === 'GET' || !secure ? {} : { Origin: origin, 'X-Requested-With': 'manly-storefront' }),
      ...(body === undefined && raw === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(cookie ? { Cookie: cookie } : {}), ...headers,
    }, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const text = await response.text();
  return { response, status: response.status, body: text ? JSON.parse(text) : null, cookies: response.headers.getSetCookie() };
}
const error = (result, status, message) => {
  assert.equal(result.status, status);
  assert.deepEqual(result.body, { success: false, message, errors: [] });
};
const guest = await api('me'); error(guest, 401, 'Authentication required');
for (const path of ['/admin', '/account']) {
  const response = await fetch(origin + path, { redirect: 'manual' });
  assert.equal(response.status, 307);
  assert.equal(response.headers.get('location'), `/login?next=${encodeURIComponent(path)}`);
}
console.log('PASS REAL BACKEND: guest session 401; server-side admin/account redirects');
error(await api('login', { method: 'POST', body: {}, secure: false }), 403, 'Request origin is not allowed');
error(await api('login', { method: 'POST', body: {}, headers: { Origin: 'https://unapproved.invalid' } }), 403, 'Request origin is not allowed');
error(await api('login', { method: 'POST', body: {}, headers: { 'X-Requested-With': '' } }), 403, 'Required request header is missing');
error(await api('login', { method: 'POST', raw: '{broken' }), 400, 'Invalid JSON');
error(await api('login', { method: 'POST', raw: '{}', headers: { 'Content-Type': 'text/plain' } }), 415, 'Content-Type must be application/json');
assert.equal((await api('arbitrary-upstream')).status, 404);
console.log('PASS PROXY: unchanged Origin/custom headers; missing/unapproved headers rejected; raw body and Content-Type preserved; endpoint allowlist');
const stamp = Date.now();
const registration = await api('register', { method: 'POST', body: { username: `http-${stamp}`, fullname: 'HTTP Review Rider', email: `http-${stamp}@example.test`, password: 'HttpReview!2026' } });
assert.equal(registration.status, 201); assert.equal(registration.body.statusCode, 201);
assert.equal(registration.body.data.user.role, 'customer');
assert.equal(registration.cookies.length, 1);
const setCookie = registration.cookies[0];
assert.match(setCookie, /HttpOnly/); assert.match(setCookie, /SameSite=Lax/); assert.match(setCookie, /Path=\//); assert.match(setCookie, /Max-Age=604800/);
assert.doesNotMatch(setCookie, /Domain=|Secure/);
let cookie = setCookie.split(';')[0];
assert.equal((await api('me', { cookie })).body.data.user.username, `http-${stamp}`);
const updated = await api('me', { method: 'PATCH', cookie, body: { fullname: 'Updated HTTP Rider', phone: '12345', address: 'Synthetic address' } });
assert.equal(updated.status, 200); assert.equal(updated.body.data.user.fullname, 'Updated HTTP Rider');
assert.equal((await api('me', { method: 'PATCH', cookie, body: { phone: null, address: null } })).body.data.user.phone, null);
const invalid = await api('me', { method: 'PATCH', cookie, body: { role: 'owner' } });
assert.equal(invalid.status, 400); assert.deepEqual(invalid.body.errors, [{ field: 'role', message: 'Unsupported field' }]);
const denied = await fetch(origin + '/admin', { headers: { Cookie: cookie }, redirect: 'manual' });
assert.equal(denied.status, 200); assert.match(await denied.text(), /Access denied/);
console.log('PASS REAL BACKEND: signup 201; host-only cookie; Cookie forwarding; profile update/null clearing; field errors; customer admin denial');
const logout = await api('logout', { method: 'POST', cookie });
assert.equal(logout.status, 200); assert.ok(logout.cookies.some(value => /manly_session=;/.test(value)));
error(await api('me', { cookie }), 401, 'Authentication required');
assert.equal((await api('logout', { method: 'POST' })).status, 200);
console.log('PASS REAL BACKEND: bodyless logout and clearing cookie; revoked-session rejection; idempotent logout');
const owner = await api('login', { method: 'POST', body: { loginField: 'review-owner', password: 'ReviewOwner!2026' } });
assert.equal(owner.status, 200); assert.equal(owner.body.data.user.role, 'owner');
cookie = owner.cookies[0].split(';')[0];
for (let i = 0; i < 2; i++) {
  const response = await fetch(origin + '/admin', { headers: { Cookie: cookie }, redirect: 'manual' });
  assert.equal(response.status, 200); assert.match(await response.text(), /Welcome to the workshop/);
}
await api('logout', { method: 'POST', cookie });
const revoked = await fetch(origin + '/admin', { headers: { Cookie: cookie }, redirect: 'manual' });
assert.equal(revoked.status, 307);
console.log('PASS REAL BACKEND: owner direct admin request/reload and logout removes server access');
const service = await fetch('http://localhost:3014/api/users/me');
assert.equal(service.status, 502); assert.equal((await service.json()).message, 'Authentication service unavailable');
for (const path of ['/admin', '/account']) {
  const response = await fetch('http://localhost:3014' + path, { redirect: 'manual' });
  assert.equal(response.status, 200); assert.equal(response.headers.get('location'), null);
  assert.match(await response.text(), /We couldn’t check your session/);
}
console.log('PASS UNREACHABLE-UPSTREAM CHECK: proxy 502; protected pages show session service error, no login redirect');
const catalogue = await fetch(origin + '/catalog');
assert.equal(catalogue.status, 200); assert.match(await catalogue.text(), /Uncategorized review part/);
const outdated = await fetch(origin + '/catalog?category=Tank+%26+trim');
assert.match(await outdated.text(), /Clear filters/);
console.log('PASS CATALOGUE AGAINST REAL BACKEND: guest browsing, null-category listing and invalid-filter action');
