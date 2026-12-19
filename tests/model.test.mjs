import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { evaluateCrossing, portfolioSummary } from '../web/js/model.js';

const data = JSON.parse(fs.readFileSync(new URL('../web/data/crossings.json', import.meta.url), 'utf8'));
const mumbai = data.crossings.find((c) => c.id === 'mumbai-suburban');
const chicago = data.crossings.find((c) => c.id === 'chicago-freight-metra');

test('dataset holds 6 crossings and 7 MargaGrid multimodal spines', () => {
  assert.equal(data.crossings.length, 6);
  assert.equal(data.spine_summary.length, 7);
});

test('Chicago spine records verified 39,517 LX-cell crashes', () => {
  const chi = data.spine_summary.find((s) => s.region_id === 'chicago');
  assert.equal(chi.lx_crashes, 39517);
  assert.equal(chi.lx_count, 3425);
});

test('explicit zero gateDownSec yields zero queue and zero delay cost', () => {
  const r = evaluateCrossing(mumbai, { gateDownSec: 0 });
  assert.equal(r.maxQueueVeh, 0);
  assert.equal(r.clearanceSec, 0);
  assert.equal(r.dailyDelayVehHr, 0);
  assert.equal(r.delayCostUsd, 0);
  assert.equal(r.fuelCostUsd, 0);
});

test('explicit zero trainsPerDay yields zero TVU and infinite payback', () => {
  const r = evaluateCrossing(chicago, { trainsPerDay: 0 });
  assert.equal(r.tvu, 0);
  assert.equal(r.totalAnnualLossUsd, 0);
  assert.equal(r.paybackYears, Infinity);
});

test('D/D/1 queue clearance satisfies flow conservation q*(r+tc) = s*tc', () => {
  const r = evaluateCrossing(chicago, { gateDownSec: 300 });
  const arrivals = r.qVehSec * (r.gateDownSec + r.clearanceSec);
  const departures = r.sVehSec * r.clearanceSec;
  assert.ok(Math.abs(arrivals - departures) < 1e-6);
});

test('longer gate-down time increases delay super-linearly (quadratic in r)', () => {
  const a = evaluateCrossing(mumbai, { gateDownSec: 120 });
  const b = evaluateCrossing(mumbai, { gateDownSec: 240 });
  assert.ok(Math.abs(b.dailyDelayVehHr / a.dailyDelayVehHr - 4.0) < 1e-6);
});

test('TVU equals trainsPerDay times roadVehPerDay', () => {
  const r = evaluateCrossing(mumbai);
  assert.equal(r.tvu, mumbai.trains_per_day * mumbai.road_veh_per_day);
  assert.equal(r.robWarrantedIR, true);
});

test('doubling lanes reduces queue spillback length', () => {
  const two = evaluateCrossing(mumbai, { lanes: 2 });
  const four = evaluateCrossing(mumbai, { lanes: 4 });
  assert.ok(four.maxQueueM < two.maxQueueM);
  assert.ok(four.clearanceSec < two.clearanceSec);
});

test('total annual loss equals delay + fuel + safety components', () => {
  const r = evaluateCrossing(chicago);
  assert.ok(Math.abs(r.totalAnnualLossUsd - (r.delayCostUsd + r.fuelCostUsd + r.safetyCostUsd)) < 1e-6);
});

test('higher ROB CapEx extends payback proportionally', () => {
  const lo = evaluateCrossing(mumbai, { robCapexM: 10 });
  const hi = evaluateCrossing(mumbai, { robCapexM: 20 });
  assert.ok(Math.abs(hi.paybackYears / lo.paybackYears - 2.0) < 1e-6);
});

test('CO2 emissions scale linearly with idling fuel liters', () => {
  const r = evaluateCrossing(chicago);
  assert.ok(Math.abs(r.annualCo2Tonnes - (r.annualIdleLiters * 2.38) / 1000) < 1e-9);
});

test('portfolioSummary returns finite positive aggregate loss and CO2', () => {
  const s = portfolioSummary(data.crossings);
  assert.ok(s.totalLossM > 5 && Number.isFinite(s.totalLossM));
  assert.ok(s.totalCo2T > 1000);
  assert.ok(s.fastest.paybackYears < 15);
});
