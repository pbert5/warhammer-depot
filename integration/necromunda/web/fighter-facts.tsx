import { Detail } from './details';
import { FighterDetail } from './fighter-detail';
import { statLabels, type Fighter } from './model';

export function SkillButton({ name, edition }: { name: string; edition?: Fighter['edition'] }) {
  return edition === '2026' ? (
    <FighterDetail kind="skill" name={name} edition={edition} />
  ) : (
    <Detail name={name} kind="skill" />
  );
}

export function Profile({ stats, edition, save }: Pick<Fighter, 'stats' | 'edition' | 'save'>) {
  return (
    <dl className="grid grid-cols-6 gap-px overflow-hidden rounded-xs border border-border-subtle bg-border-subtle">
      {(edition === '2026' ? [...statLabels, 'Sv'] : statLabels).map((key, i) => {
        const value = key === 'Sv' ? (save ?? null) : stats[i];
        const suffix =
          key === 'M'
            ? '″'
            : (edition === '2026'
                  ? ['WS', 'BS', 'Sv']
                  : ['WS', 'BS', 'I', 'Ld', 'Cl', 'Wil', 'Int']
                ).includes(key)
              ? '+'
              : '';
        return (
          <div className="bg-surface-muted py-1 text-center" key={key}>
            <dt>
              <Detail kind="stat" name={key} />
            </dt>
            <dd className="text-sm font-bold text-foreground">
              {value === null ? '–' : value + suffix}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
