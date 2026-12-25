import { Glyph } from './glyph';
import { Detail } from './details';
import { skillSets, skillUrl } from './skills-2026';
import type { Edition } from './presets';

export function FighterDetail({
  name,
  kind = 'rule',
  url,
  edition,
  house
}: {
  name: string;
  kind?: 'equipment' | 'skill' | 'rule' | 'vehicle';
  url?: string;
  edition?: Edition;
  house?: string;
}) {
  const supplement = url?.includes('gorkamunda-26.pdf');
  const modern = supplement || edition === '2026' || url?.includes('/n26/');
  const source = kind === 'skill' && modern && skillUrl(name);
  if (!source && supplement)
    return (
      <a
        className="focus-ring-primary text-sm font-semibold text-accent underline [overflow-wrap:anywhere]"
        href={url}
        target="_blank"
        rel="noreferrer"
      >
        <Glyph kind={kind} name={name} className="mr-1 size-4" />
        {name}
      </a>
    );
  if (!source) return <Detail kind={kind} name={name} url={url} edition={edition} house={house} />;
  return (
    <details className="min-w-0 text-sm [overflow-wrap:anywhere]">
      <summary className="focus-ring-primary cursor-pointer py-1 font-semibold text-accent">
        <Glyph kind="skill" name={name} className="mr-1 size-4" />
        {name}
      </summary>
      <div className="grid gap-2 rounded-sm bg-surface-base p-2 text-xs text-body">
        {Object.hasOwn(skillSets, name) &&
          Object.keys(skillSets[name]).map((s) => (
            <a key={s} className="underline" href={skillUrl(s)} target="_blank" rel="noreferrer">
              <Glyph kind="skill" name={s} /> {s}
            </a>
          ))}
        <a className="text-accent underline" href={source} target="_blank" rel="noreferrer">
          Read {name} rules ↗
        </a>
      </div>
    </details>
  );
}
