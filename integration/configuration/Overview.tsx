import DataVersion from '@/components/shared/data-version';
import { useMemo } from 'react';
import { encodeCSV } from './csv';
import { targets, symbolIndex, indexUsage } from './symbol-index';
import { unitAssetIndex } from '@/unit-art/unit-assets';
import { getUnitRows } from './Units';
import catalogue from './units.json';
import { referenceProblem, type Changes } from './audit';
import type { Values } from './schema';

function download(name: string, rows: string[][]) {
  const url = URL.createObjectURL(new Blob([encodeCSV(rows)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name + '.csv';
  link.click();
  URL.revokeObjectURL(url);
}
export function ReviewRows({ changes }: { changes: Changes }) {
  return (
    <div className="configuration-scroll">
      <table className="configuration-table">
        <thead>
          <tr>
            <th>Layer / field</th>
            <th>Before</th>
            <th>After</th>
          </tr>
        </thead>
        <tbody>
          {changes.map((row) => (
            <tr key={row.path}>
              <td>{row.path}</td>
              <td>{row.before ?? 'Inherited'}</td>
              <td>
                {row.after ?? 'Removed'}
                {row.issue && <strong role="alert"> · {row.issue}</strong>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export default function Overview({
  values,
  changed,
  go,
  reset,
  count,
  onPuppyWordingChange
}: {
  values: Values;
  changed: Changes;
  go: (sheet: 'units' | 'symbols' | 'usage' | 'images', filter?: string) => void;
  reset: () => void;
  count: number;
  onPuppyWordingChange?: (original: boolean) => void;
}) {
  const rows = useMemo(() => getUnitRows(catalogue, values), [values]);
  const missing = rows.filter((row) => row.unresolvedRoles.length);
  const usage = useMemo(() => indexUsage(values), [values]);
  const stale = Object.entries(values).filter(([key, value]) => referenceProblem(key, value));
  return (
    <div className="configuration-sheet" data-testid="configuration-overview">
      <h2>Configuration overview</h2>
      <DataVersion />
      {values.visualTheme === 'Transfem Puppygirl' && onPuppyWordingChange && (
        <section className="configuration-group" data-puppy-original="">
          <h3>Puppygirl wording</h3>
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              aria-describedby="configuration-puppy-wording-help"
              checked={values.puppyTalk === 'false'}
              onChange={(event) => onPuppyWordingChange(event.currentTarget.checked)}
            />
            Original wording
          </label>
          <p id="configuration-puppy-wording-help">
            Use standard names and wording in menus and rules with the Puppygirl theme.
          </p>
        </section>
      )}
      <div className="configuration-overview-grid">
        <button type="button" className="configuration-stat" onClick={() => go('units')}>
          <strong>{rows.length}</strong> units
        </button>
        <button type="button" className="configuration-stat" onClick={() => go('images')}>
          <strong>{unitAssetIndex.assets.length}</strong> images
        </button>
        <button type="button" className="configuration-stat" onClick={() => go('usage')}>
          <strong>{usage.size}</strong> forms in use
        </button>
        <button type="button" className="configuration-stat" onClick={() => go('symbols')}>
          <strong>{targets.size}</strong> symbol targets
        </button>
      </div>
      {changed.length > 0 && (
        <section className="configuration-group">
          <h3>{changed.length} pending changes</h3>
          <ReviewRows changes={changed} />
        </section>
      )}
      {stale.length > 0 && (
        <section className="configuration-group">
          <h3>Unresolved references</h3>
          {stale.map(([key, value]) => (
            <p key={key}>
              {key} · {referenceProblem(key, value)}
            </p>
          ))}
        </section>
      )}
      <section className="configuration-group">
        <h3>Portrait coverage</h3>
        <p>
          {missing.length} units have at least one role without a mapped portrait. Depot uses a
          symbol for those roles.
        </p>
        <div className="configuration-pack-controls">
          {['Boyz', 'Breaka Boyz'].map((name) => (
            <button key={name} onClick={() => go('units', name)}>
              Review {name}
            </button>
          ))}
        </div>
      </section>
      <section className="configuration-group">
        <h3>Download audit tables</h3>
        <p>
          These reports include your current preview. Use Import &amp; export for editable shared
          files.
        </p>
        <div className="configuration-pack-controls">
          <button
            onClick={() =>
              download('symbol-usage', [
                ['family', 'form', 'category', 'target', 'references'],
                ...symbolIndex.flatMap((entry) =>
                  entry.values.flatMap((id) =>
                    (usage.get(id) ?? ['']).map((key) => [
                      entry.label,
                      id,
                      entry.category,
                      key,
                      [...(targets.get(key)?.uses ?? [])].join('|')
                    ])
                  )
                )
              ])
            }
          >
            Symbol usage CSV
          </button>
          <button
            onClick={() =>
              download('unit-roles', [
                ['unit', 'role', 'layout', 'asset', 'reason'],
                ...rows.flatMap((row) =>
                  row.roles.map((role) => [
                    row.key,
                    role,
                    row.layout,
                    row.images.find(([name]) => name === role)?.[1] ?? '',
                    values['reason:image:' + row.key + '/' + role] ?? ''
                  ])
                )
              ])
            }
          >
            Unit roles CSV
          </button>
          <button
            onClick={() =>
              download('images', [
                ['id', 'faction', 'unit', 'role', 'wargear'],
                ...unitAssetIndex.assets.map((a) => [
                  a.id,
                  a.faction,
                  a.unit,
                  a.role,
                  a.wargear ?? ''
                ])
              ])
            }
          >
            Image index CSV
          </button>
        </div>
      </section>
      <button type="button" disabled={!count} onClick={reset}>
        Reset my {count} overrides
      </button>
    </div>
  );
}
