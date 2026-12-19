import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateCrossing, portfolioSummary } from '../web/js/model.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(fs.readFileSync(path.join(root, 'web/data/crossings.json'), 'utf8'));

const header = 'id,name,tvu,gate_down_sec,max_queue_m,daily_veh_hr,annual_co2_t,annual_loss_usd,annual_loss_inr_cr,payback_yr,bcr_30yr';
const lines = [header];
for (const c of data.crossings) {
  const e = evaluateCrossing(c);
  lines.push([
    c.id, `"${c.name}"`, e.tvu, e.gateDownSec, e.maxQueueM.toFixed(1),
    e.dailyDelayVehHr.toFixed(1), e.annualCo2Tonnes.toFixed(1),
    e.totalAnnualLossUsd.toFixed(0), e.annualLossInrCr.toFixed(2),
    e.paybackYears.toFixed(2), e.bcr30.toFixed(2),
  ].join(','));
}
fs.writeFileSync(path.join(root, 'results/results.csv'), lines.join('\n') + '\n', 'utf8');

const s = portfolioSummary(data.crossings);
const md = [
  '# Results — Railway Level-Crossing Gate-Down Tax & ROB Payback',
  '',
  `- Six corridor archetypes combined annual loss: **$${s.totalLossM.toFixed(1)}M/yr**`,
  `- Combined idling CO₂ emissions: **${Math.round(s.totalCo2T).toLocaleString('en-US')} t/yr**`,
  `- Fastest ROB payback: **${s.fastest.name}** (${s.fastest.paybackYears.toFixed(1)} yr, BCR ${s.fastest.bcr30.toFixed(1)}×)`,
  `- Longest peak spillback queue: **${s.highestQueue.name}** (${Math.round(s.highestQueue.maxQueueM)} m)`,
  `- MargaGrid Chicago multimodal baseline: **3,425** OSM level crossings · **39,517** crashes in LX-containing H3 cells.`,
  '',
].join('\n');
fs.writeFileSync(path.join(root, 'results/RESULTS.md'), md, 'utf8');
console.log(`Wrote ${data.crossings.length} crossing rows to results/results.csv and results/RESULTS.md`);
