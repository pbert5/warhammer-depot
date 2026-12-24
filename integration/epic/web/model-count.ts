import { profileModels } from './model-breakdown';
import type { EpicProfile } from './relations';

export function profileCount(profile: EpicProfile, units = 1) {
  const { kind, min, typical } = profileModels(profile);
  const plural = units === 1 ? '' : 's';
  if (min === null) return `${units} unit${plural} · model count varies`;
  if (kind === 'Vehicle model') return `${units} vehicle model${plural}`;
  if (kind === 'Field artillery model') return `${units} artillery piece${plural}`;
  if (kind === 'Aircraft model') return `${units} aircraft model${plural}`;
  const qualifier = typical ? 'typically ' : '';
  return `${units} stand${plural} · ${qualifier}${units * min} models`;
}
