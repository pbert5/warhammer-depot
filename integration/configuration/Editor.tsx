import { useCallback, useEffect, useMemo, useState } from 'react';
import { useConfiguration } from './Provider';
import { resolve } from './schema';
import type { Personal, Scope, Values, Workbook } from './schema';
import Appearance from './Appearance';
import Symbols from './Symbols';
import Units from './Units';
import Transfer from './Transfer';
import AppLayout from '@/components/layout';
import './editor.css';

type Sheet = 'overview' | 'appearance' | 'symbols' | 'usage' | 'units' | 'images' | 'packs' | 'transfer';
const sheets: Array<{ id: Sheet; label: string; hint: string }> = [
  { id: 'overview', label: 'Overview', hint: 'What is taking effect' },
  { id: 'appearance', label: 'Appearance', hint: 'Typography and display' },
  { id: 'symbols', label: 'Symbols', hint: 'Assignments and glyphs' },
  { id: 'usage', label: 'Usage', hint: 'Where values are used' },
  { id: 'units', label: 'Units', hint: 'Roles and layouts' },
  { id: 'images', label: 'Images', hint: 'Portraits and covers' },
  { id: 'packs', label: 'Packs & history', hint: 'Shared revisions' },
  { id: 'transfer', label: 'Import & export', hint: 'Configuration round trip' }
];

const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const layerFor = (book: Workbook, personal: Personal, scope: Scope, packId: string): Values =>
  scope === 'base' ? book.base : scope === 'pack' ? (book.packs.find((pack) => pack.id === packId)?.values ?? {}) : personal.values;

function sourceFor(key: string, book: Workbook, personal: Personal, packId: string) {
  if (Object.hasOwn(personal.values, key)) return 'My overrides';
  if (book.packs.find((pack) => pack.id === packId)?.values[key] !== undefined) return book.packs.find((pack) => pack.id === packId)?.name ?? 'Pack';
  if (book.base[key] !== undefined) return 'Shared defaults';
  return 'Built-in defaults';
}

function Overview({ values, book, personal, packId, changed }: { values: Values; book: Workbook; personal: Personal; packId: string; changed: string[] }) {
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
      <table className="configuration-table"><thead><tr><th>Field</th><th>Effective value</th><th>Source</th><th>Review</th></tr></thead><tbody>{(changed.length ? changed : ['theme', 'textScale', 'modelSize', 'weaponSize', 'showFluff']).map((key) => <tr key={key}><td>{key}</td><td>{values[key] ?? '—'}</td><td>{sourceFor(key, book, personal, packId)}</td><td>{changed.includes(key) ? 'Pending' : 'Inherited'}</td></tr>)}</tbody></table>
    </section>
  </div>;
}

