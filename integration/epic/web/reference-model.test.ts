import { describe, expect, it } from 'vitest';
import { detachments } from './catalogue.json';
import { profiles } from './profiles.json';
import { terms } from './terms';
import {
  browse,
  detachmentPath,
  listedChoices,
  stats,
  statLabel,
  unitPath,
  unitRules,
  variantsFor
} from './reference-model';

describe('Epic faction reference', () => {
  it('gives every entry a distinct in-app address, including duplicate unit names', () => {
    const paths = [...profiles.map(unitPath), ...detachments.map(detachmentPath)];
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of paths)
      expect(path).toMatch(/^\/epic-40k\/reference\/[a-z]+\/(units|detachments)\/[a-z0-9_-]+$/i);
  });

  it('has an explanation for every stat, weapon and ability on every profile and variant', () => {
    const labels = new Set(stats.map(statLabel));
    for (const unit of profiles) {
      for (const rule of unitRules(unit)) labels.add(rule);
      for (const option of variantsFor(unit)) {
        for (const rule of option.changes.replace(/^\+/, '').split(', ')) {
          if (!rule.startsWith('no ') && rule !== 'No listed stat change')
            labels.add(rule === 'Assault' ? 'Assault (specialist)' : rule);
        }
      }
    }
    for (const label of labels) {
      expect(terms[label]?.summary, label).toBeTruthy();
      expect(terms[label]?.details.length, label).toBeGreaterThan(0);
    }
  });

  it('searches within the selected faction including variant names and choice roles', () => {
    expect(browse('Imperium', 'Vanquisher').units.map((u) => u.name)).toEqual([
      'Leman Russ battle tank'
    ]);
    expect(browse('Orks', 'Leman Russ').units).toEqual([]);
    expect(browse('Imperium', 'Support').lists.length).toBeGreaterThan(0);
    expect(browse('Imperium', 'nonesuch')).toEqual({ units: [], lists: [] });
  });

  it('keeps the Imperial Guard and Space Marine links separate from similarly named profiles', () => {
    const forUnit = (name: string, group: string) =>
      listedChoices(profiles.find((u) => u.name === name && u.group === group)!);
    expect(forUnit('Bike', 'Adeptus Arbites vehicle')).toEqual([]);
    expect(forUnit('Bike', 'Space Marine vehicle').length).toBeGreaterThan(0);
    expect(
      forUnit('Land Raider', 'Space Marine vehicle').every(
        (r) => r.detachment.faction === 'Imperium'
      )
    ).toBe(true);
    expect(
      forUnit('Leman Russ battle tank', 'Imperial Guard vehicle')
        .flatMap((r) => r.choices)
        .some((c) => c.points === 32)
    ).toBe(true);
  });
});
