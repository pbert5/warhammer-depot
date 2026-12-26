import { describe, expect, it } from 'vitest';
import { orkGlossary } from './roster-ork-glossary';
import { battleSetup, orkPhaseTips, orkRileUpUnits, turnPhases, waaagh, type RuleChoice } from './roster-rules-data';
import { coreGlossary, type RuleDefinition } from './roster-rules-glossary';
import { isRuleTermId, prose, ruleContentLabel, ruleSegments, term } from './roster-rules-text';

const choiceContent = (choices: readonly RuleChoice[]) => choices.flatMap(({ label, text }) => [label, text]);

const walkthrough = [
  ...choiceContent(battleSetup),
  ...turnPhases.flatMap(({ summary, choices }) => [summary, ...choiceContent(choices)]),
  ...choiceContent(waaagh.choices),
  waaagh.intro,
  waaagh.example,
  ...Object.values(orkPhaseTips),
  ...Object.values(orkRileUpUnits).flatMap(choiceContent)
];

describe('roster Rules glossary', () => {
  it('uses the same named definitions for repeated terms throughout the walkthrough', () => {
    const segments = walkthrough.flatMap(ruleSegments);
    const terms = segments.flatMap((segment) => typeof segment !== 'string' && segment.kind === 'term' ? [segment.id] : []);
    expect(terms).toEqual(expect.arrayContaining([
      'objective-control', 'battle-shock', 'ordered-retreat', 'desperate-escape', 'hazard-roll',
      'assault', 'assault-shooting', 'indirect-fire', 'indirect-shooting', 'ballistic-skill', 'weapon-skill',
      'engagement-range', 'riled-up', 'war-cry', 'waaagh', 'makari-banner', 'idol-of-belligerence'
    ]));
    expect(terms.filter((id) => id === 'riled-up').length).toBeGreaterThan(5);

    // High-value terms must never be left as inert text in summaries, examples or unit tips.
    const unlinked = segments.flatMap((segment) => {
      if (typeof segment === 'string') return [segment];
      return segment.kind === 'term' ? [] : [segment.text];
    }).join('\n');
    expect(unlinked).not.toMatch(/\bwaaagh!|\b(?:riled[- ]up|rile up|war cry|ordered retreat|desperate escape|assault shooting|indirect shooting|indirect fire|battle[- ]shock(?:ed)?|fights first|engagement range|weapon skill|ballistic skill|armour penetration)\b/i);
  });

  it('gives each definition a source and keeps every related rule reachable', () => {
    const definitions: Readonly<Record<string, RuleDefinition>> = { ...coreGlossary, ...orkGlossary };
    for (const [id, definition] of Object.entries(definitions)) {
      expect(definition.description, id).not.toBe('');
      expect(definition.source.href, id).toMatch(/^https:\/\//);
      for (const related of definition.related ?? []) {
        expect(isRuleTermId(related), `${id} links to ${related}`).toBe(true);
        expect(related).not.toBe(id);
      }
    }
  });

  it('keeps readable labels when terms and punctuation share a sentence', () => {
    const content = prose`Choose ${term('fall-back', 'Fall Back')}, then
      ${term('ordered-retreat', 'Ordered Retreat')} or ${term('desperate-escape', 'Desperate Escape')}.`;
    expect(ruleContentLabel(content)).toBe('Choose Fall Back, then Ordered Retreat or Desperate Escape.');
  });
});
