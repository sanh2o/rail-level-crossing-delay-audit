// Pure ES module: D/D/1 railway level-crossing shockwave queue & ROB payback model

export function evaluateCrossing(c, params = {}) {
  const trainsPerDay = params.trainsPerDay ?? c.trains_per_day;
  const roadVehPerDay = params.roadVehPerDay ?? c.road_veh_per_day;
  const gateDownSec = params.gateDownSec ?? c.gate_down_sec;
  const lanes = params.lanes ?? c.lanes;
  const votUsdHr = params.votUsdHr ?? c.vot_usd_hr;
  const robCapexM = params.robCapexM ?? c.rob_capex_m_usd;
  const fuelUsdL = params.fuelUsdL ?? c.fuel_usd_l;

  // TVU = Train Vehicle Units (Indian Railways warrants ROB above 100,000 TVU)
  const tvu = trainsPerDay * roadVehPerDay;

  // Effective daytime flow rate (veh/sec) concentrated across 18 active hours
  const qVehSec = roadVehPerDay / (18 * 3600);
  const sVehSec = Math.max(qVehSec * 1.15, lanes * (1800 / 3600)); // 1,800 veh/h/lane saturation

  const r = Math.max(0, gateDownSec);
  const denom = Math.max(1e-6, sVehSec - qVehSec);
  const clearanceSec = (qVehSec * r) / denom;
  const totalBlockedSec = r + clearanceSec;

  // D/D/1 triangle area = total vehicle-seconds delayed per gate closure
  const vehSecPerClosure = 0.5 * qVehSec * r * totalBlockedSec;
  const maxQueueVeh = qVehSec * r;
  const maxQueueM = (maxQueueVeh / Math.max(1, lanes)) * 6.5; // ~6.5 m spacing incl. heavy trucks

  const dailyDelayVehHr = (vehSecPerClosure * trainsPerDay) / 3600;
  const annualDelayVehHr = dailyDelayVehHr * 365;

  // Idling fuel ~ 0.9 L/veh-hr blended (cars 0.75, trucks/buses 1.8 L/hr)
  const annualIdleLiters = annualDelayVehHr * 0.9;
  const annualCo2Tonnes = (annualIdleLiters * 2.38) / 1000;

  // Economic losses (USD/yr)
  const delayCostUsd = annualDelayVehHr * votUsdHr;
  const fuelCostUsd = annualIdleLiters * fuelUsdL;
  const safetyCostUsd = ((c.fatalities_per_10yr / 10) * c.vsl_m_usd * 1e6) * (trainsPerDay / Math.max(1, c.trains_per_day));
  const totalAnnualLossUsd = delayCostUsd + fuelCostUsd + safetyCostUsd;

  // ROB / RUB CapEx payback & 30-year BCR (at 6% discount rate, PV factor ~ 13.76)
  const capexUsd = robCapexM * 1e6;
  const paybackYears = totalAnnualLossUsd > 0 ? capexUsd / totalAnnualLossUsd : Infinity;
  const pvBenefits = totalAnnualLossUsd * 13.765;
  const bcr30 = capexUsd > 0 ? pvBenefits / capexUsd : 0;

  const usdToInrCr = 84.5 / 1e7;
  const annualLossInrCr = totalAnnualLossUsd * usdToInrCr;

  return {
    id: c.id,
    name: c.name,
    tvu,
    trainsPerDay,
    roadVehPerDay,
    gateDownSec: r,
    qVehSec,
    sVehSec,
    clearanceSec,
    totalBlockedSec,
    maxQueueVeh,
    maxQueueM,
    dailyDelayVehHr,
    annualDelayVehHr,
    annualIdleLiters,
    annualCo2Tonnes,
    delayCostUsd,
    fuelCostUsd,
    safetyCostUsd,
    totalAnnualLossUsd,
    annualLossInrCr,
    paybackYears,
    bcr30,
    robWarrantedIR: tvu >= 100000,
  };
}

export function portfolioSummary(crossings) {
  const evals = crossings.map((c) => evaluateCrossing(c));
  const totalLossM = evals.reduce((s, e) => s + e.totalAnnualLossUsd, 0) / 1e6;
  const totalCo2T = evals.reduce((s, e) => s + e.annualCo2Tonnes, 0);
  const fastest = [...evals].sort((a, b) => a.paybackYears - b.paybackYears)[0];
  const highestQueue = [...evals].sort((a, b) => b.maxQueueM - a.maxQueueM)[0];
  return { evals, totalLossM, totalCo2T, fastest, highestQueue };
}
