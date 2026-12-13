import { ACHIEVEMENTS } from './content.js';

export function mergeLifetime(previous, run) {
  const data = structuredClone(previous || { steps:0, seconds:0, floors:0, keys:0, deaths:0, bursts:0, vaults:0, runs:0, relics:[], achievements:[], checkpoints:{} });
  const values = { steps:run.steps, seconds:run.elapsed, floors:run.log.length, keys:run.totalKeys, deaths:run.deaths, bursts:run.metrics.bursts, vaults:run.metrics.vaults, runs:run.status==='complete'?1:0 };
  const checkpoint = data.checkpoints[run.runId] || {};
  for (const [key,value] of Object.entries(values)) data[key] += Math.max(0,value-(checkpoint[key]||0));
  data.checkpoints[run.runId] = values;
  data.relics = [...new Set([...data.relics,...run.relics])];
  data.achievements = [...new Set([...data.achievements,...run.achievements])];
  return data;
}

export function achievementBadges(ids, limit = ACHIEVEMENTS.length) {
  return ACHIEVEMENTS.filter(a=>ids.includes(a.id)).slice(-limit).map(a=>`<span class="achievement-badge" data-achievement="${a.id}">&#10023; ${a.name}</span>`).join('');
}
