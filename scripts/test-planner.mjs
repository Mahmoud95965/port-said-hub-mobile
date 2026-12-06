// Stage 3 planner tests — run with: node scripts/test-planner.mjs
// Compiles the real src/lib/transit.ts with tsc to /tmp and asserts the
// BFS planner, instruction text, nearest-stop and the live /api/transit
// payload against the in-code fallback constants. No invented data:
// every expected route comes from the website's own constants.ts.
import { execSync } from 'node:child_process';
import { strict as assert } from 'node:assert';
import { writeFileSync } from 'node:fs';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = '/tmp/transit-test';
writeFileSync(
  '/tmp/transit-test-tsconfig.json',
  JSON.stringify({
    compilerOptions: {
      module: 'commonjs',
      target: 'es2020',
      esModuleInterop: true,
      skipLibCheck: true,
      rootDir: `${ROOT}src`,
      outDir: OUT,
    },
    files: [`${ROOT}src/lib/transit.ts`, `${ROOT}src/lib/site.ts`],
  }),
);
execSync(`npx tsc -p /tmp/transit-test-tsconfig.json`, { cwd: ROOT, stdio: 'pipe' });
const T = await import(`${OUT}/lib/transit.js`);

let passed = 0;
let failed = 0;
function check(name, fn) {
  try {
    fn();
    passed++;
    console.log(`  ok ${name}`);
  } catch (e) {
    failed++;
    console.log(`  FAIL ${name}: ${e.message}`);
  }
}

const net = T.fallbackNetwork();
const HOUSING = 'المعدية / السكن الجامعي';
const MEDICINE = 'كلية الطب والعلاج الطبيعي';

console.log('fallback network:');
check('5 lines, 23 unique stops', () => {
  assert.equal(Object.keys(net.net).length, 5);
  assert.equal(T.ALL_STOPS.length, 23);
});

console.log('BFS routes (fallback network):');
check('housing -> medicine = الأمين + الزهور via قصر الثقافة', () => {
  const r = T.planRouteFromNet(HOUSING, MEDICINE, net.net, net.bans);
  assert.deepEqual(r, [
    { l: 'الأمين', f: HOUSING, t: 'قصر الثقافة' },
    { l: 'الزهور', f: 'قصر الثقافة', t: MEDICINE },
  ]);
});
check('medicine -> housing uses أسوان (ban on الزهور طب->قصر respected)', () => {
  const r = T.planRouteFromNet(MEDICINE, HOUSING, net.net, net.bans);
  assert.deepEqual(r, [
    { l: 'أسوان', f: MEDICINE, t: 'قصر الثقافة' },
    { l: 'الأمين', f: 'قصر الثقافة', t: HOUSING },
  ]);
});
check('housing -> specific = direct الـ 5000', () => {
  const r = T.planRouteFromNet(HOUSING, 'كلية التربية النوعية', net.net, net.bans);
  assert.deepEqual(r, [{ l: 'الـ 5000', f: HOUSING, t: 'كلية التربية النوعية' }]);
});
check('نفيسة -> عمر بن عبد العزيز = 3 legs (السلام، أسوان، الزهور)', () => {
  const r = T.planRouteFromNet('نفيسة', 'عمر بن عبد العزيز', net.net, net.bans);
  assert.equal(r.length, 3);
  assert.deepEqual(
    r.map((x) => x.l),
    ['السلام', 'أسوان', 'الزهور'],
  );
});
check('same stop -> empty route', () => {
  assert.deepEqual(T.planRouteFromNet(HOUSING, HOUSING, net.net, net.bans), []);
});
check('unknown stop -> null', () => {
  assert.equal(T.planRouteFromNet('مكان مش موجود', MEDICINE, net.net, net.bans), null);
});
check('no banned leg appears in any computed route', () => {
  for (const from of T.ALL_STOPS) {
    for (const to of T.ALL_STOPS) {
      const r = T.planRouteFromNet(from, to, net.net, net.bans);
      if (!r) continue;
      for (const leg of r) {
        assert.notEqual(
          `${leg.l}|${leg.f}>${leg.t}`,
          'الزهور|كلية الطب والعلاج الطبيعي>قصر الثقافة',
        );
        assert.notEqual(
          `${leg.l}|${leg.f}>${leg.t}`,
          'أسوان|قصر الثقافة>كلية الطب والعلاج الطبيعي',
        );
      }
    }
  }
});

