// Measures real GET /hubs timings: 3 MISS + 3 HIT. Needs the server running and the seed done.
// A PATCH on a hub before each MISS clears the cache. Usage: npm run measure:cache
require('dotenv').config();
const BASE = process.env.API_URL || 'http://localhost:5000/api/v1';

async function timedGet(auth) {
  const t = process.hrtime.bigint();
  const res = await fetch(`${BASE}/hubs`, { headers: auth });
  await res.json();
  const ms = Number(process.hrtime.bigint() - t) / 1e6;
  return { cache: res.headers.get('x-cache'), ms };
}

(async () => {
  const login = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com', password: process.env.SEED_AGENT_PASSWORD }),
  }).then((r) => r.json());
  if (!login.token) throw new Error('Set SEED_AGENT_PASSWORD to the seeded agent password in backend/.env');
  const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` };
  const hubs = (await fetch(`${BASE}/hubs`, { headers: auth }).then((r) => r.json())).hubs;

  const misses = [], hits = [];
  for (let i = 0; i < 3; i++) {
    await fetch(`${BASE}/hubs/${hubs[0]._id}`, { method: 'PATCH', headers: auth, body: JSON.stringify({ city: hubs[0].city }) }); // invalidates
    misses.push(await timedGet(auth));
    hits.push(await timedGet(auth));
  }
  const avg = (a) => (a.reduce((s, x) => s + x.ms, 0) / a.length).toFixed(2);
  console.log('MISS:', misses.map((m) => `${m.cache} ${m.ms.toFixed(2)}ms`).join(' | '), `| avg ${avg(misses)}ms`);
  console.log('HIT :', hits.map((m) => `${m.cache} ${m.ms.toFixed(2)}ms`).join(' | '), `| avg ${avg(hits)}ms`);
})();
