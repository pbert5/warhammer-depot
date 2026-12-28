import { SkillButton } from './fighter-context';
import { FighterRule } from './fighter-rule';
import { RuleText } from './rule-text';
import type { Edition, Preset } from './presets';

export function ProfileNotes({ preset, edition }: { preset: Preset; edition: Edition }) {
  const goliath = preset.house === 'House Goliath' && edition === '2026';
  if (
    !preset.guidance &&
    !preset.rules?.length &&
    !preset.skills.length &&
    !preset.freeSkill &&
    !goliath
  )
    return null;
  return (
    <div className="grid min-w-0 gap-1.5 rounded-sm border border-border-subtle bg-surface-raised px-3 py-2 text-xs text-muted">
      {preset.guidance && <p><RuleText text={preset.guidance} edition={edition} /></p>}
      {!!preset.rules?.length && (
        <div className="flex flex-wrap items-center gap-1">
          Rules ·{' '}
          {preset.rules.map((name) => (
            <FighterRule
              key={name}
              name={name}
              subject={preset.name}
              edition={edition}
              source={preset.url}
            />
          ))}
        </div>
      )}
      {preset.skills.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          Starting skills ·{' '}
          {preset.skills.map((name) => (
            <SkillButton key={name} name={name} edition={edition} />
          ))}
        </div>
      )}
      {preset.freeSkill && (
        <div className="flex flex-wrap items-center gap-1">
          You may choose one additional skill from{' '}
          {preset.primary?.map((name) => (
            <SkillButton key={name} name={name} edition={edition} />
          ))}
        </div>
      )}
      {goliath && (
        <a
          className="mt-1 inline-block underline"
          href="/necromunda/reference?guide=goliath"
          target="_blank"
          rel="noreferrer"
        >
          Goliath reference guide
        </a>
      )}
    </div>
  );
}
