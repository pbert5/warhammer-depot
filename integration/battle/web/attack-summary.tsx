import { Crosshair, Crown, Diamond, Shield, Swords, UserRound } from 'lucide-react';
import { attackRows, modelRole, type AttackRow, type BattleUnit } from './attacks';

type ArrowProps = Pick<AttackRow, 'range' | 'blast' | 'torrent' | 'rapidFire'>;

function RangeArrow({ range, blast, torrent, rapidFire }: ArrowProps) {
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
      <svg
        width="22"
        height="28"
        viewBox="0 0 24 30"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M6 9 12 2l6 7" />
        {torrent ? <path d="M7 10h10l-5 13z" fill="currentColor" /> : <path d="M12 2v21" />}
        {rapidFire && <path d="M12 23 2 13m0 5v-5h5m5 10 10-10m0 5v-5h-5" />}
        {ticks.map((limit, i) => (
          <path key={limit} d={`M7 ${12 + i * 4}h10`} />
        ))}
        {blast ? <circle cx="12" cy="26" r="3" /> : <path d="M12 23v5" />}
      </svg>
      {Number.isFinite(inches) ? `${inches}″` : range}
      {rapidFire && <b>+{rapidFire}</b>}
    </span>
  );
}

export function WeaponKey() {
  const example = { range: '18', blast: false, torrent: false, rapidFire: '' };
  return (
    <details className="weapon-key" data-testid="weapon-key">
      <summary className="focus-ring-primary">Weapon key</summary>
      <div>
        <span>
          <RangeArrow {...example} /> Range in inches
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
          <b className="weapon-choice">OR A</b> Pick one profile per letter
        </span>
        <span>
          <b>+</b> Extra Attacks
        </span>
      </div>
      <p>
        Arrows gain a bar past 12″, 24″ and 36″. The dice show base attacks before bonuses. Combine
        eligible attacks from different models. A model may use its other ranged weapons together.
        AP 0 and D 1 are omitted.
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
        const alternatives = [
          ...new Set(group.filter((row) => row.alternate).map((row) => row.weaponId))
        ];
        return (
          <div key={type} className="attack-group">
            <div className="attack-row type-label">
              <span className="flex items-center gap-1">
                <Icon size={15} aria-hidden /> {type}
              </span>
              <span title="Base attacks">Dice</span>
              <span>Hit</span>
            </div>
            {group.map((row, index) => (
              <div key={index} className="attack-row">
                <div className="attack-weapon">
                  <span className="attack-name">
                    {row.sources.map(({ role, count, copies }) => {
                      const mark = marks.find((m) => m.role === role);
                      const Mark = mark?.Icon;
                      const label = `${role} ×${count}${copies > count ? `, ${copies} weapons` : ''}`;
                      return (
                        <span
                          className="attack-source"
                          key={role}
                          role="img"
                          aria-label={label}
                          title={label}
                        >
                          {Mark ? <Mark size={15} aria-hidden /> : mark?.index}×{count}
                          {copies > count && <span> · {copies} weapons</span>}
                        </span>
                      );
                    })}
                    {row.name}
                  </span>
                  <WeaponStats row={row} />
                  {row.alternate && (
                    <b className="weapon-choice" title="Choose one profile for this weapon">
                      OR {String.fromCharCode(65 + alternatives.indexOf(row.weaponId))}
                    </b>
                  )}
                  {row.choice && (row.type === 'Melee' || row.closeQuarters) && (
                    <b className="weapon-choice">OR</b>
                  )}
                  {row.note && (
                    <span className="attack-note">
                      {row.extra && '+ '}
                      {row.note}
                    </span>
                  )}
                </div>
                <strong className="font-mono text-accent">{row.attacks}</strong>
                <span className="font-mono">{row.skill}</span>
              </div>
            ))}
            {group.some((row) => row.choice) && (
              <p>
                {type === 'Melee'
                  ? 'Choose one regular melee weapon per model.'
                  : 'Per model, fire close-quarters weapons or all other ranged weapons.'}
              </p>
            )}
            {group.some((row) => row.alternate) && (
              <p>Pick one profile per weapon. Matching letters are alternatives.</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
