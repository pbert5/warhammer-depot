import type { depot } from '@depot/core';

type Rule = depot.Stratagem;
export type Version = Rule & { sources: string[]; units: string[] };
export type Entry = Version & { alternatives: Version[] };

const title = (name: string) => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const plain = (html: string) => (html ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function source(rule: Rule) {
  if (rule.id.startsWith('000010810') && rule.type === 'Core Stratagem') return '11th edition';
  if (rule.id.startsWith('000008335')) return '10th edition';
  return rule.detachment || rule.type.split('–')[0].trim();
}

// Group only within the current selection. Filtering first keeps Boarding Actions
// useful in its own tab and prevents unrelated detachments leaking into a roster.
export function groupRules(rules: Rule[], availability = new Map<string, Set<string>>()): Entry[] {
  const groups = new Map<string, Map<string, Version>>();
  for (const rule of rules) {
    const key = JSON.stringify([rule.factionId, title(rule.name) || rule.id]);
    const versions = groups.get(key) ?? new Map<string, Version>();
    groups.set(key, versions);
    const signature = JSON.stringify([rule.cpCost, rule.turn, rule.phase, plain(rule.description)]);
    const units = availability.get(rule.id) ?? [];
    const existing = versions.get(signature);
    if (existing) {
      existing.sources = [...new Set([...existing.sources, source(rule)])];
      existing.units = [...new Set([...existing.units, ...units])].sort();
      continue;
    }
    versions.set(signature, {
      ...rule,
      name: title(rule.name) === 'counteroffensive' ? 'COUNTER-OFFENSIVE' : rule.name,
      sources: [source(rule)],
      units: [...units].sort()
    });
  }

  return Array.from(groups.values(), versions => {
    const ordered = [...versions.values()];
    const priority = (v: Version) => v.sources.includes('11th edition') ? 0 :
      v.type.startsWith('Boarding Actions') ? 2 : 1;
    ordered.sort((a, b) => priority(a) - priority(b));
    const [first, ...alternatives] = ordered;
    return { ...first, alternatives };
  });
}
