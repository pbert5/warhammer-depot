import { Crosshair, Swords } from 'lucide-react';
import type { ReactNode } from 'react';
import { GroupModelGlyph, ModelGlyph } from '@/unit-art/model-glyph';
import { useSettingsContext } from '@/contexts/settings/context';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { ProfileMark } from '@/battle/profile-mark';
import {
  ReferenceButton,
  useWargearReference,
  WargearReferenceSheet,
  WeaponKeyword,
  type OpenReference
} from '@/components/shared/wargear-table/wargear-reference';
import {
  weaponEffects,
  weaponIconReference,
  weaponStatReference
} from '@/components/shared/wargear-table/weapon-stat-reference';
import { ARMOUR_SAVE, INVULNERABLE_SAVE } from '@/components/shared/wargear-table/model-stat-reference';
import { attackRows, modelArmourSave, modelInvulnerableSave, modelRole, modelWounds, type AttackRow, type BattleUnit } from './attacks';
import { RangeArrow, rapidFireBranches } from './range-arrow';
import { weaponMarkers } from './weapon-markers';
import { damageForBearer, damagedHitRule } from './damaged';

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
        <span>
          <ProfileMark kind="melee" size={18} /> Melee · fight an engaged target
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
          <b className="font-mono text-accent">6+*</b> Hit · * includes the Damaged penalty. Tap the roll for details.
        </span>
        <span data-puppy-original="" data-ork-original="">
          <b className="weapon-marker">LH*</b> Lethal Hits · * means a target restriction applies
        </span>
        <span data-puppy-original="" data-ork-original="">
          <b className="weapon-marker">SH1</b> Sustained Hits 1 · tap a marker for its rule
        </span>
        <span data-puppy-original="" data-ork-original="">
          <b className="weapon-marker">M/V4+</b> Anti-Monster/Vehicle 4+ · target and critical wound roll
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
  squad,
  openReference
}: {
  row: AttackRow;
  squad: BattleUnit;
  openReference: OpenReference;
}) {
  const range = row.range.match(/^(\d+(?:\.\d+)?)\s*["″]?$/)?.[1];
  const melee = row.type === 'Melee';
  const rangeLabel = melee ? 'Melee' : range ? `${range} inches` : row.range || 'Range not listed';
  const ap = /^(?:[+−-]?0|N\/A|[-—])$/i.test(row.ap) ? '' : row.ap.replace(/^-/, '−');
  const damage = /^(?:[01]|N\/A|[-—])$/i.test(row.damage) ? '' : row.damage;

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
  const markers = weaponMarkers(row).map(({ keyword, marker }, index) => (
    <WeaponKeyword
      key={index}
      keyword={keyword}
      marker={marker}
      weapon={row.name}
      weaponName={row.weaponName}
      range={row.range}
      abilities={squad.unit.datasheet.abilities}
      openReference={openReference}
    />
  ));
  // A range arrow already occupies two lines. Use its spare stat slot first.
  const pairWithStat = !melee && Boolean(ap) !== Boolean(damage) && markers.length === 1;
  return (
    <span className="weapon-profile-stats" data-puppy-original="" data-ork-original="">
      <ReferenceButton details={rangeReference} openReference={openReference}>
        {melee ? <ProfileMark kind="melee" /> : <RangeArrow {...row} />}
      </ReferenceButton>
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
          {pairWithStat && markers}
        </span>
      )}
      {!pairWithStat && markers.length > 0 && (
        <span className={markers.length === 2 && !melee ? 'weapon-stat-pair' : 'weapon-markers'}>
          {markers}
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

function HitRoll({ row, squad, openReference }: { row: AttackRow; squad: BattleUnit; openReference: OpenReference }) {
  const base = weaponStatReference('skill', row.skill, row);
  const rule = squad.wounds && /^[2-6]\+$/.test(row.skill) ? damagedHitRule(squad.unit.datasheet) : undefined;
  const bearers = row.sources.flatMap(source => source.modelKeys);
  const damage = rule && damageForBearer(squad, bearers[0], rule);
  if (!damage || (!damage.trigger && !bearers.slice(1).every(key => damageForBearer(squad, key, rule)))) {
    return (
      <ReferenceButton details={base} openReference={openReference} className="justify-self-end font-mono">
        {row.skill}
      </ReferenceButton>
    );
  }

  const target = `${Math.min(6, Number(row.skill[0]) + 1)}+`;
  const name = damage.trigger ?? (squad.models.length === 1 ? squad.unit.datasheet.name : damage.modelKey);
  const { wounds, threshold } = damage;
  return (
    <ReferenceButton
      className="justify-self-end whitespace-nowrap font-mono font-bold text-accent"
      openReference={openReference}
      details={{
        ...base,
        title: `${base.title} · Damaged ${threshold}`,
        value: `${target} to hit`,
        paragraphs: [
          `${name} has ${wounds} ${wounds === 1 ? 'wound' : 'wounds'} left. At ${threshold} or fewer, subtract 1 from ${damage.trigger ? 'this unit’s' : 'this model’s'} hit rolls.`,
          `Printed ${base.title} ${row.skill}. With Damaged alone, roll ${target} to hit. An unmodified 6 always scores a critical hit.`,
          `Healing above ${threshold} wounds removes this penalty.`,
          damage.source,
          ...(damage.trigger ? [squad.unit.datasheet.damagedDescription] : [])
        ]
      }}
    >
      {target}*
    </ReferenceButton>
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
            className={copies > count ? 'attack-source attack-source-copies' : 'attack-source'}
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
            {copies > count && <span>{copies} weapons</span>}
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
            <WeaponStats row={profile} squad={squad} openReference={openReference} />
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
        <HitRoll row={profile} squad={squad} openReference={openReference} />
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
  showModelWounds = false,
  movement
}: {
  squad: BattleUnit;
  showModelWounds?: boolean;
  movement?: ReactNode;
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
  if (!rows.length && !showRoles && !warning && !movement) return null;
  const faction = unit.datasheet.factionSlug;
  const rolesSummary = showRoles && (
    <div className="attack-roles" data-testid="attack-model-roles">
      {modelRoles.map((role) => {
        const wounds = showModelWounds ? modelWounds(profiles, role) : undefined;
        const showWounds = wounds !== undefined && (wounds > 1 || !settings.hideSingleWoundLabels);
        const invulnerable = showModelWounds ? modelInvulnerableSave(profiles, role) : undefined;
        const armour = showModelWounds ? modelArmourSave(profiles, role) : undefined;
        const stats = [
          showWounds && `${wounds} ${wounds === 1 ? 'wound' : 'wounds'} per model`,
          invulnerable && `${invulnerable.threshold} invulnerable save${invulnerable.conditional ? ' with conditions' : ''}`,
          armour && `${armour} armour save`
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
                ...(invulnerable ? [INVULNERABLE_SAVE] : []),
                ...(invulnerable?.description ? [invulnerable.description] : []),
                ...(armour ? [ARMOUR_SAVE] : [])
              ]
            }}
          >
            <RoleGlyph faction={faction} unitName={unit.datasheet.name} role={role} roles={modelRoles}
              size={faction === 'orks' ? 26 : 24} />
            <span className="flex min-w-0 flex-col leading-tight">
              {role}
              {(showWounds || invulnerable || armour) && (
                <span className="flex flex-wrap items-baseline gap-x-2 font-mono text-xs text-muted">
                  {showWounds && <span>W{wounds}</span>}
                  {(invulnerable || armour) && (
                    <span className="inline-flex gap-x-2 whitespace-nowrap">
                      {invulnerable && <span>INV {invulnerable.threshold}{invulnerable.conditional ? '*' : ''}</span>}
                      {armour && <span>Sv {armour}</span>}
                    </span>
                  )}
                </span>
              )}
            </span>
          </ReferenceButton>
        );
      })}
    </div>
  );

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
      {movement ? (
        <div className="attack-context">
          {rolesSummary}
          {movement}
        </div>
      ) : rolesSummary}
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
