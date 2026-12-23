import { useCallback, useEffect, useMemo, useState } from 'react';
import { useConfiguration } from './Provider';
import { resolve } from './schema';
import type { Personal, Scope, Values, Workbook } from './schema';
import Appearance from './Appearance';
import './editor.css';

type Sheet = 'overview' | 'appearance' | 'symbols' | 'usage' | 'units' | 'images' | 'packs';
const sheets: Array<{ id: Sheet; label: string; hint: string }> = [
  { id: 'overview', label: 'Overview', hint: 'What is taking effect' },
  { id: 'appearance', label: 'Appearance', hint: 'Typography and display' },
  { id: 'symbols', label: 'Symbols', hint: 'Assignments and glyphs' },
  { id: 'usage', label: 'Usage', hint: 'Where values are used' },
  { id: 'units', label: 'Units', hint: 'Roles and layouts' },
  { id: 'images', label: 'Images', hint: 'Portraits and covers' },
  { id: 'packs', label: 'Packs & history', hint: 'Shared revisions' }
];

const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const layerFor = (book: Workbook, personal: Personal, scope: Scope, packId: string): Values =>
  scope === 'base' ? book.base : scope === 'pack' ? (book.packs.find((pack) => pack.id === packId)?.values ?? {}) : personal.values;

function Overview({ values, book, personal, changed }: { values: Values; book: Workbook; personal: Personal; changed: string[] }) {
  const inherited = Object.keys(values).length - changed.length;
  return <div className="configuration-sheet" data-testid="configuration-overview">
    <div className="configuration-sheet-intro"><div><h2>Configuration overview</h2><p>One resolved view of the settings used by every presentation surface.</p></div></div>
    <div className="configuration-overview-grid">
      <div className="configuration-stat"><strong>{Object.keys(values).length}</strong><span>effective fields</span></div>
      <div className="configuration-stat"><strong>{changed.length}</strong><span>pending changes</span></div>
      <div className="configuration-stat"><strong>{book.packs.filter((pack) => !pack.archived).length}</strong><span>available packs</span></div>
      <div className="configuration-stat"><strong>{personal.favourites.length}</strong><span>favourites</span></div>
    </div>
    <section className="configuration-group"><h3>Resolution health</h3><p>{inherited} fields inherit a value from defaults or the selected pack. Personal changes remain profile-local and are never included in shared pack writes.</p>
      <table className="configuration-table"><thead><tr><th>Surface</th><th>Effective value</th><th>Source</th></tr></thead><tbody>{['theme', 'textScale', 'modelSize', 'weaponSize', 'showFluff'].map((key) => <tr key={key}><td>{key}</td><td>{values[key] ?? '—'}</td><td>{changed.includes(key) ? 'My overrides' : 'Inherited'}</td></tr>)}</tbody></table>
    </section>
  </div>;
}

function PackSheet({ book, selectedPack, setBook, go }: { book: Workbook; selectedPack: string; setBook: (book: Workbook) => void; go: (sheet: Sheet) => void }) {
  const [name, setName] = useState('');
  const packs = book.packs;
  const create = () => {
    const clean = name.trim(); if (!clean) return;
    const id = `pack-${Date.now().toString(36)}`;
    setBook({ ...book, packs: [...packs, { id, name: clean, archived: false, values: {} }] }); setName('');
  };
  return <div className="configuration-sheet" data-testid="packs-sheet"><div className="configuration-sheet-intro"><div><h2>Packs & history</h2><p>Create focused shared presentation presets. Personal overrides are excluded when duplicating.</p></div></div>
    <section className="configuration-group"><h3>Shared packs</h3><table className="configuration-table"><thead><tr><th>Name</th><th>ID</th><th>Status</th><th /></tr></thead><tbody><tr><td>Shared defaults</td><td>base</td><td>Always available</td><td /></tr>{packs.map((pack) => <tr key={pack.id}><td><input aria-label={`Rename ${pack.name}`} value={pack.name} onChange={(event) => setBook({ ...book, packs: packs.map((item) => item.id === pack.id ? { ...item, name: event.target.value } : item) })} /></td><td>{pack.id}</td><td>{pack.archived ? 'Archived' : 'Available'}</td><td><button type="button" onClick={() => setBook({ ...book, packs: packs.map((item) => item.id === pack.id ? { ...item, archived: !item.archived } : item) })}>{pack.archived ? 'Restore' : 'Archive'}</button>{pack.id === selectedPack ? <button type="button" onClick={() => go('appearance')}>Edit</button> : null}</td></tr>)}</tbody></table></section>
    <section className="configuration-group"><h3>New pack</h3><div className="configuration-pack-controls"><input aria-label="New pack name" placeholder="Tabletop preset" value={name} onChange={(event) => setName(event.target.value)} /><button type="button" className="configuration-primary" onClick={create}>Create pack</button></div></section>
  </div>;
}

