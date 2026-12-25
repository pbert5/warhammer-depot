import { ContextButton } from './context';
import { SkillButton } from './fighter-context';
import { fighterRules } from './goliath-fighters';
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
      {preset.guidance && <p>{preset.guidance}</p>}
      {!!preset.rules?.length && (
        <div className="flex flex-wrap items-center gap-1">
          Rules ·{' '}
          {preset.rules.map((name) => (
            <ContextButton
              key={name}
              className="min-h-7 font-semibold text-accent underline decoration-dotted underline-offset-2"
              info={{
                title: name,
                subject: preset.name,
                details:
                  (goliath && fighterRules[name]) ||
                  (preset.guidance?.includes(name) && preset.guidance) ||
                  'This rule is listed on the fighter profile. Its full effect is not yet available in the local catalogue.',
                source: preset.url
              }}
            >
              {name}
            </ContextButton>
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