console.log('instruction text:');
check('buildTripText housing-to-medicine (Mahmoud format)', () => {
  const trip = T.CURATED_TRIPS.find((t) => t.id === 'housing-to-medicine');
  assert.equal(
    T.buildTripText(trip.legs, net.stopsByName),
    'اركب خط الأمين من المعدية وانزل عند قصر الثقافة، بعدها اركب خط الزهور وانزل عند عجوة جنب الكلية',
  );
});
check('buildRouteText computed housing->medicine', () => {
  const r = T.planRouteFromNet(HOUSING, MEDICINE, net.net, net.bans);
  assert.equal(
    T.buildRouteText(r, net.stopsByName),
    'اركب خط الأمين من المعدية وانزل عند قصر الثقافة، بعدها اركب خط الزهور وانزل عند كلية الطب',
  );
});
check('walking leg renders from its note', () => {
  const trip = T.CURATED_TRIPS.find((t) => t.id === 'housing-to-pharmacy-b');
  const text = T.buildTripText(trip.legs, net.stopsByName);
  assert.ok(text.includes('تتمشى من كلية التكنولوجيا لصيدلة'));
});

console.log('curated trips:');
check('7 trips, 2 unconfirmed (pharmacy a/b)', () => {
  assert.equal(T.CURATED_TRIPS.length, 7);
  assert.equal(T.CURATED_TRIPS.filter((t) => !t.is_confirmed).length, 2);
});

console.log('coords / nearest stop:');
check('distance المعدية -> قصر الثقافة ≈ 2.9 km', () => {
  const d = T.distanceKm(31.2447, 32.3202, 31.2575, 32.293);
  assert.ok(d > 2.5 && d < 3.5, `got ${d}`);
});
check('nearestStop at المعدية coords = المعدية', () => {
  const n = T.nearestStop(31.2447, 32.3202, net.stopsByName);
  assert.equal(n.name, HOUSING);
  assert.ok(n.distanceKm < 0.01, `got ${n.distanceKm}`);
});
check('linePathCoords الأمين = 9 points starting at المعدية', () => {
  const pts = T.linePathCoords('الأمين', net);
  assert.equal(pts.length, 9);
  assert.deepEqual(pts[0], { latitude: 31.2447, longitude: 32.3202 });
});
check('routePathCoords housing->medicine = 3 points', () => {
  const r = T.planRouteFromNet(HOUSING, MEDICINE, net.net, net.bans);
  assert.equal(T.routePathCoords(r, net).length, 3);
});

console.log('live /api/transit vs fallback:');
const res = await fetch('https://port-said-hub.site/api/transit');
const live = await res.json();
check('live API ok: 23 stops, 5 lines, 7 trips, 2 bans', () => {
  assert.equal(live.ok, true);
  assert.equal(live.stops.length, 23);
  assert.equal(live.lines.length, 5);
  assert.equal(live.trips.length, 7);
  assert.equal(live.bans.length, 2);
});
check('live lines match fallback TRANSPORT_NET exactly', () => {
  for (const line of live.lines) {
    assert.deepEqual(
      line.stops.map((s) => s.name),
      T.TRANSPORT_NET[line.name],
      `line ${line.name}`,
    );
  }
});
check('live stop coords match STOP_COORDINATES', () => {
  for (const s of live.stops) {
    const c = T.STOP_COORDINATES[s.name];
    assert.ok(c, `missing fallback coords for ${s.name}`);
    assert.ok(Math.abs(c.lat - s.lat) < 0.0001 && Math.abs(c.lon - s.lon) < 0.0001, s.name);
  }
});
check('live trips match CURATED_TRIPS ids + confirmation flags', () => {
  const liveById = Object.fromEntries(live.trips.map((t) => [t.id, t]));
  for (const t of T.CURATED_TRIPS) {
    assert.ok(liveById[t.id], `missing live trip ${t.id}`);
    assert.equal(liveById[t.id].is_confirmed, t.is_confirmed, t.id);
    assert.equal(liveById[t.id].legs.length, t.legs.length, t.id);
  }
});
check('live BFS gives the same housing->medicine route', () => {
  const liveNet = T.networkFromData(live);
  const r = T.planRouteFromNet(HOUSING, MEDICINE, liveNet.net, liveNet.bans);
  assert.deepEqual(r, [
    { l: 'الأمين', f: HOUSING, t: 'قصر الثقافة' },
    { l: 'الزهور', f: 'قصر الثقافة', t: MEDICINE },
  ]);
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
