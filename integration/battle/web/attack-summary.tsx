import { Crosshair, Crown, Diamond, Shield, Swords, UserRound } from 'lucide-react';
import { useSettingsContext } from '@/contexts/settings/context';
import { attackRows, modelRole, type AttackRow, type BattleUnit } from './attacks';

type ArrowProps = Pick<AttackRow, 'range' | 'blast' | 'torrent' | 'rapidFire'>;

function RangeArrow({
  range,
  blast,
  torrent,
  rapidFire,
  preview
}: ArrowProps & { preview?: 'bars' | 'inches' }) {
  const { settings } = useSettingsContext();
  const showBars = (preview ?? settings.weaponRange) !== 'inches';
  const inches = parseInt(range, 10);
  const ticks = [12, 24, 36].filter((limit) => inches > limit);
  const label = [
    range && (Number.isFinite(inches) ? `${inches} inches` : range),
    blast && 'Blast',
    torrent && 'Torrent',
    rapidFire && `Rapid Fire ${rapidFire}`
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <span className="weapon-range" role="img" aria-label={label} title={label}>
      {(showBars || blast || torrent || rapidFire) && (
        <svg
          width="22"
          height="32"
          viewBox="0 0 24 36"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
        >
          <path d="M6 6 12 1.5l6 4.5M12 1.5V29" />
          {/* Keep the last range bar above the midpoint and weapon marks below it. */}
          {showBars && (
            <g className="range-bars">
              {ticks.map((limit, i) => (
                <path key={limit} d={`M7 ${10 + i * 3}h10`} />
              ))}
            </g>
          )}
          <g className="range-effects">
            {torrent && <path d="M7 20h10l-5 9z" fill="currentColor" />}
            {rapidFire && <path d="M12 29 2 20m0 5v-5h5M12 29l10-9m0 5v-5h-5" />}
          </g>
          {blast ? <circle cx="12" cy="32" r="3" /> : <path d="M12 29v5" />}
        </svg>
      )}
      {Number.isFinite(inches) ? !showBars && `${inches}″` : range}
      {rapidFire && <b>+{rapidFire}</b>}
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
              <RangeArrow range="36" blast={false} torrent={false} rapidFire="" preview={mode} />
            </span>
            {mode === 'bars' ? 'Bars' : 'Inches'}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function WeaponKey() {
  const { settings } = useSettingsContext();
  const bars = settings.weaponRange !== 'inches';
  const example = { range: '18', blast: false, torrent: false, rapidFire: '' };
  return (
    <details className="weapon-key" data-testid="weapon-key">
      <summary className="focus-ring-primary">Weapon key</summary>
      <div>
        <span>
          <RangeArrow {...example} /> {bars ? 'Range bands' : 'Range in inches'}
        </span>
        <span>
          <RangeArrow {...example} blast /> Blast
        </span>
        <span>
          <RangeArrow {...example} torrent /> Torrent · automatic hits
        </span>
        <span>
          <RangeArrow {...example} rapidFire="2" /> Rapid Fire · bonus at half range
        </span>
        <span>
          <b className="weapon-stat">AP −1</b> Armour penetration
        </span>
        <span>
          <b className="weapon-stat">D 2</b> Damage per attack
        </span>
        <span>
          <Crown size={16} aria-hidden /> ×1 · models contributing, by type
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
        {bars && 'No bars up to 12″. Add one bar past 12″, 24″ and 36″. '}
        The dice show base attacks before bonuses. Combine eligible attacks from different models. A
        model may use its other ranged weapons together. AP 0 and D 1 are omitted.
      </p>
    </details>
  );
}

// Keep the marks stable when a whole model type dies. Names come from the
// actual loadout, so mixed squads from other factions work the same way.
function roleMarks(squad: BattleUnit) {
  const roles = [...new Set(squad.models.map(({ key }) => modelRole(key)))];
  const leader = roles.find((role) =>
    /\b(nob|boss|sergeant|champion|captain|leader)\b/i.test(role)
  );
  const others = roles.filter((role) => role !== leader);
  return roles.map((role) => ({
    role,
    Icon: role === leader ? Crown : [UserRound, Shield, Diamond][others.indexOf(role)],
    index: roles.indexOf(role) + 1
  }));
}

function WeaponStats({ row }: { row: AttackRow }) {
  return (
    <>
      {row.type === 'Ranged' && (row.range || row.blast || row.torrent || row.rapidFire) && (
        <RangeArrow {...row} />
      )}
      {row.ap && !/^(?:[+−-]?0|N\/A|[-—])$/i.test(row.ap) && (
        <b className="weapon-stat" title="Armour penetration">
          AP {row.ap.replace(/^-/, '−')}
        </b>
      )}
      {row.damage && !/^(?:[01]|N\/A|[-—])$/i.test(row.damage) && (
        <b className="weapon-stat" title="Damage">
          D {row.damage}
        </b>
      )}
    </>
  );
}

function profileLabel(row: AttackRow) {
  if (row.profileName) return row.profileName;
  // Older profiles can store only the full name. Keep hyphens in the name itself.
  const suffix = row.name.startsWith(row.weaponName) ? row.name.slice(row.weaponName.length) : '';
  return suffix.match(/^\s+[-–—]\s+(.+)$/)?.[1] ?? row.name;
}

function WeaponRows({
  profiles,
  marks
}: {
  profiles: AttackRow[];
  marks: ReturnType<typeof roleMarks>;
}) {
  const [row] = profiles;
  const source = (
    <span className="attack-name">
      {row.sources.map(({ role, count, copies }) => {
        const mark = marks.find((m) => m.role === role);
        const Mark = mark?.Icon;
        const label = `${role} ×${count}${copies > count ? `, ${copies} weapons` : ''}`;
        return (
          <span className="attack-source" key={role} role="img" aria-label={label} title={label}>
            {Mark ? <Mark size={15} aria-hidden /> : mark?.index}×{count}
            {copies > count && <span> · {copies} weapons</span>}
          </span>
        );
      })}

      {row.alternate ? row.weaponName : row.name}
    </span>
  );
  const rows = profiles.map((profile, index) => (
    <div className="attack-row" key={index}>
      <div className="attack-weapon">
        {profile.alternate ? <span className="attack-name">{profileLabel(profile)}</span> : source}
        <WeaponStats row={profile} />
        {profile.choice && (profile.type === 'Melee' || profile.closeQuarters) && (
          <b className="weapon-choice">OR</b>
        )}
        {profile.note && (
          <span className="attack-note">
            {profile.extra && '+ '}
            {profile.note}
          </span>
        )}
      </div>
      <strong className="font-mono text-accent">{profile.attacks}</strong>
      <span className="font-mono">{profile.skill}</span>
    </div>
  ));
  if (!row.alternate) return rows;
  return (
    <div className="attack-profiles" role="group" aria-label={row.weaponName}>
      <div className="attack-profile-heading">
        {source}
        <b className="weapon-choice">Choose 1</b>
      </div>
      {rows}
    </div>
  );
}

export function AttackSummary({ squad }: { squad: BattleUnit }) {
  const rows = attackRows(squad);
  if (!rows.length) return null;
  const marks = roleMarks(squad);
  return (
    <div className="attack-summary" data-testid="attack-summary">
      {marks.length > 1 && (
        <div className="attack-roles">
          {marks.map(({ role, Icon, index }) => (
            <span key={role}>
              {Icon ? <Icon size={16} aria-hidden /> : index} {role}
            </span>
          ))}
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
              <span className="flex items-center gap-1">
                <Icon size={15} aria-hidden /> {type}
              </span>
              <span title="Base attacks">Dice</span>
              <span>Hit</span>
            </div>
            {[...weapons.values()].map((profiles) => (
              <WeaponRows key={profiles[0].weaponId} profiles={profiles} marks={marks} />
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
    </div>
  );
}
