import { Picture } from './photos';
import { profiles, roleGroup, type ProfileEntry } from './fighter-index';
import { statLabels } from './gang-model';

const link =
  'focus-ring-primary cursor-pointer rounded-sm text-left font-semibold text-accent hover:underline';
type Inspect = (f: ProfileEntry) => void;

function ProfileLink({
  entry: f,
  inspect,
  compare
}: {
  entry: ProfileEntry;
  inspect: Inspect;
  compare?: (number | null)[];
}) {
  const changes =
    compare &&
    f.stats.flatMap((value, i) =>
      value === compare[i] ? [] : [statLabels[i] + ' ' + (value ?? '–')]
    );
  return (
    <button
      type="button"
      onClick={() => inspect(f)}
      className={
        link +
        ' flex min-w-0 items-center gap-3 border border-border-subtle p-2 hover:border-border-accent'
      }
    >
      <Picture name={f.name} house={f.house} size="portrait" interactive={false} />
      <span className="min-w-0">
        {f.name} · {f.cost} cr →
        <span className="block text-xs font-normal text-body">
          {f.role} · {f.lists.join(' · ')}
        </span>
        {!!changes?.length && (
          <span className="block text-xs font-normal tabular-nums text-muted">
            Different stats · {changes.join(' · ')}
          </span>
        )}
      </span>
    </button>
  );
}

export function RelatedProfiles({
  fighter,
  house,
  inspect,
  skip = []
}: {
  fighter: { name: string; role: string; stats: (number | null)[] };
  house: string;
  inspect: Inspect;
  skip?: string[];
}) {
  const other = profiles.filter(
    (f) => f.house === house && f.name !== fighter.name && !skip.includes(f.name)
  );
  if (!other.length) return null;
  const group = roleGroup(fighter.role);
  const peers = other.filter((f) => roleGroup(f.role) === group);
  const rest = other.filter((f) => !peers.includes(f));
  return (
    <section aria-label="Related 2026 profiles" className="grid min-w-0 gap-2">
      {!!peers.length && (
        <>
          <h3 className="font-bold text-foreground">2026 · {group} profiles</h3>
          {peers.map((f) => (
            <ProfileLink
              key={f.name}
              entry={f}
              inspect={inspect}
              compare={
                fighter.name.includes(' · Profile ') &&
                f.name.split(' · Profile ')[0] === fighter.name.split(' · Profile ')[0]
                  ? fighter.stats
                  : undefined
              }
            />
          ))}
        </>
      )}
      {!!rest.length && (
        <details>
          <summary className={link + ' py-3'}>
            Other 2026 profiles · {house} · {rest.length}
          </summary>
          <div className="grid gap-2">
            {rest.map((f) => (
              <ProfileLink key={f.name} entry={f} inspect={inspect} />
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
