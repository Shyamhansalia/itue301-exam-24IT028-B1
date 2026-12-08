// End-to-end API checks. Needs server running + seeded DB.  Usage: node scripts/apiTests.js
require('dotenv').config();
const BASE = process.env.API_URL || 'http://localhost:5000/api/v1';
let pass = 0, fail = 0;

async function call(method, path, body, token) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try { data = await res.json(); } catch (e) {}
  return { status: res.status, data, cache: res.headers.get('x-cache') };
}
function check(name, cond, extra = '') {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name} ${extra}`);
  cond ? pass++ : fail++;
}

(async () => {
  const agentPassword = process.env.SEED_AGENT_PASSWORD;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!agentPassword || !adminPassword) {
    throw new Error('Set SEED_AGENT_PASSWORD and SEED_ADMIN_PASSWORD to the same values used by npm run seed before running API checks.');
  }
  const email = `test${Date.now()}@example.com`;
  let r = await call('POST', '/auth/register', { name: 'Test', email, password: 'secret12', role: 'admin' });
  check('register -> 201, role forced to customer, no hash', r.status === 201 && r.data.user.role === 'customer' && !r.data.user.passwordHash, JSON.stringify(r.data.user));
  r = await call('POST', '/auth/register', { name: 'Test', email, password: 'secret12' });
  check('duplicate email -> 409', r.status === 409, r.data.message);
  r = await call('POST', '/auth/register', { name: 'x' });
  check('register missing fields -> 400', r.status === 400);

  r = await call('POST', '/auth/login', { email, password: 'wrong' });
  check('wrong password -> 401', r.status === 401);
  r = await call('POST', '/auth/login', { email, password: 'secret12' });
  const token = r.data.token;
  check('login -> 200 + token, no hash', r.status === 200 && token && !r.data.user.passwordHash);
  const [, payload] = token.split('.');
  const p = JSON.parse(Buffer.from(payload, 'base64url').toString());
  check('JWT expires in 1 hour', p.exp - p.iat === 3600, `(exp-iat=${p.exp - p.iat}s)`);
  const agentEmail = process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com';
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@swiftparcel.com';
  r = await call('POST', '/auth/login', { email: agentEmail, password: agentPassword });
  const agent = r.data.token;
  r = await call('POST', '/auth/login', { email: adminEmail, password: adminPassword });
  const admin = r.data.token;
  check('seeded agent and admin accounts can log in', !!agent && !!admin, `agent=${r.status}`);

  r = await call('GET', '/hubs');
  check('GET /hubs without token -> 401', r.status === 401);
  r = await call('GET', '/hubs', null, token);
  const hubs = r.data.hubs;
  const good = hubs.find((h) => h.isOperational), bad = hubs.find((h) => !h.isOperational);
  check('GET /hubs -> 200 with 3 hubs incl. one non-operational', r.status === 200 && hubs.length === 3 && !!bad);
  r = await call('GET', '/hubs', null, token); check('second GET /hubs is X-Cache HIT', r.cache === 'HIT');
  r = await call('PATCH', `/hubs/${good._id}`, { city: good.city }, token);
  check('customer PATCH hub -> 403', r.status === 403);
  r = await call('PATCH', `/hubs/${good._id}`, { city: good.city }, agent);
  check('agent PATCH hub -> 200', r.status === 200);
  r = await call('GET', '/hubs', null, token); check('GET after hub update is X-Cache MISS', r.cache === 'MISS');
  r = await call('PATCH', `/hubs/${good._id}`, { pincode: '12' }, agent);
  check('hub invalid pincode -> 400', r.status === 400, r.data.errors?.[0]);
  r = await call('PATCH', '/hubs/not-an-id', { city: 'x' }, agent);
  check('invalid ObjectId -> 400', r.status === 400, r.data.message);
  r = await call('PATCH', '/hubs/64b7f0f0f0f0f0f0f0f0f0f0', { city: 'x' }, agent);
  check('unknown hub -> 404', r.status === 404);

  const body = { originHub: good._id, destinationCity: 'Mumbai', destinationPincode: '400001', weightKg: 2.5, service: 'express' };
  r = await call('POST', '/parcels', body);
  check('book without token -> 401', r.status === 401);
  r = await call('POST', '/parcels', body, 'garbage');
  check('book with bad token -> 401', r.status === 401);
  r = await call('POST', '/parcels', body, agent);
  check('agent cannot book as a customer -> 403', r.status === 403);
  const t0 = Date.now();
  r = await call('POST', '/parcels', body, token);
  const ms = Date.now() - t0;
  const parcel = r.data.parcel;
  check('book -> 201', r.status === 201);
  check('tracking ID matches SP########', /^SP\d{8}$/.test(parcel.trackingId), parcel.trackingId);
  check('server charge = round((50+20*2.5)*1.5)=150', parcel.charge === 150, `charge=${parcel.charge}`);
  check('booking responds fast (<1000ms, SMS takes 2000ms)', ms < 1000, `${ms}ms`);
  r = await call('POST', '/parcels', { ...body, weightKg: 1, service: 'standard', charge: 1 }, token);
  check('client-sent charge ignored (standard 1kg = 70)', r.data.parcel.charge === 70);
  const std = r.data.parcel;
  r = await call('POST', '/parcels', { ...body, originHub: bad._id }, token);
  check('non-operational hub -> 422', r.status === 422, r.data.message);
  r = await call('POST', '/parcels', { ...body, originHub: '64b7f0f0f0f0f0f0f0f0f0f0' }, token);
  check('unknown hub -> 400', r.status === 400);
  for (const [label, patch] of [['weight 0.05', { weightKg: 0.05 }], ['weight 31', { weightKg: 31 }], ['pincode 12345', { destinationPincode: '12345' }], ['service bogus', { service: 'x' }]]) {
    r = await call('POST', '/parcels', { ...body, ...patch }, token);
    check(`validation: ${label} -> 400`, r.status === 400, r.data.errors?.[0]);
  }
  r = await call('POST', '/parcels', { ...body, weightKg: 30 }, token); check('weight 30 accepted', r.status === 201);
  r = await call('POST', '/parcels', { ...body, weightKg: 0.1 }, token); check('weight 0.1 accepted', r.status === 201);

  r = await call('GET', '/parcels/my', null, token);
  const list = r.data.parcels;
  const sorted = list.every((p, i) => i === 0 || new Date(list[i - 1].createdAt) >= new Date(p.createdAt));
  check('GET /parcels/my newest first + hub populated', r.status === 200 && sorted && typeof list[0].originHub === 'object' && !!list[0].originHub.name, `${list.length} parcels`);
  r = await call('GET', '/parcels', null, token); check('customer cannot list all parcels -> 403', r.status === 403);
  r = await call('GET', '/parcels', null, agent);
  check('agent can list all parcels with populated customer and hub', r.status === 200 && r.data.parcels.length > 0 && typeof r.data.parcels[0].customerId === 'object' && typeof r.data.parcels[0].originHub === 'object');
  r = await call('POST', '/auth/register', { name: 'Other', email: `o${Date.now()}@example.com`, password: 'secret12' });
  r = await call('POST', '/auth/login', { email: r.data.user.email, password: 'secret12' });
  const other = r.data.token;
  r = await call('GET', '/parcels/my', null, other); check("other user doesn't see my parcels", r.data.parcels.length === 0);

  r = await call('PATCH', `/parcels/${std._id}/cancel`, null, other); check('non-owner cancel -> 403', r.status === 403);
  r = await call('PATCH', `/parcels/${std._id}/cancel`, null, token); check('owner cancel booked -> 200 cancelled', r.status === 200 && r.data.parcel.status === 'cancelled');
  r = await call('PATCH', `/parcels/${std._id}/cancel`, null, token); check('cancel again -> 409', r.status === 409);
  r = await call('PATCH', '/parcels/xyz/cancel', null, token); check('cancel invalid id -> 400', r.status === 400);

  r = await call('PATCH', `/parcels/${parcel._id}/status`, { status: 'in-transit' }, token); check('customer status update -> 403', r.status === 403);
  r = await call('PATCH', `/parcels/${parcel._id}/status`, { status: 'delivered' }, agent); check('skip steps -> 409', r.status === 409, r.data.message);
  for (const s of ['in-transit', 'out-for-delivery', 'delivered']) {
    r = await call('PATCH', `/parcels/${parcel._id}/status`, { status: s }, agent);
    check(`agent -> ${s}`, r.status === 200 && r.data.parcel.status === s);
  }
  r = await call('PATCH', `/parcels/${parcel._id}/status`, { status: 'in-transit' }, agent); check('delivered is final -> 409', r.status === 409);
  r = await call('PATCH', `/parcels/${std._id}/status`, { status: 'in-transit' }, agent); check('cancelled cannot progress -> 409', r.status === 409);
  const inTransit = (await call('POST', '/parcels', body, token)).data.parcel;
  await call('PATCH', `/parcels/${inTransit._id}/status`, { status: 'in-transit' }, agent);
  r = await call('PATCH', `/parcels/${inTransit._id}/cancel`, null, token); check('cancel in-transit parcel -> 409', r.status === 409);

  r = await call('GET', '/admin/dashboard', null, token); check('customer admin dashboard access -> 403', r.status === 403);
  r = await call('GET', '/admin/dashboard', null, agent); check('agent admin dashboard access -> 403', r.status === 403);
  r = await call('GET', '/admin/dashboard', null, admin);
  check('admin dashboard returns customers, agents, hubs, parcels', r.status === 200 && Array.isArray(r.data.customers) && Array.isArray(r.data.agents) && Array.isArray(r.data.hubs) && Array.isArray(r.data.parcels));

  r = await call('GET', '/nope'); check('unknown route -> 404 JSON', r.status === 404 && !!r.data.message);
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
