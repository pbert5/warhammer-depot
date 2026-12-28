import { orkGlossary } from './roster-ork-glossary';
import { abilityGlossary } from './roster-ability-glossary';
import { combatGlossary } from './roster-combat-glossary';
import { coreGlossary, type RuleDefinition } from './roster-rules-glossary';

export const glossary = { ...coreGlossary, ...orkGlossary, ...abilityGlossary, ...combatGlossary };

export type RuleTermId = keyof typeof glossary;

type RuleTerm = { kind: 'term'; id: RuleTermId; label?: string };
type RuleEmphasis = { kind: 'timing' | 'restriction'; text: string };
type RuleSegment = string | RuleTerm | RuleEmphasis;
export type RuleContent = RuleSegment | readonly RuleSegment[];

export const term = (id: RuleTermId, label?: string): RuleTerm => ({ kind: 'term', id, label });
export const timing = (text: string): RuleEmphasis => ({ kind: 'timing', text });
export const restriction = (text: string): RuleEmphasis => ({ kind: 'restriction', text });

export function prose(strings: TemplateStringsArray, ...parts: RuleSegment[]): RuleContent {
  return strings.flatMap((text, index) => {
    const line = text.replace(/\s*\n\s*/g, ' ');
    return index < parts.length ? [line, parts[index]] : [line];
  });
}

export function ruleSegments(content: RuleContent): readonly RuleSegment[] {
  return typeof content === 'string' || 'kind' in content ? [content] : content;
}

export function ruleContentLabel(content: RuleContent): string {
  return ruleSegments(content).map((segment) => {
    if (typeof segment === 'string') return segment;
    return segment.kind === 'term' ? segment.label ?? glossary[segment.id].title : segment.text;
  }).join('').trim();
}

export const isRuleTermId = (id: string): id is RuleTermId => Object.hasOwn(glossary, id);
export const getRuleDefinition = (id: RuleTermId): RuleDefinition => glossary[id];