function PackSheet({ book, selectedPack, setBook, go }: { book: Workbook; selectedPack: string; setBook: (book: Workbook) => void; go: (sheet: Sheet) => void }) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const packs = book.packs;
  const create = () => {
    const clean = name.trim(); if (!clean) return;
    const id = `pack-${Date.now().toString(36)}`;
    setBook({ ...book, packs: [...packs, { id, name: clean, archived: false, values: {} }] }); setName('');
  };
  const duplicate = () => {
    const source = packs.find((pack) => pack.id === selectedPack); if (!source) return;
    const id = `pack-${Date.now().toString(36)}`;
    setBook({ ...book, packs: [...packs, { ...source, id, name: `${source.name} copy`, values: { ...source.values } }] });
  };
  const restorePrevious = async () => {
    try {
      const response = await fetch('/api/configuration/previous');
      if (!response.ok) throw new Error('No previous shared revision is available.');
      setBook(await response.json() as Workbook); setMessage('Previous revision loaded as a draft. Review it before publishing.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not load the previous revision.'); }
  };
  return <div className="configuration-sheet" data-testid="packs-sheet"><div className="configuration-sheet-intro"><div><h2>Packs & history</h2><p>Create focused shared presentation presets. Personal overrides are excluded when duplicating.</p></div></div>
    <section className="configuration-group"><h3>Shared packs</h3><table className="configuration-table"><thead><tr><th>Name</th><th>ID</th><th>Status</th><th /></tr></thead><tbody><tr><td>Shared defaults</td><td>base</td><td>Always available</td><td /></tr>{packs.map((pack) => <tr key={pack.id}><td><input aria-label={`Rename ${pack.name}`} value={pack.name} onChange={(event) => setBook({ ...book, packs: packs.map((item) => item.id === pack.id ? { ...item, name: event.target.value } : item) })} /></td><td>{pack.id}</td><td>{pack.archived ? 'Archived' : 'Available'}</td><td><button type="button" onClick={() => setBook({ ...book, packs: packs.map((item) => item.id === pack.id ? { ...item, archived: !item.archived } : item) })}>{pack.archived ? 'Restore' : 'Archive'}</button>{pack.id === selectedPack ? <button type="button" onClick={() => go('appearance')}>Edit</button> : null}</td></tr>)}</tbody></table></section>
    <section className="configuration-group"><h3>New pack</h3><div className="configuration-pack-controls"><input aria-label="New pack name" placeholder="Tabletop preset" value={name} onChange={(event) => setName(event.target.value)} /><button type="button" className="configuration-primary" onClick={create}>Create pack</button><button type="button" disabled={selectedPack === 'base'} onClick={duplicate}>Duplicate selected</button><button type="button" onClick={restorePrevious}>Restore previous revision</button></div>{message ? <p role="status">{message}</p> : null}</section>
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
  const [prompt, setPrompt] = useState<{ next: () => void; identityChange?: boolean } | null>(null);
  const [review, setReview] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [draftOrigin, setDraftOrigin] = useState<string | null>(null);
  const [draftWriteScope, setDraftWriteScope] = useState<Scope | null>(null);
  const [seenProfile, setSeenProfile] = useState(config.profileId);
  const book = draftBook ?? config.book; const personal = draftPersonal ?? config.personal;
  const selectedPack = packId === 'base' ? undefined : book.packs.find((pack) => pack.id === packId);
  const missingPack = packId !== 'base' && (!selectedPack || selectedPack.archived);
  const values = resolve(book, { ...personal, packId });
  const layer = layerFor(book, personal, scope, selectedPack?.id ?? 'base');
  const changed = useMemo(() => {
    const keys = new Set<string>();
    if (draftBook && JSON.stringify(draftBook) !== JSON.stringify(config.book)) {
      keys.add('packs');
      Object.keys(draftBook.base).forEach((key) => keys.add(key));
      draftBook.packs.flatMap((pack) => Object.keys(pack.values)).forEach((key) => keys.add(key));
    }
    if (draftPersonal && JSON.stringify(draftPersonal) !== JSON.stringify(config.personal)) Object.keys(draftPersonal.values).forEach((key) => keys.add(key));
    return [...keys];
  }, [draftBook, draftPersonal, config.book, config.personal]);
  const dirty = draftBook !== null || draftPersonal !== null;

  useEffect(() => { if (!draftBook && !draftPersonal) { setPackId(config.personal.packId || 'base'); } }, [config.personal.packId, draftBook, draftPersonal]);
  useEffect(() => {
    if (!seenProfile) { setSeenProfile(config.profileId); return; }
    if (config.profileId && config.profileId !== seenProfile) {
      const next = () => { setDraftBook(null); setDraftPersonal(null); setHistory([]); setPackId(config.personal.packId || 'base'); setSeenProfile(config.profileId); config.reload(); };
      if (dirty) setPrompt({ next, identityChange: true }); else next();
    }
  }, [config.profileId, config.personal.packId, config.reload, dirty, seenProfile]);
  const startDraft = useCallback((target: Scope = scope) => {
    setDraftOrigin(config.profileId);
    setDraftWriteScope(target);
    if (target === 'personal') setDraftPersonal(copy(config.personal));
    else setDraftBook(copy(config.book));
  }, [config.book, config.personal, scope]);
  const setChanges = useCallback((changes: Record<string, string | null>) => {
    if (scope === 'personal' && !draftPersonal) startDraft('personal');
    if (scope !== 'personal' && !draftBook) startDraft(scope);
    setHistory((items) => [...items.slice(-19), { book: copy(book), personal: copy(personal) }]);
    const next = Object.entries(changes).reduce((out, [key, value]) => { if (value == null) delete out[key]; else out[key] = value; return out; }, { ...layer } as Values);
    if (scope === 'base') setDraftBook({ ...book, base: next });
    else if (scope === 'pack') setDraftBook({ ...book, packs: book.packs.map((pack) => pack.id === selectedPack?.id ? { ...pack, values: next } : pack) });
    else setDraftPersonal({ ...personal, values: next });
  }, [draftBook, draftPersonal, startDraft, book, personal, layer, scope, selectedPack?.id]);
  const save = async (): Promise<boolean> => {
    if (!dirty) return false;
    try {
      if (draftOrigin && config.profileId && draftOrigin !== config.profileId) throw new Error(`This draft belongs to profile ${draftOrigin}; it was not written to profile ${config.profileId}.`);
      if (draftWriteScope === 'personal' && draftPersonal && JSON.stringify(draftPersonal) !== JSON.stringify(config.personal)) await config.savePersonal(draftPersonal);
      if (draftWriteScope !== 'personal' && draftBook && JSON.stringify(draftBook) !== JSON.stringify(config.book)) await config.saveBook(draftBook);
      setDraftBook(null); setDraftPersonal(null); setHistory([]); setDraftOrigin(null); setDraftWriteScope(null);
      return true;
    } catch (error) { setSaveError(error instanceof Error ? error.message : 'Save failed. Your draft is still available.'); }
    return false;
  };
  const requestSave = () => { setSaveError(''); if (draftWriteScope === 'personal') void save(); else setReview(true); };
  const discard = () => { setDraftBook(null); setDraftPersonal(null); setHistory([]); setDraftOrigin(null); setDraftWriteScope(null); };
  const navigate = (next: () => void) => { if (!dirty) { next(); return; } setPrompt({ next }); };
  const go = (next: Sheet) => navigate(() => { setSheet(next); window.history.replaceState({}, '', `/settings/configuration?sheet=${next}`); });
  const switchPack = (next: string) => navigate(() => { if (!draftPersonal) startDraft('personal'); setPackId(next); setDraftPersonal((current) => ({ ...(current ?? config.personal), packId: next })); if (!draftPersonal) setScope('personal'); });
  const undo = () => { const prior = history.at(-1); if (!prior) return; setDraftBook(prior.book); setDraftPersonal(prior.personal); setHistory((items) => items.slice(0, -1)); };
  const layerScope = scope === 'personal' ? 'My overrides' : scope === 'pack' ? 'This shared pack' : 'Shared defaults';

  if (config.loading) return <div className="configuration-editor" aria-busy="true">Loading configuration…</div>;
  return <AppLayout title="Configuration" back={{ to: '/settings', label: 'Settings' }}><div className="configuration-editor" data-testid="configuration-editor">
    <header className="configuration-toolbar"><div><h1>Configuration</h1><p>Review how Depot displays your catalogue.</p></div><div className="configuration-toolbar-actions"><label>Pack <select aria-label="Configuration pack" value={packId} onChange={(event) => switchPack(event.target.value)}><option value="base">Shared defaults</option>{missingPack ? <option value={packId}>{packId} (missing or archived)</option> : null}{book.packs.filter((pack) => !pack.archived).map((pack) => <option value={pack.id} key={pack.id}>{pack.name}</option>)}</select></label><label>Editing <select aria-label="Configuration scope" value={scope} onChange={(event) => navigate(() => setScope(event.target.value as Scope))}><option value="personal">My overrides</option><option value="pack">This shared pack</option><option value="base">Shared defaults</option></select></label><button type="button" onClick={() => go('overview')}>Review {dirty ? `(${changed.length})` : ''}</button><button type="button" className="configuration-primary" disabled={!dirty || config.loading} onClick={requestSave}>Save changes</button></div></header>
    {config.error || saveError ? <div className="configuration-review" role="alert"><strong>{saveError ? 'Configuration was not saved' : 'Could not load the latest configuration'}</strong><p>{saveError || config.error}</p><button type="button" onClick={() => { setSaveError(''); config.reload(); }}>Retry</button></div> : null}
    <div className="configuration-layout"><aside className="configuration-directory"><h2>Directory</h2><nav aria-label="Configuration sheets">{sheets.map((item) => <button type="button" key={item.id} aria-current={sheet === item.id ? 'page' : undefined} title={item.hint} onClick={() => go(item.id)}>{item.label}</button>)}</nav></aside><main className="configuration-main"><div className="configuration-pack-controls"><span className="configuration-layer-badge">{layerScope}</span>{missingPack ? <span role="status">Requested pack “{packId}” is missing or archived; showing shared defaults.</span> : null}<button type="button" onClick={undo} disabled={!history.length}>Undo</button><button type="button" onClick={discard} disabled={!dirty}>Discard draft</button><input aria-label="Search configuration" placeholder="Search rows" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      {sheet === 'overview' ? <Overview values={values} book={book} personal={personal} packId={packId} changed={changed} /> : sheet === 'appearance' ? <Appearance book={book} personal={personal} values={values} scope={scope} layer={layer} set={setChanges} updatePersonal={setDraftPersonal} go={(target, filter) => go(target as Sheet)} filter={query} /> : sheet === 'symbols' || sheet === 'usage' ? <Symbols book={book} personal={personal} values={values} scope={scope} layer={layer} set={setChanges} updatePersonal={setDraftPersonal} go={(target, filter) => go(target as Sheet)} filter={query} /> : sheet === 'units' || sheet === 'images' ? <Units book={book} personal={personal} values={values} scope={scope} layer={layer} set={setChanges} updatePersonal={setDraftPersonal} go={(target, filter) => go(target as Sheet)} filter={query} /> : sheet === 'packs' ? <PackSheet book={book} selectedPack={selectedPack?.id ?? packId} setBook={(next) => { if (!draftBook) startDraft('pack'); setDraftWriteScope('pack'); setDraftBook(next); }} go={go} /> : <Transfer book={book} personal={personal} values={values} scope={scope} layer={layer} set={setChanges} updatePersonal={setDraftPersonal} go={(target, filter) => go(target as Sheet)} filter={query} sheet={sheet} updateBook={(next: Workbook) => { if (!draftBook) startDraft('pack'); setDraftWriteScope('pack'); setDraftBook(next); }} />}
    </main></div>
    {prompt ? <div className="configuration-dialog-backdrop" role="presentation"><div className="configuration-dialog" role="dialog" aria-modal="true" aria-labelledby="draft-dialog-title"><h2 id="draft-dialog-title">{prompt.identityChange ? 'Draft belongs to another profile' : 'Unsaved changes'}</h2><p>{prompt.identityChange ? 'This draft remains available for the original profile. It cannot be written to the newly active profile.' : 'Save this draft before leaving, discard it, or stay here to continue editing.'}</p><div className="configuration-dialog-actions"><button type="button" onClick={() => setPrompt(null)}>Stay</button><button type="button" onClick={() => { discard(); const next = prompt.next; setPrompt(null); next(); }}>Discard</button><button type="button" className="configuration-primary" onClick={async () => { if (prompt.identityChange) { setPrompt(null); setSaveError('The draft was kept locally and was not saved to the new profile.'); return; } const ok = await save(); if (ok) { const next = prompt.next; setPrompt(null); next(); } }}>Save and continue</button></div></div></div> : null}
    {review ? <div className="configuration-dialog-backdrop" role="presentation"><div className="configuration-dialog" role="dialog" aria-modal="true" aria-labelledby="publish-dialog-title"><h2 id="publish-dialog-title">Review shared changes</h2><p>These changes affect other Depot users. Check the pending rows before publishing.</p><ul>{changed.map((key) => <li key={key}><code>{key}</code> → {values[key] ?? 'reset'}</li>)}</ul><div className="configuration-dialog-actions"><button type="button" onClick={() => setReview(false)}>Keep editing</button><button type="button" className="configuration-primary" onClick={async () => { setReview(false); await save(); }}>Publish reviewed changes</button></div></div></div> : null}
  </div></AppLayout>;
}
