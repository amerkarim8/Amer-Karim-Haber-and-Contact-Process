import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import h from '../lib.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const libSource = readFileSync(path.join(root, 'lib.js'), 'utf8');
const pageSource = readFileSync(path.join(root, 'index.html'), 'utf8');

const near = (got, want, tol) => Math.abs(got - want) <= tol;

test('a mixture of 0.5, 1.5 and 1 mole at 100 bar has Kp 5.333e-4', () => {
  const r = h.kpFromMixture({ nN2: 0.5, nH2: 1.5, nNH3: 1, totalPressureBar: 100 });
  assert.ok(near(r.kp, 5.3333e-4, 1e-8));
  assert.ok(near(r.totalMoles, 3, 1e-12));
  assert.ok(near(r.pNH3, 100 / 3, 1e-9));
  assert.ok(near(r.pN2, 100 * 0.5 / 3, 1e-9));
});

test('that Kp gives back the same mixture when solved for the extent', () => {
  const kp = h.kpFromMixture({ nN2: 0.5, nH2: 1.5, nNH3: 1, totalPressureBar: 100 }).kp;
  const r = h.extentFromKp({ nN2_0: 1, nH2_0: 3, kp: kp, totalPressureBar: 100 });
  assert.ok(near(r.extent, 0.5, 1e-6));
  assert.ok(near(r.nN2, 0.5, 1e-6));
  assert.ok(near(r.nH2, 1.5, 1e-6));
  assert.ok(near(r.nNH3, 1, 1e-6));
});

test('the extent and the mixture describe the same state', () => {
  const kp = h.kpAtExtent(1, 3, 0.4, 100);
  const back = h.extentFromKp({ nN2_0: 1, nH2_0: 3, kp: kp, totalPressureBar: 100 });
  assert.ok(near(back.extent, 0.4, 1e-6));
});

test('at the same Kp a higher pressure pushes the mixture towards ammonia', () => {
  const kp = 5.3333e-4;
  const low = h.extentFromKp({ nN2_0: 1, nH2_0: 3, kp: kp, totalPressureBar: 10 });
  const high = h.extentFromKp({ nN2_0: 1, nH2_0: 3, kp: kp, totalPressureBar: 300 });
  assert.ok(high.extent > low.extent);
  assert.ok(near(high.extent, 0.68377, 1e-4));
  assert.ok(near(low.extent, 0.12294, 1e-4));
});

test('an exothermic reaction loses K as it is heated, an endothermic one gains', () => {
  const exo = h.kAtOtherTemperature({ k1: 1, t1C: 25, t2C: 450, deltaHKj: -92 });
  const endo = h.kAtOtherTemperature({ k1: 1, t1C: 25, t2C: 450, deltaHKj: 92 });
  assert.ok(exo.k2 < 1e-6);
  assert.ok(endo.k2 > 1e6);
  assert.ok(near(exo.k2, 3.3651e-10, 1e-14));
});

test('the same temperature leaves K where it was', () => {
  assert.ok(near(h.kAtOtherTemperature({ k1: 2, t1C: 25, t2C: 25, deltaHKj: -92 }).k2, 2, 1e-12));
});

test('celsius goes to kelvin with 273.15 added', () => {
  assert.ok(near(h.kelvin(0), 273.15, 1e-9));
  assert.ok(near(h.kelvin(450), 723.15, 1e-9));
});

test('the conditions table carries the four industrial choices', () => {
  assert.equal(h.conditions.length, 4);
  const keys = h.conditions.map((c) => c.key);
  ['pressure', 'temperature', 'catalyst', 'removal'].forEach((k) => assert.ok(keys.includes(k), k));
});

test('the contact process Kp comes out of a mixture and goes back to it', () => {
  const kp = h.contactKp({ nSO2: 0.4, nO2: 0.7, nSO3: 0.6, totalPressureBar: 2 }).kp;
  assert.ok(near(kp, 2.73214, 1e-4));
  const back = h.contactExtentFromKp({ nSO2_0: 1, nO2_0: 1, kp: kp, totalPressureBar: 2 });
  assert.ok(near(back.extent, 0.3, 1e-6));
  assert.ok(near(back.nSO2, 0.4, 1e-6));
  assert.ok(near(back.nO2, 0.7, 1e-6));
  assert.ok(near(back.nSO3, 0.6, 1e-6));
});

test('the contact process has its own three conditions', () => {
  assert.equal(h.contactConditions.length, 3);
  const keys = h.contactConditions.map((c) => c.key);
  ['pressure', 'temperature', 'catalyst'].forEach((k) => assert.ok(keys.includes(k), k));
});

test('every refusal carries its Arabic message', () => {
  assert.throws(() => h.kpFromMixture({ nN2: 0, nH2: 1, nNH3: 1, totalPressureBar: 100 }), /مولات النيتروجين لازم تكون أكبر من صفر/);
  assert.throws(() => h.kpFromMixture({ nN2: 1, nH2: 1, nNH3: -1, totalPressureBar: 100 }), /مولات الأمونيا لازم تكون صفر أو أكبر/);
  assert.throws(() => h.kpFromMixture({ nN2: 1, nH2: 1, nNH3: 0, totalPressureBar: 0 }), /الضغط الكلي لازم يكون أكبر من صفر/);
  assert.throws(() => h.extentFromKp({ nN2_0: 1, nH2_0: 3, kp: 0, totalPressureBar: 100 }), /ثابت الاتزان Kp لازم يكون أكبر من صفر/);
  assert.throws(() => h.kpAtExtent(1, 3, 1, 100), /التحول أكبر من اللي الخليط بيسمح بيه/);
  assert.throws(() => h.kAtOtherTemperature({ k1: 1, t1C: -273.15, t2C: 25, deltaHKj: -92 }), /أكبر من الصفر المطلق/);
});

test('the library works in a bare context with no module object', () => {
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(libSource, sandbox);
  assert.ok(sandbox.Haber);
  assert.ok(near(sandbox.Haber.kelvin(100), 373.15, 1e-9));
});

test('the page loads the same library the tests run', () => {
  const tags = pageSource.match(/<script src="lib\.js[^"]*"><\/script>/g) || [];
  assert.equal(tags.length, 1);
  assert.ok(pageSource.includes('Haber.kpFromMixture'));
  assert.ok(pageSource.includes('Haber.extentFromKp'));
  assert.ok(pageSource.includes('Haber.kAtOtherTemperature'));
  assert.ok(pageSource.includes('Haber.conditions'));
  assert.ok(pageSource.includes('Haber.contactKp'));
  assert.ok(pageSource.includes('Haber.contactExtentFromKp'));
  assert.ok(pageSource.includes('Haber.contactConditions'));
  assert.ok(!/8\.314/.test(pageSource), 'the page must not carry its own copy of the gas constant');
  assert.ok(/[\u0600-\u06FF]/.test(libSource), 'the messages the page shows are Arabic');
});