export default function Editor() {
  const config = useConfiguration();
  const [sheet, setSheet] = useState<Sheet>(() => {
    const querySheet = new URLSearchParams(window.location.search).get('sheet');
    if (querySheet && sheets.some((item) => item.id === querySheet)) return querySheet as Sheet;
    return window.location.pathname.endsWith('/symbols') ? 'symbols' : 'overview';
  });
  const [scope, setScope] = useState<Scope>('personal');
  const [packId, setPackId] = useState('base');
  const [draftBook, setDraftBook] = useState<Workbook | null>(null);
  const [draftPersonal, setDraftPersonal] = useState<Personal | null>(null);
  const [history, setHistory] = useState<Array<{ book: Workbook; personal: Personal }>>([]);
  const [query, setQuery] = useState('');
  const [prompt, setPrompt] = useState<{ next: () => void } | null>(null);
  const book = draftBook ?? config.book; const personal = draftPersonal ?? config.personal;
  const selectedPack = packId === 'base' ? undefined : book.packs.find((pack) => pack.id === packId);
  const values = resolve(book, { ...personal, packId });
  const layer = layerFor(book, personal, scope, selectedPack?.id ?? 'base');
  const changed = useMemo(() => [...new Set([...Object.keys(book.base), ...book.packs.flatMap((pack) => Object.keys(pack.values)), ...Object.keys(personal.values)])].filter((key) => layer[key] !== undefined), [book, personal, layer]);
  const dirty = draftBook !== null || draftPersonal !== null;

  useEffect(() => { if (!draftBook && !draftPersonal) { setPackId(config.personal.packId || 'base'); } }, [config.personal.packId, draftBook, draftPersonal]);
  const startDraft = useCallback(() => { setDraftBook(copy(config.book)); setDraftPersonal(copy(config.personal)); }, [config.book, config.personal]);
  const setChanges = useCallback((changes: Record<string, string | null>) => {
    if (!dirty) startDraft();
    setHistory((items) => [...items.slice(-19), { book: copy(book), personal: copy(personal) }]);
    const next = Object.entries(changes).reduce((out, [key, value]) => { if (value == null) delete out[key]; else out[key] = value; return out; }, { ...layer } as Values);
    if (scope === 'base') setDraftBook({ ...book, base: next });
    else if (scope === 'pack') setDraftBook({ ...book, packs: book.packs.map((pack) => pack.id === selectedPack?.id ? { ...pack, values: next } : pack) });
    else setDraftPersonal({ ...personal, values: next });
  }, [dirty, startDraft, book, personal, layer, scope, selectedPack?.id]);
  const save = async () => { if (!dirty) return; if (draftBook && JSON.stringify(draftBook) !== JSON.stringify(config.book)) await config.saveBook(draftBook); if (draftPersonal && JSON.stringify(draftPersonal) !== JSON.stringify(config.personal)) await config.savePersonal(draftPersonal); setDraftBook(null); setDraftPersonal(null); setHistory([]); };
  const discard = () => { setDraftBook(null); setDraftPersonal(null); setHistory([]); };
  const navigate = (next: () => void) => { if (!dirty) { next(); return; } setPrompt({ next }); };
  const go = (next: Sheet) => navigate(() => { setSheet(next); window.history.replaceState({}, '', `/settings/configuration?sheet=${next}`); });
  const switchPack = (next: string) => navigate(() => { if (!dirty) startDraft(); setPackId(next); setDraftPersonal((current) => ({ ...(current ?? config.personal), packId: next })); if (!draftPersonal) setScope('personal'); });
  const undo = () => { const prior = history.at(-1); if (!prior) return; setDraftBook(prior.book); setDraftPersonal(prior.personal); setHistory((items) => items.slice(0, -1)); };
  const layerScope = scope === 'personal' ? 'My overrides' : scope === 'pack' ? 'This shared pack' : 'Shared defaults';

  if (config.loading) return <div className="configuration-editor" aria-busy="true">Loading configuration…</div>;
  return <div className="configuration-editor" data-testid="configuration-editor">
    <header className="configuration-toolbar"><div><h1>Configuration</h1><p>Review how Depot displays your catalogue.</p></div><div className="configuration-toolbar-actions"><label>Pack <select aria-label="Configuration pack" value={selectedPack?.id ?? 'base'} onChange={(event) => switchPack(event.target.value)}><option value="base">Shared defaults</option>{book.packs.filter((pack) => !pack.archived).map((pack) => <option value={pack.id} key={pack.id}>{pack.name}</option>)}</select></label><label>Editing <select aria-label="Configuration scope" value={scope} onChange={(event) => navigate(() => setScope(event.target.value as Scope))}><option value="personal">My overrides</option><option value="pack">This shared pack</option><option value="base">Shared defaults</option></select></label><button type="button" onClick={() => go('overview')}>Review {dirty ? `(${changed.length})` : ''}</button><button type="button" className="configuration-primary" disabled={!dirty || config.loading} onClick={save}>Save changes</button></div></header>
    {config.error ? <div className="configuration-review" role="alert"><strong>Could not load the latest configuration</strong><p>{config.error}</p><button type="button" onClick={config.reload}>Retry</button></div> : null}
    <div className="configuration-layout"><aside className="configuration-directory"><h2>Directory</h2><nav aria-label="Configuration sheets">{sheets.map((item) => <button type="button" key={item.id} aria-current={sheet === item.id ? 'page' : undefined} title={item.hint} onClick={() => go(item.id)}>{item.label}</button>)}</nav></aside><main className="configuration-main"><div className="configuration-pack-controls"><span className="configuration-layer-badge">{layerScope}</span><button type="button" onClick={undo} disabled={!history.length}>Undo</button><button type="button" onClick={discard} disabled={!dirty}>Discard draft</button><input aria-label="Search configuration" placeholder="Search rows" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      {sheet === 'overview' ? <Overview values={values} book={book} personal={personal} changed={changed} /> : sheet === 'appearance' ? <Appearance book={book} personal={personal} values={values} scope={scope} layer={layer} set={setChanges} updatePersonal={setDraftPersonal} go={(target) => go(target as Sheet)} filter={query} /> : sheet === 'packs' ? <PackSheet book={book} selectedPack={selectedPack?.id ?? 'base'} setBook={(next) => { if (!dirty) startDraft(); setDraftBook(next); }} go={go} /> : <div className="configuration-sheet"><div className="configuration-sheet-intro"><div><h2>{sheets.find((item) => item.id === sheet)?.label}</h2><p>This linked sheet is ready for the shared configuration catalogue.</p></div></div><div className="configuration-review"><strong>Coming from the same workbook</strong><p>Search, inherited values and review state stay intact while this sheet is edited.</p></div></div>}
    </main></div>
    {prompt ? <div className="configuration-dialog-backdrop" role="presentation"><div className="configuration-dialog" role="dialog" aria-modal="true" aria-labelledby="draft-dialog-title"><h2 id="draft-dialog-title">Unsaved changes</h2><p>Save this draft before leaving, discard it, or stay here to continue editing.</p><div className="configuration-dialog-actions"><button type="button" onClick={() => setPrompt(null)}>Stay</button><button type="button" onClick={() => { discard(); const next = prompt.next; setPrompt(null); next(); }}>Discard</button><button type="button" className="configuration-primary" onClick={async () => { await save(); const next = prompt.next; setPrompt(null); next(); }}>Save and continue</button></div></div></div> : null}
  </div>;
}
