import { Glyph } from './glyph';
import { RuleDetail } from './rule-detail';
import { skillSets, skillUrl } from './skills-2026';
import type { Edition } from './presets';

export function FighterDetail({
  name,
  url,
  edition
}: {
  name: string;
  url?: string;
  edition?: Edition;
}) {
  const modern = url?.includes('gorkamunda-26.pdf') || edition === '2026' || url?.includes('/n26/');
  const source = modern && skillUrl(name);
  if (!source && url?.includes('gorkamunda-26.pdf'))
    return (
      <a
        className="text-sm font-semibold text-accent underline"
        href={url}
        target="_blank"
        rel="noreferrer"
      >
        {name}
      </a>
    );
  if (!source) return <RuleDetail name={name} url={url} edition={edition} />;
  return (
    <details className="min-w-0 text-sm [overflow-wrap:anywhere]">
      <summary className="focus-ring-primary cursor-pointer py-1 font-semibold text-accent">
        <Glyph kind="skill" name={name} className="mr-1 inline size-4" />
        {name}
      </summary>
      <div className="grid gap-2 rounded-sm bg-surface-base p-2 text-xs text-body">
        {Object.hasOwn(skillSets, name) &&
          Object.keys(skillSets[name]).map((s) => (
            <a key={s} className="underline" href={skillUrl(s)} target="_blank" rel="noreferrer">
              {s}
            </a>
          ))}
        <a className="text-accent underline" href={source} target="_blank" rel="noreferrer">
          Read {name} rules ↗
        </a>
      </div>
    </details>
  );
}
