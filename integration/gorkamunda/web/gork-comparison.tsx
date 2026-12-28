import { presetsFor, type Preset } from './presets';
import { orks } from './gork';
import { MobPhoto, portraitFor } from './gork-photos';
import { Glyph } from './glyph';
import { FighterDetail } from './fighter-detail';

const linkStyle = 'focus-ring-primary cursor-pointer text-left text-accent hover:underline';

export function relatedGorkProfiles(fighter: Preset, house: string, variant: string) {
  return presetsFor(house, '2026', variant).filter(
    (candidate) => candidate.name !== fighter.name && candidate.role === fighter.role
  );
}

/** Related N26 fighter profiles and the Ork allegiance skill change. */
export function GorkComparison({
  fighter,
  house,
  variant,
  onSelect,
  onVariant
}: {
  fighter: Preset;
  house: string;
  variant: string;
  onSelect: (fighter: Preset) => void;
  onVariant?: (variant: string) => void;
}) {
  const alternatives = relatedGorkProfiles(fighter, house, variant);
  const isOrk = house === orks;
  const otherVariant = isOrk ? (variant.startsWith('Mork') ? 'Gork' : 'Mork') : '';
  const other = isOrk
    ? presetsFor(house, '2026', otherVariant).find((f) => f.name === fighter.name)
    : undefined;
  const changed = other && JSON.stringify(other.primary) !== JSON.stringify(fighter.primary);

  return (
    <div className="grid min-w-0 gap-3 border-t border-border-subtle pt-3">
      <div>
        <h3 className="font-bold text-foreground">Compare this fighter</h3>
        <p className="mt-1 text-xs text-muted">
          {isOrk
            ? 'The fighter profile stays the same. Allegiance changes skill access for the mob.'
            : 'Browse other profiles with the same battlefield role in this mob.'}
        </p>
      </div>
      {changed && other && (
        <div className="rounded-sm border border-border-subtle bg-surface-muted p-2 text-sm">
          <p className="font-bold text-foreground">{variant} allegiance</p>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Glyph kind="skill" name="Primary" /> <strong>Primary</strong> ·
            {fighter.primary?.length
              ? fighter.primary.map((set) => (
                  <FighterDetail key={set} kind="skill" name={set} edition="2026" />
                ))
              : ' None'}
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Glyph kind="skill" name="Secondary" /> <strong>Secondary</strong> ·
            {fighter.secondary?.length
              ? fighter.secondary.map((set) => (
                  <FighterDetail key={set} kind="skill" name={set} edition="2026" />
                ))
              : ' None'}
          </div>
          <button
            type="button"
            className={linkStyle + ' mt-2 min-h-9 font-semibold'}
            onClick={() => {
              onVariant?.(otherVariant);
              onSelect(other);
            }}
          >
            Compare {otherVariant} access →
          </button>
        </div>
      )}
      {alternatives.length > 0 && (
        <div className="grid gap-2">
          <h4 className="type-label">Same-role profiles</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {alternatives.map((candidate) => (
              <button
                type="button"
                key={candidate.name}
                className={
                  linkStyle +
                  ' flex min-w-0 items-center gap-2 rounded-sm border border-border-subtle p-2'
                }
                onClick={() => onSelect(candidate)}
              >
                {portraitFor(candidate.name) ? (
                  <MobPhoto
                    model={portraitFor(candidate.name)!}
                    name={candidate.name}
                    interactive={false}
                    className="size-12"
                  />
                ) : null}
                <span className="min-w-0">
                  <span className="block font-bold text-foreground">
                    <Glyph kind="fighter" name={candidate.name} role={candidate.role} />{' '}
                    {candidate.name}
                  </span>
                  <span className="block text-xs text-muted">
                    {candidate.cost} Teef · {candidate.xp} Skars
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
