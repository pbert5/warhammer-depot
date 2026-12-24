import { Crosshair, Swords } from 'lucide-react';
import type { ReactNode } from 'react';
import { GroupModelGlyph, ModelGlyph } from '@/unit-art/model-glyph';
import { useSettingsContext } from '@/contexts/settings/context';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import {
  ReferenceButton,
  useWargearReference,
  WargearReferenceSheet,
  type OpenReference
} from '@/components/shared/wargear-table/wargear-reference';
import {
  weaponEffects,
  weaponIconReference,
  weaponStatReference
} from '@/components/shared/wargear-table/weapon-stat-reference';
import { attackRows, modelInvulnerableSave, modelRole, modelWounds, type AttackRow, type BattleUnit } from './attacks';

type ArrowProps = Pick<AttackRow, 'range' | 'blast' | 'torrent' | 'rapidFire'>;

const FULL_BAR_INCHES = 12;
const HALF_BAR_INCHES = FULL_BAR_INCHES / 2;
const MAX_BAR_RANGE = 96;
const BAR_SPACING = 5;
const ARROWHEAD_BOTTOM = 6;
const EFFECTS_TOP = 20;
const MAX_RAPID_FIRE_BRANCHES = 4;
const RAPID_FIRE_SPACING = 7;

function rapidFireBranches(bonus: string) {
  const count = /^\d+$/.test(bonus) ? Number(bonus) : 0;
  return count <= MAX_RAPID_FIRE_BRANCHES ? count : 0;
}

