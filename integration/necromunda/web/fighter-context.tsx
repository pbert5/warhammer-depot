import { ChevronRight } from 'lucide-react';
import { ContextButton, StatCell } from './context';
import { Glyph } from './glyph';
import { statLabels, type Fighter } from './model';
import { skillReference } from './skill-reference';
import { RuleText } from './rule-text';
import { equipmentRules } from './weapon-context';

const characteristics: Record<string, [string, string]> = {
  M: ['Movement', 'The distance in inches this fighter can normally cover with one Move action.'],
  WS: ['Weapon Skill', 'Use this target number when rolling to hit in close combat.'],
  BS: [
    'Ballistic Skill',
    'Use this target number when rolling to hit with a ranged weapon. Check the range band and any hit modifiers.'
  ],
  S: [
    'Strength',
    'Use this value for weapons that depend on the fighter’s Strength. Apply the weapon’s modifier before comparing it with the target’s Toughness.'
  ],
  T: [
    'Toughness',
    'Compare the Strength of an incoming hit with this value to determine the roll needed to wound.'
  ],
  W: [
    'Wounds',
    'How many wounds this fighter can sustain before reaching zero and resolving injuries.'
  ],
  I: ['Initiative', 'Measures how quickly this fighter reacts.'],
  A: [
    'Attacks',
    'The fighter’s base number of attacks in close combat. Check the weapons for extra attacks or limits.'
  ],
  Sv: ['Armour save', 'Roll to prevent a wound. The attacking weapon’s AP modifies the save roll.'],
  Ld: ['Leadership', 'Used when giving or following orders in battle.'],
  Cl: ['Cool', 'Used to keep calm under fire or when allies go down.'],
  Wil: ['Willpower', 'Used to resist mental effects and for psychic powers.'],
  Int: ['Intelligence', 'Used to apply knowledge, such as when operating machinery.']
};

type ProfileData = Pick<Fighter, 'name' | 'stats' | 'save' | 'edition'>;

export function characteristic(label: string, fighter: ProfileData) {
  const modern = fighter.edition === '2026';
  const [title, meaning] = characteristics[label];
  const stat = label === 'Sv' ? fighter.save : fighter.stats[statLabels.indexOf(label)];
  const psychology = ['Ld', 'Cl', 'Wil', 'Int'].includes(label);
  const target = ['WS', 'BS', 'Sv'].includes(label) || (!modern && (psychology || label === 'I'));
  const value = stat == null ? '–' : stat + (target ? '+' : label === 'M' ? '″' : '');
  let check = '';
  if (stat == null) check = 'No value is recorded for this fighter.';
  else if (psychology)
    check = 'Roll ' + stat + (modern ? ' or lower' : ' or higher') + ' on 2D6 to pass.';
  else if (target) check = 'A modified roll of ' + stat + ' or higher on a D6 succeeds.';
  else if (label === 'I')
    check =
      'Higher Initiative strikes first in close combat. For an Initiative check, roll ' +
      stat +
      ' or lower on a D6.';
  else if (modern && (label === 'S' || label === 'T'))
    check = 'For a ' + title + ' check, roll ' + stat + ' or lower on a D6.';
  return {
    title,
    value,
    subject: [modern ? 'N26' : '2023', fighter.name].filter(Boolean).join(' · '),
    details: [meaning, check].filter(Boolean).join(' '),
    source: modern ? equipmentRules : undefined
  };
}

export function Profile({
  compact,
  source,
  ...fighter
}: ProfileData & { compact?: boolean; source?: string }) {
  const modern = fighter.edition === '2026';
  const profile = modern ? [...statLabels.slice(0, 8), 'Sv', ...statLabels.slice(8)] : statLabels;
  const labels = compact ? profile.slice(0, modern ? 9 : 8) : profile;
  const columns = modern ? 'grid-cols-9 sm:grid-cols-13' : 'grid-cols-6 sm:grid-cols-12';
  const layout = compact ? (modern ? 'grid-cols-9' : 'grid-cols-8') : columns;
  return (
    <dl
      aria-label={compact ? 'Basic stats' : undefined}
      className={
        'grid min-w-0 gap-px overflow-hidden rounded-sm border border-border-subtle bg-border-subtle ' +
        layout
      }
    >
      {labels.map((key, i) => (
        <StatCell
          key={key}
          label={key}
          info={{
            ...characteristic(key, fighter),
            ...(source ? { source } : {})
          }}
          termClass={compact ? 'text-[10px] font-semibold leading-3 text-muted' : undefined}
          valueClass={compact ? 'text-[13px] font-bold leading-4 tabular-nums' : undefined}
          className={
            (compact ? 'px-px py-0.5 ' : 'py-1 ') +
            'text-center ' +
            (key === 'Sv'
              ? 'bg-surface-elevated text-accent'
              : 'bg-surface-muted text-foreground') +
            (modern && i > 8
              ? i === 12
                ? ' col-span-3 sm:col-span-1'
                : ' col-span-2 sm:col-span-1'
              : '')
          }
        />
      ))}
    </dl>
  );
}

export function SkillButton({
  name,
  edition,
  compact,
  setName
}: {
  name: string;
  edition?: Fighter['edition'];
  compact?: boolean;
  setName?: string;
}) {
  const rule = skillReference(name, edition, setName);
  const subject = [
    edition === '2026' ? 'N26' : '2023',
    rule?.choices ? 'Skill set' : 'Skill',
    rule?.family,
    rule?.timing
  ].filter(Boolean).join(' · ');
  return (
    <ContextButton
      className={
        'inline-flex max-w-full items-center gap-1 text-left text-xs font-semibold text-accent [overflow-wrap:anywhere] ' +
        (compact
          ? 'min-h-6 underline decoration-dotted underline-offset-2'
          : 'min-h-7 border border-border-subtle bg-surface-base px-2')
      }
      info={{
        title: name,
        subject,
        details: rule ? (
          <>
            {rule.profile && (
              <p className="font-bold">
                <RuleText text={rule.profile} edition={edition} exclude={rule.name} />
              </p>
            )}
            {rule.text && (
              <p>
                <RuleText text={rule.text} edition={edition} exclude={rule.name} />
              </p>
            )}
            {rule.choices && (
              <div className="flex flex-wrap gap-1.5">
                {rule.choices.map((skill) => (
                  <SkillButton key={skill} name={skill} edition={edition} setName={rule.name} />
                ))}
              </div>
            )}
          </>
        ) : (
          'This skill has no entry in the selected edition. Check the fighter’s notes or your campaign rules.'
        ),
        source: rule?.source
      }}
    >
      <Glyph kind="skill" name={rule?.name ?? name} className="size-3" />
      {name}
      {!compact && <ChevronRight size={13} aria-hidden="true" className="shrink-0" />}
    </ContextButton>
  );
}
