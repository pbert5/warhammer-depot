import { ContextButton } from './context';
import { skillSets, skillUrl } from './skills-2026';
import type { Edition } from './presets';

export function FighterDetail({name,url,edition}: {name:string;url?:string;edition?:Edition}) {
  const modern = edition === '2026' || url?.includes('/n26/');
  const source = modern && skillUrl(name);
  if (!source)
    return (
      <ContextButton
        className="inline-flex min-h-7 border border-border-subtle bg-surface-base px-2 text-xs font-semibold text-accent"
        info={{
          title: name,
          subject: edition ? `Necromunda ${edition}` : 'Necromunda reference',
          details: url ? `Open the source reference for ${name}.` : `Inspect ${name} in the selected fighter list.`
        }}
      >
        {name}
      </ContextButton>
    );
  return <details className="min-w-0 text-sm [overflow-wrap:anywhere]">
    <summary className="focus-ring-primary cursor-pointer py-1 font-semibold text-accent">{name}</summary>
    <div className="grid gap-2 rounded-sm bg-surface-base p-2 text-xs text-body">
      {Object.hasOwn(skillSets,name) && Object.keys(skillSets[name]).map(s => <a key={s} className="underline" href={skillUrl(s)} target="_blank" rel="noreferrer">{s}</a>)}
      <a className="text-accent underline" href={source} target="_blank" rel="noreferrer">Read {name} rules ↗</a>
    </div>
  </details>
}
