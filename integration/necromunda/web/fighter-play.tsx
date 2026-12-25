import { ProfileMark } from '@/battle/profile-mark';
import { ContextButton, StatCell } from './context';
import { EquipmentCard } from './equipment-card';
import { gearGroup, profilesFor } from './equipment-profile';
import { characteristic, Profile } from './fighter-context';
import type { Fighter } from './model';
import { rangeIcon } from './weapon-context';

function StatGroup({ fighter, labels }: { fighter: Fighter; labels: string[] }) {
  return (
    <dl className="grid auto-cols-fr grid-flow-col gap-px overflow-hidden rounded-sm border border-border-subtle bg-border-subtle">
      {labels.map((label) => (
        <StatCell
          key={label}
          label={label}
          info={characteristic(label, fighter)}
          className="bg-surface-muted py-1 text-center"
          valueClass={
            'font-mono text-base font-bold tabular-nums ' +
            (label === 'Sv' || label === 'W' ? 'text-accent' : 'text-foreground')
          }
        />
      ))}
    </dl>
  );
}

export function PlayProfile({ fighter, house }: { fighter: Fighter; house: string }) {
  const labels = ['M', 'I', 'T', 'W'];
  if (fighter.edition === '2026') labels.push('Sv');
  return (
    <div className="grid min-w-0 content-start gap-1">
      <StatGroup fighter={fighter} labels={labels} />
      <div className="relative">
        <details>
          <summary className="focus-ring-primary w-fit cursor-pointer py-2 text-xs font-semibold text-accent">
            Mental stats
          </summary>
          <StatGroup fighter={fighter} labels={['Ld', 'Cl', 'Wil', 'Int']} />
        </details>
        <ContextButton
          className="absolute top-0 right-0 min-h-8 text-xs font-semibold text-accent hover:underline"
          info={{
            title: 'Full profile',
            subject: [fighter.name, fighter.type].join(' · '),
            details: (
              <>
                <Profile {...fighter} />
                <a
                  className="focus-ring-primary font-semibold text-accent underline"
                  href={
                    '/necromunda/reference?' +
                    new URLSearchParams({
                      edition: fighter.edition ?? '2023',
                      house,
                      fighter: fighter.type
                    })
                  }
                  target="_blank"
                  rel="noreferrer"
                >
                  Full fighter reference
                </a>
              </>
            )
          }}
        >
          Full profile
        </ContextButton>
      </div>
    </div>
  );
}

function AttackStat({ fighter, label }: { fighter: Fighter; label: string }) {
  const info = characteristic(label, fighter);
  return (
    <ContextButton
      label={info.title + ', ' + info.value}
      className="min-h-8 px-1 font-mono text-sm font-bold text-accent"
      info={info}
    >
      {label} {info.value}
    </ContextButton>
  );
}

export function FighterLoadout({ fighter, house }: { fighter: Fighter; house: string }) {
  const items = fighter.equipment.map((item) => {
    const { entry, itemClass } = gearGroup(item.name, fighter.edition, house);
    const profiles = entry ? profilesFor(entry) : [];
    return {
      item,
      weapon: itemClass === 'Weapons' || profiles.length > 0,
      melee: profiles.some((p) => rangeIcon(p).melee)
    };
  });
  const weapons = items.filter((item) => item.weapon);
  const gear = items.filter((item) => !item.weapon);
  const cards = (list: typeof items) =>
    list.map(({ item }, i) => (
      <EquipmentCard
        key={i}
        item={item}
        house={house}
        edition={fighter.edition}
        fighter={fighter}
      />
    ));
  return (
    <div className="grid min-w-0 gap-2 @min-[36rem]:grid-cols-2 @min-[36rem]:gap-x-4">
      <section className="grid min-w-0 content-start gap-1 only:col-span-full" aria-label="Weapons">
        <div className="flex min-h-8 flex-wrap items-center gap-x-1">
          <h4 className="type-label mr-1">Weapons</h4>
          <AttackStat fighter={fighter} label="A" />
          {!weapons.some((weapon) => weapon.melee) && (
            <>
              <span className="ml-1 flex items-center gap-1 border-l border-border-subtle pl-2 text-xs text-muted">
                <ProfileMark kind="melee" /> Unarmed
              </span>
              <AttackStat fighter={fighter} label="WS" />
              <AttackStat fighter={fighter} label="S" />
            </>
          )}
        </div>
        <div
          className={
            'grid min-w-0 gap-2 ' +
            (!gear.length && weapons.length > 1 ? '@min-[36rem]:grid-cols-2' : '')
          }
        >
          {cards(weapons)}
        </div>
      </section>
      {gear.length > 0 && (
        <section className="grid min-w-0 content-start gap-1" aria-label="Wargear">
          <h4 className="type-label flex min-h-8 items-center">Wargear</h4>
          {cards(gear)}
        </section>
      )}
    </div>
  );
}