function RangeArrow({
  range,
  blast,
  torrent,
  rapidFire,
  preview
}: ArrowProps & { preview?: 'bars' | 'inches' }) {
  const { settings } = useSettingsContext();
  const numericRange = range.match(/^(\d+(?:\.\d+)?)\s*["″]?$/)?.[1];
  const inches = Number(numericRange);
  const showBars =
    (preview ?? settings.weaponRange) !== 'inches' &&
    inches > 0 &&
    inches <= MAX_BAR_RANGE &&
    inches % HALF_BAR_INCHES === 0;
  const barCount = showBars ? Math.ceil(inches / FULL_BAR_INCHES) : 0;
  const hasHalfBar = showBars && inches % FULL_BAR_INCHES !== 0;
  // Leave a gap below the arrowhead and keep the effects clear of the last bar.
  const barExtraHeight = showBars ? 2 + Math.max(0, barCount - 2) * BAR_SPACING : 0;
  const barGroupHeight = (barCount - 1) * BAR_SPACING;
  const firstBarY = (ARROWHEAD_BOTTOM + EFFECTS_TOP + barExtraHeight - barGroupHeight) / 2;
  const rapidFireCount = rapidFireBranches(rapidFire);
  const rapidFireTop = EFFECTS_TOP + (torrent && rapidFireCount ? 12 : 0);
  const rapidFireExtraHeight = Math.max(0, Math.ceil(rapidFireCount / 2) - 1) * RAPID_FIRE_SPACING;
  const tailY = rapidFireTop + 9 + rapidFireExtraHeight;
  const extraHeight = barExtraHeight + tailY - 29;
  const label = [
    numericRange ? `${numericRange} inches` : range,
    blast && 'Blast',
    torrent && 'Torrent',
    rapidFire && `Rapid Fire ${rapidFire}`
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <span className="weapon-range" role="img" aria-label={label} title={label}>
      {(showBars || blast || torrent || rapidFireCount > 0) && (
        <svg
          width="24"
          height={34 + extraHeight}
          viewBox={`0 0 24 ${36 + extraHeight}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d={`M6 ${ARROWHEAD_BOTTOM} 12 1.5l6 ${ARROWHEAD_BOTTOM - 1.5}`} />
          <path d={`M12 1.5V${29 + extraHeight}`} />
          {showBars && (
            <g className="range-bars" strokeWidth="2.8">
              {Array.from({ length: barCount }, (_, i) => {
                const y = firstBarY + i * BAR_SPACING;
                const half = hasHalfBar && i === barCount - 1;
                return <path key={i} d={half ? `M12 ${y}h8` : `M4 ${y}h16`} />;
              })}
            </g>
          )}
          <g transform={barExtraHeight ? `translate(0 ${barExtraHeight})` : undefined}>
            <g className="range-effects">
              {torrent && <path d={`M7 ${EFFECTS_TOP}h10l-5 9z`} fill="currentColor" />}
              {Array.from({ length: rapidFireCount }, (_, index) => {
                const right = index % 2 === 0;
                const x = right ? 22 : 2;
                const y = rapidFireTop + Math.floor(index / 2) * RAPID_FIRE_SPACING;
                return <path key={index} d={`M12 ${y + 9} ${x} ${y}m0 4v-4h${right ? -4 : 4}`} />;
              })}
            </g>
            {blast ? <circle cx="12" cy={tailY + 3} r="3" /> : <path d={`M12 ${tailY}v5`} />}
          </g>
        </svg>
      )}
      {!showBars && (numericRange ? `${numericRange}″` : range)}
      {rapidFire && !rapidFireCount && <b>+{rapidFire}</b>}
    </span>
  );
}

export function WeaponRangePicker() {
  const { settings, updateSettings } = useSettingsContext();
  return (
    <fieldset className="flex flex-col gap-1">
      <legend className="text-sm font-medium text-foreground">Weapon range</legend>
      <p className="text-xs text-subtle">Show range on roster cards and unit sheets.</p>
      <div className="flex gap-1 rounded-sm border border-border-subtle bg-surface-muted p-0.5">
        {(['bars', 'inches'] as const).map((mode) => (
          <label
            key={mode}
            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xs border border-transparent text-sm text-muted has-checked:border-border-strong has-checked:bg-surface-card has-checked:text-foreground has-focus-visible:outline-2"
          >
            <input
              className="sr-only"
              type="radio"
              name="weapon-range"
              value={mode}
              checked={settings.weaponRange === mode}
              onChange={() => void updateSettings({ ...settings, weaponRange: mode })}
            />
            <span aria-hidden>
              <RangeArrow range="18" blast={false} torrent={false} rapidFire="" preview={mode} />
            </span>
            {mode === 'bars' ? 'Bars' : 'Inches'}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function WeaponKey({ squad }: { squad?: BattleUnit }) {
  const { settings } = useSettingsContext();
  const bars = settings.weaponRange !== 'inches';
  const example = { range: '18', blast: false, torrent: false, rapidFire: '' };
  const rangeExamples = [
    { range: '6', marks: 'half bar' },
    { range: '12', marks: 'one full bar' },
    { range: '18', marks: 'one full bar and one half bar' },
    { range: '24', marks: 'two full bars' }
  ];
  return (
    <details className="weapon-key" data-testid="weapon-key">
      <summary className="focus-ring-primary">Weapon key</summary>
      <div>
        {bars ? (
          <span className="weapon-key-ranges">
            {rangeExamples.map(({ range, marks }) => (
              <span key={range}>
                <span aria-hidden>
                  <RangeArrow {...example} range={range} />
                </span>
                {range}″
                <span className="sr-only">, {marks}</span>
              </span>
            ))}
          </span>
        ) : (
          <span>
            <RangeArrow {...example} /> Range in inches
          </span>
        )}
        <span>
          <RangeArrow {...example} blast /> Blast
        </span>
        <span>
          <RangeArrow {...example} torrent /> Torrent · automatic hits
        </span>
        <span className="weapon-key-ranges">
          <span>
            {['1', '2', '4', '5'].map((value) => (
              <RangeArrow key={value} {...example} rapidFire={value} />
            ))}
          </span>
          Rapid Fire · the side arrows or + value count extra attacks at half range
        </span>
        <span>
          <b className="weapon-stat">AP −1</b> Armour penetration
        </span>
        <span>
          <b className="weapon-stat">D 2</b> Damage per attack
        </span>
        <span>
          {squad?.roles.length ? (
            <ModelGlyph faction={squad.unit.datasheet.factionSlug} unitName={squad.unit.datasheet.name} role={squad.roles[0]} />
          ) : null}
          ×1 · models contributing, by type
        </span>
        <span>
          <b className="weapon-choice">OR</b> Choose one weapon per model
        </span>
        <span>
          <b className="weapon-choice">Choose 1</b> One indented profile per weapon
        </span>
        <span>
          <b>+</b> Extra Attacks
        </span>
      </div>
      <p>
        The dice show base attacks before bonuses. Combine eligible attacks from different models. A
        model may use its other ranged weapons together. AP 0 and D 1 are omitted.
      </p>
    </details>
  );
}

function WeaponStats({
  row,
  openReference
}: {
  row: AttackRow;
  openReference: OpenReference;
}) {
  const range = row.range.match(/^(\d+(?:\.\d+)?)\s*["″]?$/)?.[1];
  const rangeLabel = range ? `${range} inches` : row.range;
  const showRange = row.type === 'Ranged' && (row.range || row.blast || row.torrent || row.rapidFire);
  const ap = /^(?:[+−-]?0|N\/A|[-—])$/i.test(row.ap) ? '' : row.ap.replace(/^-/, '−');
  const damage = /^(?:[01]|N\/A|[-—])$/i.test(row.damage) ? '' : row.damage;
  if (!showRange && !ap && !damage) return null;

  const rangeEffects = row.keywords.filter((keyword) =>
    /^\[?(?:BLAST\b|TORRENT\b|RAPID FIRE\b)/i.test(keyword)
  );
  const rangeReference = weaponStatReference('range', rangeLabel, row, [
    ...(range ? ['On the range glyph, each full bar represents 12 inches and each half bar represents 6 inches.'] : []),
    ...(row.blast ? ['The circle marks Blast.'] : []),
    ...(row.torrent ? ['The filled triangle marks Torrent.'] : []),
    ...(rapidFireBranches(row.rapidFire) ? ['Each side arrow marks one extra Rapid Fire attack at half range.'] : []),
    ...weaponEffects({ ...row, keywords: rangeEffects })
  ]);
  rangeReference.value = [rangeLabel, ...rangeEffects].filter(Boolean).join(' · ');
  return (
    <span className="weapon-profile-stats">
      {showRange && (
        <ReferenceButton details={rangeReference} openReference={openReference}>
          <RangeArrow {...row} />
        </ReferenceButton>
      )}
      {(ap || damage) && (
        <span className="weapon-stat-pair">
          {ap && (
            <ReferenceButton className="weapon-stat" details={weaponStatReference('ap', ap, row)} openReference={openReference}>
              AP {ap}
            </ReferenceButton>
          )}
          {damage && (
            <ReferenceButton className="weapon-stat" details={weaponStatReference('damage', damage, row)} openReference={openReference}>
              D {damage}
            </ReferenceButton>
          )}
        </span>
      )}
    </span>
  );
}

function profileLabel(row: AttackRow) {
  if (row.profileName) return row.profileName;
  // Older profiles can store only the full name. Keep hyphens in the name itself.
  const suffix = row.name.startsWith(row.weaponName) ? row.name.slice(row.weaponName.length) : '';
  return suffix.match(/^\s+[-–—]\s+(.+)$/)?.[1] ?? row.name;
}

function AttackColumns({
  diceFirst,
  details,
  children
}: {
  diceFirst: boolean;
  details: ReactNode;
  children: ReactNode;
}) {
  return diceFirst ? (
    <>
      {children}
      {details}
    </>
  ) : (
    <>
      {details}
      {children}
    </>
  );
}

function WeaponRows({
  profiles,
  squad,
  openReference,
  diceFirst
}: {
  profiles: AttackRow[];
  squad: BattleUnit;
  openReference: OpenReference;
  diceFirst: boolean;
}) {
  const [row] = profiles;
  const { roles, weapons, unit } = squad;
  const faction = unit.datasheet.factionSlug;
  const multipleContributors = row.sources.reduce((total, source) => total + source.modelKeys.length, 0) > 1;
  const source = (
    <span className="attack-name">
      {row.sources.map(({ role, modelKeys, copies }) => {
        const count = modelKeys.length;
        const modelKey = count === 1 ? modelKeys[0] : undefined;
        const equipped = modelKey
          ? weapons.filter((weapon) => weapon.bearers?.includes(modelKey)).map((weapon) => weapon.name)
          : [];
        const models = count === 1 ? '1 surviving model carries' : `${count} surviving models carry`;
        const SourceGlyph = count > 1 ? GroupModelGlyph : ModelGlyph;
        return (
          <ReferenceButton
            key={role}
            className="attack-source"
            openReference={openReference}
            details={{
              type: 'explanation',
              title: role,
              subject: row.weaponName,
              value: `×${count}`,
              model: { role, modelKey, weapons: equipped },
              paragraphs: [`${models} ${copies} ${copies === 1 ? 'copy' : 'copies'} of this weapon.`]
            }}
          >
            <SourceGlyph faction={faction} unitName={unit.datasheet.name} role={role} roles={roles} size={22} />×{count}
            {copies > count && <span> · {copies} weapons</span>}
          </ReferenceButton>
        );
      })}

      <ReferenceButton
        className="inline-flex align-middle"
        openReference={openReference}
        details={weaponIconReference({ ...row, name: row.weaponName })}
      >
        <WeaponIcon name={row.weaponName} faction={faction} keywords={row.keywords}
          kind={row.type === 'Melee' ? 'melee' : 'ranged'} grouped={multipleContributors} />
      </ReferenceButton>{' '}
      {row.alternate ? row.weaponName : row.name}
    </span>
  );
  const rows = profiles.map((profile, index) => (
    <div className="attack-row" key={index}>
      <AttackColumns
        diceFirst={diceFirst}
        details={
          <div className="attack-weapon">
            {profile.alternate ? <span className="attack-name">{profileLabel(profile)}</span> : source}
            <WeaponStats row={profile} openReference={openReference} />
            {profile.choice && (profile.type === 'Melee' || profile.closeQuarters) && (
              <ReferenceButton
                className="weapon-choice"
                openReference={openReference}
                details={{
                  type: 'explanation',
                  title: 'OR · Weapon choice',
                  subject: profile.name,
                  weaponName: profile.weaponName,
                  paragraphs: [profile.type === 'Melee'
                    ? 'Each model chooses one regular melee weapon. It can also use its Extra Attacks weapons.'
                    : 'Each model chooses between its close-quarters weapons and its other ranged weapons.']
                }}
              >
                OR
              </ReferenceButton>
            )}
            {profile.note && (
              <span className="attack-note">
                {(profile.extra || profile.closeQuarters) ? (
                  <ReferenceButton
                    openReference={openReference}
                    details={{
                      type: 'explanation',
                      title: profile.extra ? 'Extra Attacks' : 'Close-quarters',
                      subject: profile.name,
                      weaponName: profile.weaponName,
                      paragraphs: weaponEffects({
                        ...profile,
                        keywords: profile.keywords.filter((keyword) =>
                          /^\[?(?:EXTRA ATTACKS|CLOSE-QUARTERS|PISTOL)\b/i.test(keyword)
                        )
                      })
                    }}
                  >
                    {profile.extra && '+ '}
                    {profile.note}
                  </ReferenceButton>
                ) : profile.note}
              </span>
            )}
          </div>
        }
      >
        <ReferenceButton
          details={attackDiceReference(profile)}
          openReference={openReference}
          className="justify-self-end font-mono text-base font-bold text-accent"
        >
          {profile.attacks}
        </ReferenceButton>
        <ReferenceButton
          details={weaponStatReference('skill', profile.skill, profile)}
          openReference={openReference}
          className="justify-self-end font-mono"
        >
          {profile.skill}
        </ReferenceButton>
        <ReferenceButton
          details={weaponStatReference('strength', profile.strength, profile)}
          openReference={openReference}
          className="justify-self-end font-mono"
        >
          {profile.strength}
        </ReferenceButton>
      </AttackColumns>
    </div>
  ));
  if (!row.alternate) return rows;
  return (
    <div className="attack-profiles" role="group" aria-label={row.weaponName}>
      <div className="attack-profile-heading">
        {source}
        <ReferenceButton
          className="weapon-choice"
          openReference={openReference}
          details={{
            type: 'explanation',
            title: 'Choose 1 · Weapon profile',
            subject: row.weaponName,
            weaponName: row.weaponName,
            paragraphs: ['Choose one of the indented profiles for each weapon when selecting it to attack.']
          }}
        >
          Choose 1
        </ReferenceButton>
      </div>
      {rows}
    </div>
  );
}

function attackDiceReference(row: AttackRow) {
  const { attackCount, baseAttacks, attacks } = row;
  const calculation = [
    ...(attacks === '—' ? [] : [`Base attacks: ${attackCount} × ${baseAttacks}${
      /^\d+$/.test(baseAttacks) ? ` = ${attacks}` : ''
    }.`]),
    ...(row.note.includes('bearer unknown') ? [row.note] : []),
    ...weaponEffects({
      ...row,
      keywords: row.keywords.filter((keyword) =>
        /^\[?(?:BLAST|CLEAVE|RAPID FIRE)\b/i.test(keyword)
      )
    })
  ];
  const reference = weaponStatReference('attacks', baseAttacks, row, calculation);
  return { ...reference, value: attacks };
}

export function AttackSummary({
  squad,
  showModelWounds = false
}: {
  squad: BattleUnit;
  showModelWounds?: boolean;
}) {
  const { reference, open, onClose, openReference } = useWargearReference();
  const { settings } = useSettingsContext();
  const diceFirst = settings.attackDiceFirst ?? false;
  const rows = attackRows(squad);
  const { roles, unit, models, restoredStartingWargear, missingRequiredWeapons } = squad;
  const profiles = unit.datasheet.models ?? [];
  const useProfileRoles = showModelWounds && profiles.length > 0 &&
    (!roles.length || (roles.length === 1 && roles[0] === 'Model'));
  const modelRoles = useProfileRoles
    ? [...new Set(profiles.map(({ name }) => name))]
    : roles;
  const roleCounts = new Map<string, number>();
  for (const model of models) {
    const role = useProfileRoles && modelRoles.length === 1 ? modelRoles[0] : modelRole(model.key);
    roleCounts.set(role, (roleCounts.get(role) ?? 0) + 1);
  }
  const showRoles = showModelWounds ? modelRoles.length > 0 : rows.length > 0 && roles.length > 1;
  const warning = restoredStartingWargear
    ? 'Saved starting wargear was incomplete. Showing the datasheet defaults.'
    : missingRequiredWeapons.length
      ? `Missing required wargear ${missingRequiredWeapons.join(', ')}. Check this unit’s loadout.`
      : '';
  if (!rows.length && !showRoles && !warning) return null;
  const faction = unit.datasheet.factionSlug;
  return (
    <div
      className={diceFirst ? 'attack-summary attack-summary-dice-first' : 'attack-summary'}
      data-testid={rows.length > 0 ? 'attack-summary' : undefined}
    >
      {warning && (
        <p className="mb-2 text-sm text-warning-fg" data-testid="loadout-warning">
          {warning}
        </p>
      )}
      {showRoles && (
        <div className="attack-roles" data-testid="attack-model-roles">
          {modelRoles.map((role) => {
            const wounds = showModelWounds ? modelWounds(profiles, role) : undefined;
            const showWounds = wounds !== undefined && (wounds > 1 || !settings.hideSingleWoundLabels);
            const save = showModelWounds ? modelInvulnerableSave(profiles, role) : undefined;
            const stats = [
              showWounds && `${wounds} ${wounds === 1 ? 'wound' : 'wounds'} per model`,
              save && `${save.threshold} invulnerable save${save.conditional ? ' with conditions' : ''}`
            ].filter(Boolean).join(', ');
            const RoleGlyph = (roleCounts.get(role) ?? 0) > 1 ? GroupModelGlyph : ModelGlyph;
            return (
              <ReferenceButton
                key={role}
                className="inline-flex items-center gap-1 text-left"
                openReference={openReference}
                details={{
                  type: 'explanation',
                  title: role,
                  value: stats || undefined,
                  subject: unit.datasheet.name,
                  model: { role },
                  paragraphs: [
                    'This miniature icon identifies the model type. Numbers beside the icon show how many surviving models of that type carry the weapon.',
                    ...(save?.description ? [save.description] : [])
                  ]
                }}
              >
                <RoleGlyph faction={faction} unitName={unit.datasheet.name} role={role} roles={modelRoles}
                  size={faction === 'orks' ? 26 : 24} />
                <span className="flex min-w-0 flex-col leading-tight">
                  {role}
                  {(showWounds || save) && (
                    <span className="flex flex-wrap items-baseline gap-x-2 font-mono text-xs text-muted">
                      {showWounds && <span>W{wounds}</span>}
                      {save && (
                        <span className="whitespace-nowrap">INV {save.threshold}{save.conditional ? '*' : ''}</span>
                      )}
                    </span>
                  )}
                </span>
              </ReferenceButton>
            );
          })}
        </div>
      )}
      {(['Ranged', 'Melee'] as const).map((type) => {
        const group = rows.filter((row) => row.type === type);
        if (!group.length) return null;
        const Icon = type === 'Ranged' ? Crosshair : Swords;
        const weapons = new Map<string, AttackRow[]>();
        for (const row of group) {
          const profiles = weapons.get(row.weaponId);
          if (profiles) profiles.push(row);
          else weapons.set(row.weaponId, [row]);
        }
        return (
          <div key={type} className="attack-group">
            <div className="attack-row type-label">
              <AttackColumns
                diceFirst={diceFirst}
                details={
                  <span className="flex items-center gap-1">
                    <Icon size={15} aria-hidden /> {type}
                  </span>
                }
              >
                <span title="Base attacks">Dice</span>
                <span>Hit</span>
                <abbr title="Strength">S</abbr>
              </AttackColumns>
            </div>
            {[...weapons.values()].map((profiles) => (
              <WeaponRows
                key={profiles[0].weaponId}
                profiles={profiles}
                squad={squad}
                openReference={openReference}
                diceFirst={diceFirst}
              />
            ))}
            {group.some((row) => row.choice) && (
              <p>
                {type === 'Melee'
                  ? 'Choose one regular melee weapon per model.'
                  : 'Per model, fire close-quarters weapons or all other ranged weapons.'}
              </p>
            )}
          </div>
        );
      })}
      {reference ? (
        <WargearReferenceSheet reference={reference} datasheet={unit.datasheet} open={open} onClose={onClose} />
      ) : null}
    </div>
  );
}
