import { ContextButton } from './context';
import { SkillButton } from './fighter-context';
import { legacySkillNotes } from './skill-notes';
import { skillSets } from './skills-2026';
import { legacyTraits } from './traits-2023';
import { modernTraits } from './traits-2026';
import { editionName, traitInfo } from './weapon-context';
import type { Edition } from './presets';

const normalized = (name: string) => name.toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ');
const numbers = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];

function glossary(skills: string[], traits: Record<string, string>) {
  const skillNames = new Set(skills.map(normalized));
  const names = [...new Set([...skillNames, ...Object.keys(traits)])]
    .sort((a, b) => b.length - a.length)
    .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll("'", "['’]").replaceAll(' ', '\\s+'));
  const parameter = '(?:\\d+|[dD]\\d+|' + numbers.join('|') + ')[+″"]?';
  const pattern = new RegExp(
    '(?<![\\p{L}\\d-])(' + names.join('|') + ')(?![\\p{L}\\d-])(?:\\s*\\((' + parameter + ')\\)|\\s+(' + parameter + ')(?!\\w))?',
    'giu'
  );
  return { skillNames, traits, pattern };
}

const tables = {
  '2023': glossary(Object.keys(legacySkillNotes), legacyTraits),
  '2026': glossary(Object.values(skillSets).flatMap(Object.keys), modernTraits)
};

export function ruleMentions(text: string, edition: Edition) {
  const { skillNames, traits, pattern } = tables[edition];
  return Array.from(text.matchAll(pattern), (match) => {
    const [, term, parenthesized, plain] = match;
    const key = normalized(term);
    const raw = parenthesized ?? plain;
    const trait = Object.hasOwn(traits, key) && (!skillNames.has(key) || raw || /trait\b/i.test(text.slice(match.index + match[0].length, match.index + match[0].length + 10)));
    const value = trait && raw ? raw.replace(/[a-z]+/gi, (word) => {
      const n = numbers.indexOf(word.toLowerCase());
      return n < 0 ? word : String(n);
    }) : undefined;
    return {
      index: match.index,
      label: value ? match[0] : term,
      trait: trait ? key + (value ? ' (' + value + ')' : '') : undefined
    };
  });
}

/** Preserve punctuation and whitespace, including the original brackets around a rule. */
export function RuleText({ text, edition = '2023', exclude }: { text: string; edition?: Edition; exclude?: string }) {
  const parts = [];
  let start = 0;
  for (const { index, label, trait } of ruleMentions(text, edition)) {
    if (exclude && normalized(label) === normalized(exclude)) continue;
    parts.push(text.slice(start, index));
    parts.push(trait ? (
      <ContextButton
        key={index}
        info={{ ...traitInfo(trait, edition), title: label, subject: editionName(edition) + ' · Weapon trait' }}
        className="min-h-6 text-left font-semibold text-accent underline decoration-dotted underline-offset-2"
      >
        {label}
      </ContextButton>
    ) : <SkillButton key={index} name={label} edition={edition} compact />);
    start = index + label.length;
  }
  return <>{parts}{text.slice(start)}</>;
}
