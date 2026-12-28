import { ContextButton } from '../necromunda/context';
import { RuleText } from '../necromunda/rule-text';
import { SkillButton } from '../necromunda/fighter-context';
import { supplement } from './gork';
import { gorkRuleText } from './gork-rules';

const families = ['Agility', 'Brawn', 'Combat', 'Cunning', 'Savant', 'Shooting'];
const names = new Map<string, string>();
for (const name of Object.keys(gorkRuleText)) {
  names.set(name, name);
  names.set(name.toUpperCase(), name);
  if (
    /Grot$|Squig$|Swarm$|Kan$|^(Ork|Head Honcho|Aktivist|Recruit|Squigherder|Runtherd|Yoof|Brute)$/.test(
      name
    )
  ) {
    names.set(name + 's', name);
  }
}
// Keep the printed capitalisation of keywords and match longer titles before their parts.
const terms = [...names.keys(), ...families].sort((a, b) => b.length - a.length);
const pattern = new RegExp(
  '(?<![a-zA-Z])(' +
    terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') +
    ')(?![a-zA-Z])',
  'g'
);

export function GorkText({ text }: { text: string }) {
  return text.split(pattern).map((part, index) => {
    if (index % 2 === 0) return <RuleText key={index} text={part} edition="2026" />;
    if (families.includes(part))
      return <SkillButton key={index} name={part} compact edition="2026" />;
    const name = names.get(part)!;
    return (
      <ContextButton
        key={index}
        className="min-h-6 text-left font-semibold text-accent underline decoration-dotted underline-offset-2"
        info={{
          title: name,
          subject: 'Gorkamunda · N26',
          details: <RuleText text={gorkRuleText[name]} edition="2026" exclude={name} />,
          source: supplement
        }}
      >
        {part}
      </ContextButton>
    );
  });
}
