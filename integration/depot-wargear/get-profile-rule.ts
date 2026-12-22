import type { depot } from '@depot/core';
import { formatAbilityName } from '@depot/core/utils/abilities';

const normalizeLabel = (label: string): string =>
  label
    .trim()
    .replace(/^\[([^\[\]]+)\]$/, '$1')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[‘’]/g, "'")
    .toLowerCase();

export function getProfileRule(
  keyword: string,
  abilities: readonly depot.Ability[]
): depot.Ability | undefined {
  const name = normalizeLabel(keyword);
  if (!name) return undefined;

  let match: depot.Ability | undefined;
  for (const ability of abilities) {
    if (normalizeLabel(ability.type) !== 'wargear profile') continue;
    if (normalizeLabel(formatAbilityName(ability)) !== name) continue;
    if (!ability.description?.trim()) continue;
    if (match && match.description.trim() !== ability.description.trim()) return undefined;
    match ??= ability;
  }

  return match;
}
