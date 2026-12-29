import assert from 'node:assert/strict';
import { test } from 'node:test';
import fc from 'fast-check';
import { clock, correct, elapsed, isTimer, rebase, reset, STOPPED, toggle } from '../src/timer.js';

test('iniciar, pausar, seguir y reiniciar', () => {
  let t = toggle(STOPPED, 1000); assert.equal(elapsed(t, 6000), 5000);
  t = toggle(t, 6000); assert.equal(elapsed(t, 99_000), 5000); t = toggle(t, 100_000); assert.equal(elapsed(t, 101_000), 6000);
  t = reset(t, 101_000); assert.equal(t.running, true); assert.equal(elapsed(t, 103_000), 2000); assert.deepEqual(reset(toggle(t, 103_000), 104_000), { running: false, acc: 0, wall: 104_000 });
});
test('T02-C4 · atrasar la hora no lo hace retroceder', () => {
  const t = toggle(STOPPED, 1_000_000), seen = { elapsed: 60_000, wall: 1_060_000 }, back = correct(t, seen, 500_000);
  assert.equal(elapsed(back, 500_000), 60_000); assert.equal(elapsed(back, 503_000), 63_000); assert.equal(correct(t, seen, 1_061_000), t); assert.equal(correct(t, null, 1), t);
  assert.equal(elapsed(t, 5), 0, 'nunca negativo');
});
test('contarlo desde ahora no cambia el tiempo, se haga cuando se haga', () => fc.assert(fc.property(fc.array(fc.tuple(fc.constantFrom('toggle', 'rebase', 'wait'), fc.nat(1e7)), { maxLength: 30 }), (steps) => {
  let now = 1e12, t = STOPPED, real = 0;
  for (const [what, ms] of steps) { if (t.running) real += ms; now += ms; if (what === 'toggle') t = toggle(t, now); if (what === 'rebase') t = rebase(t, now); assert.equal(elapsed(t, now), real); }
})));
test('se lee como un reloj', () => { assert.deepEqual([0, 59_999, 60_000, 3_599_000, 3_723_000, 36_000_000].map(clock), ['00:00', '00:59', '01:00', '59:59', '1:02:03', '10:00:00']); });
test('lo guardado que no vale se descarta', () => { for (const x of [null, {}, { running: 1, acc: 0, wall: 0 }, { running: true, acc: -1, wall: 0 }, { running: true, acc: 0, wall: NaN }]) assert.equal(isTimer(x), false); assert.equal(isTimer(STOPPED), true); });
