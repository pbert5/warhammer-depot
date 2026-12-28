import {
  ArrowLeftRight,
  BookOpen,
  Boxes,
  Check,
  Eye,
  EyeOff,
  Images,
  LayoutDashboard,
  Layers,
  Palette,
  Shield,
  SlidersHorizontal,
  Swords,
  Undo2,
  X
} from 'lucide-react';
import FactionSymbols from '@/weapon-icons/symbol-editor';
import { useEffect, useMemo, useState } from 'react';
import { useConfiguration } from './Provider';
import { resolve } from './schema';
import type { Personal, Scope, Values, Workbook } from './schema';
import Appearance from './Appearance';
import Symbols from './Symbols';
import Units from './Units';
import Transfer from './Transfer';
import AppLayout from '@/components/layout';
import './editor.css';

type Sheet =
  | 'overview'
  | 'appearance'
  | 'symbols'
  | 'factions'
  | 'usage'
  | 'units'
  | 'images'
  | 'packs'
  | 'transfer';
const sheets: Array<{ id: Sheet; label: string; hint: string }> = [
  { id: 'overview', label: 'Overview', hint: 'What is taking effect' },
  { id: 'appearance', label: 'Appearance', hint: 'Typography and display' },
  { id: 'symbols', label: 'Symbols', hint: 'Assignments and glyphs' },
  {
    id: 'factions',
    label: 'Faction symbols',
    hint: 'Insignia, unit groups and linked model names'
  },
  { id: 'usage', label: 'Usage', hint: 'Where values are used' },
  { id: 'units', label: 'Units', hint: 'Roles and layouts' },
  { id: 'images', label: 'Images', hint: 'Portraits and covers' },
  { id: 'packs', label: 'Packs & history', hint: 'Shared revisions' },
  { id: 'transfer', label: 'Import & export', hint: 'Configuration round trip' }
];

const sheetIcons = {
  overview: LayoutDashboard,
  appearance: Palette,
  symbols: Swords,
  factions: Shield,
  usage: BookOpen,
  units: Boxes,
  images: Images,
  packs: Layers,
  transfer: ArrowLeftRight
};
const copy = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const layerFor = (book: Workbook, personal: Personal, scope: Scope, packId: string): Values =>
  scope === 'base'
    ? book.base
    : scope === 'pack'
      ? (book.packs.find((pack) => pack.id === packId)?.values ?? {})
      : personal.values;

import { changedRows } from './audit';
import Overview, { ReviewRows } from './Overview';
import { validateBook, validatePersonal } from './schema';
function PackSheet({
  book,
  selectedPack,
  setBook,
  go
}: {
  book: Workbook;
  selectedPack: string;
  setBook: (book: Workbook) => void;
  go: (sheet: Sheet) => void;
}) {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const packs = book.packs;
  const create = () => {
    const clean = name.trim();
    if (!clean) return;
    const id = `pack-${Date.now().toString(36)}`;
    setBook({ ...book, packs: [...packs, { id, name: clean, archived: false, values: {} }] });
    setName('');
  };
  const duplicate = () => {
    const source = packs.find((pack) => pack.id === selectedPack);
    if (!source) return;
    const id = `pack-${Date.now().toString(36)}`;
    setBook({
      ...book,
      packs: [
        ...packs,
        { ...source, id, name: `${source.name} copy`, values: { ...source.values } }
      ]
    });
  };
  const restorePrevious = async () => {
    try {
      const response = await fetch('/api/configuration/previous');
      if (!response.ok) throw new Error('No previous shared revision is available.');
      setBook((await response.json()) as Workbook);
      setMessage('Previous revision loaded as a draft. Review it before publishing.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not load the previous revision.');
    }
  };
  return (
    <div className="configuration-sheet" data-testid="packs-sheet">
      <div className="configuration-sheet-intro">
        <div>
          <h2>Packs & history</h2>
          <p>
            Create focused shared presentation presets. Personal overrides are excluded when
            duplicating.
          </p>
        </div>
      </div>
      <section className="configuration-group">
        <h3>Shared packs</h3>
        <table className="configuration-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>ID</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Shared defaults</td>
              <td>base</td>
              <td>Always available</td>
              <td />
            </tr>
            {packs.map((pack) => (
              <tr key={pack.id}>
                <td>
                  <input
                    aria-label={`Rename ${pack.name}`}
                    value={pack.name}
                    onChange={(event) =>
                      setBook({
                        ...book,
                        packs: packs.map((item) =>
                          item.id === pack.id ? { ...item, name: event.target.value } : item
                        )
                      })
                    }
                  />
                </td>
                <td>{pack.id}</td>
                <td>{pack.archived ? 'Archived' : 'Available'}</td>
                <td>
                  <button
                    type="button"
                    onClick={() =>
                      setBook({
                        ...book,
                        packs: packs.map((item) =>
                          item.id === pack.id ? { ...item, archived: !item.archived } : item
                        )
                      })
                    }
                  >
                    {pack.archived ? 'Restore' : 'Archive'}
                  </button>
                  {pack.id === selectedPack ? (
                    <button type="button" onClick={() => go('appearance')}>
                      Edit
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="configuration-group">
        <h3>New pack</h3>
        <div className="configuration-pack-controls">
          <input
            aria-label="New pack name"
            placeholder="Tabletop preset"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <button type="button" className="configuration-primary" onClick={create}>
            Create pack
          </button>
          <button type="button" disabled={selectedPack === 'base'} onClick={duplicate}>
            Duplicate selected
          </button>
          <button type="button" onClick={restorePrevious}>
            Restore previous revision
          </button>
        </div>
        {message ? <p role="status">{message}</p> : null}
      </section>
    </div>
  );
}

export default function Editor() {
  const config = useConfiguration();
  const [sheet, setSheet] = useState<Sheet>(() => {
    const querySheet = new URLSearchParams(window.location.search).get('sheet');
    if (querySheet && sheets.some((item) => item.id === querySheet)) return querySheet as Sheet;
    return window.location.pathname.endsWith('/symbols') ? 'symbols' : 'overview';
  });
  const [scope, setScope] = useState<Scope>('personal');
  type Draft = { origin: string; book: Workbook; personal: Personal; scope: Scope };
  const [draft, setDraft] = useState<Draft | null>(null);
  const [history, setHistory] = useState<Array<Draft | null>>([]);
  const [query, setQuery] = useState('');
  const [ignoreMine, setIgnoreMine] = useState(false);
  const [pending, setPending] = useState<{ next: () => void; onDiscard: () => void } | null>(null);
  const [review, setReview] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [dismissed, setDismissed] = useState(false);
  const foreign = !!draft && draft.origin !== config.profileId;
  const book = (!foreign && draft?.scope !== 'personal' && draft?.book) || config.book;
  const personal = (!foreign && draft?.scope === 'personal' && draft.personal) || config.personal;
  const packId = personal.packId;
  const selectedPack = book.packs.find((p) => p.id === packId && !p.archived);
  const missingPack = packId !== 'base' && !selectedPack;
  const activeScope = scope === 'pack' && !selectedPack ? 'personal' : scope;
  const values = useMemo(
    () => resolve(book, ignoreMine ? { ...personal, values: {} } : personal),
    [book, personal, ignoreMine]
  );
  const layer = layerFor(book, personal, activeScope, packId);
  const changed = useMemo(
    () =>
      draft && !foreign
        ? draft.scope === 'personal'
          ? changedRows(config.personal, personal)
          : changedRows(config.book, book)
        : [],
    [draft, foreign, config.personal, config.book, book, personal]
  );
  const dirty = changed.length > 0 || foreign;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  useEffect(() => {
    setDismissed(false);
    setReview(false);
    setPending(null);
    setSaveError('');
    setNotice('');
  }, [config.profileId]);

  const discard = () => {
    setDraft(null);
    setHistory([]);
    setSaveError('');
    setReview(false);
    setPending(null);
  };
  const change = (next: Draft) => {
    if (saving || foreign) return;
    if (dirty && draft && (draft.scope === 'personal') !== (next.scope === 'personal')) {
      setSaveError(
        'Save or discard the current draft before changing between shared and personal settings.'
      );
      return;
    }
    setHistory((items) => [...items.slice(-19), dirty ? draft : null]);
    setDraft(next);
    setSaveError('');
    setNotice('');
  };
  const updatePersonal = (next: Personal) =>
    change({ origin: config.profileId, book: config.book, personal: next, scope: 'personal' });
  const updateBook = (next: Workbook) =>
    change({
      origin: config.profileId,
      personal: config.personal,
      book: next,
      scope: activeScope === 'base' ? 'base' : 'pack'
    });
  const setChanges = (changes: Record<string, string | null>) => {
    const next = { ...layer };
    for (const [key, v] of Object.entries(changes)) {
      if (v == null) delete next[key];
      else next[key] = v;
    }
    if (activeScope === 'base') updateBook({ ...book, base: next });
    else if (activeScope === 'pack')
      updateBook({
        ...book,
        packs: book.packs.map((p) => (p.id === packId ? { ...p, values: next } : p))
      });
    else updatePersonal({ ...personal, values: next });
  };
  const save = async () => {
    if (!draft || foreign || saving || !dirty) return;
    setSaving(true);
    setSaveError('');
    try {
      const invalid = changed.find((row) => row.issue);
      if (invalid) throw new Error(invalid.path + ' · ' + invalid.issue);
      if (draft.scope === 'personal') await config.savePersonal(validatePersonal(personal));
      else await config.saveBook(validateBook(book));
      discard();
      setNotice(
        draft.scope === 'personal' ? 'Saved to your profile.' : 'Shared configuration published.'
      );
      pending?.next();
    } catch (error) {
      setReview(false);
      setPending(null);
      setSaveError(
        error instanceof Error ? error.message : 'Save failed. The draft is still available.'
      );
    } finally {
      setSaving(false);
    }
  };
  const requestSave = () => {
    if (draft?.scope === 'personal') void save();
    else setReview(true);
  };
  const navigate = (next: () => void, onDiscard = next) => {
    if (dirty) setPending({ next, onDiscard });
    else {
      discard();
      next();
    }
  };
  const go = (next: Sheet, filter = '') => {
    document.getElementById('app-content')?.scrollTo?.({ top: 0 });
    setQuery(filter);
    setSheet(next);
    setNotice('');
    window.history.replaceState(window.history.state, '', '/settings/configuration?sheet=' + next);
  };
  const switchPack = (id: string) => {
    const select = (source: Personal) => {
      setScope('personal');
      setIgnoreMine(false);
      setDraft({
        origin: config.profileId,
        book,
        personal: { ...source, packId: id },
        scope: 'personal'
      });
    };
    navigate(
      () => select(personal),
      () => select(config.personal)
    );
  };
  const common = {
    book,
    personal,
    values,
    scope: activeScope,
    layer,
    set: setChanges,
    updatePersonal,
    go: (target: string, filter?: string) => go(target as Sheet, filter),
    filter: query
  };
  const shared = dirty
    ? draft?.scope !== 'personal'
    : activeScope !== 'personal' || sheet === 'packs';
  if (config.loading && !dirty)
    return (
      <div className="configuration-editor" aria-busy="true">
        Loading configuration…
      </div>
    );
  return (
    <AppLayout title="Configuration" back={{ to: '/settings', label: 'Settings' }}>
      <div
        className="configuration-editor"
        data-testid="configuration-editor"
        data-configuration-dirty={dirty}
      >
        <header className="configuration-toolbar">
          <h1>
            <SlidersHorizontal size={18} aria-hidden="true" />
            Configuration
          </h1>
          <select
            className="configuration-sheet-select"
            aria-label="Configuration sheet"
            value={sheet}
            onChange={(e) => go(e.target.value as Sheet)}
          >
            {sheets.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <div className="configuration-toolbar-actions">
            <label>
              Pack{' '}
              <select
                aria-label="Configuration pack"
                disabled={saving || foreign}
                value={packId}
                onChange={(e) => switchPack(e.target.value)}
              >
                <option value="base">Shared defaults</option>
                {missingPack && <option value={packId}>{packId} (missing or archived)</option>}
                {book.packs
                  .filter((p) => !p.archived)
                  .map((p) => (
                    <option value={p.id} key={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Editing{' '}
              <select
                aria-label="Configuration scope"
                disabled={saving || foreign}
                value={activeScope}
                onChange={(e) => {
                  const next = e.target.value as Scope;
                  navigate(() => {
                    setScope(next);
                    setIgnoreMine(false);
                  });
                }}
              >
                <option value="personal">My overrides</option>
                <option value="pack" disabled={!selectedPack}>
                  This shared pack
                </option>
                <option value="base">Shared defaults</option>
              </select>
            </label>
          </div>
          <button
            className="configuration-preview"
            aria-pressed={ignoreMine}
            aria-label="Preview without my overrides"
            title={ignoreMine ? 'Show my overrides' : 'Preview without my overrides'}
            onClick={() => setIgnoreMine(!ignoreMine)}
          >
            {ignoreMine ? <EyeOff size={17} /> : <Eye size={17} />}
            <span>{ignoreMine ? 'Overrides hidden' : 'Preview pack'}</span>
          </button>
        </header>
        {ignoreMine && (
          <p className="configuration-notice">
            Previewing without your overrides.{' '}
            <button onClick={() => setIgnoreMine(false)}>Show overrides</button>
          </p>
        )}
        {shared && (
          <div className="configuration-review" role="status">
            Shared changes apply to other profiles after review.
          </div>
        )}
        {missingPack && (
          <p role="status">Requested pack “{packId}” is unavailable. Shared defaults apply.</p>
        )}
        {notice && <p role="status">{notice}</p>}
        {(saveError || config.error) && (
          <div className="configuration-review" role="alert">
            <p>{saveError || config.error}</p>
            <button
              onClick={() =>
                navigate(() => {
                  setSaveError('');
                  config.reload();
                })
              }
            >
              Reload latest
            </button>
          </div>
        )}
        <div className="configuration-layout">
          <aside className="configuration-directory">
            <nav aria-label="Configuration sheets">
              {sheets.map((item) => {
                const Icon = sheetIcons[item.id];
                return (
                  <button
                    key={item.id}
                    aria-current={sheet === item.id ? 'page' : undefined}
                    title={item.hint}
                    onClick={() => go(item.id)}
                  >
                    <Icon size={16} aria-hidden="true" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
          <div className="configuration-main">
            <fieldset disabled={foreign || saving || config.loading} className="min-w-0">
              {sheet === 'overview' ? (
                <Overview
                  values={values}
                  changed={changed}
                  go={go}
                  count={Object.keys(personal.values).length}
                  reset={() => updatePersonal({ ...personal, values: {} })}
                  onPuppyWordingChange={
                    activeScope === 'personal' && !ignoreMine && config.profileId
                      ? (original) => setChanges({ puppyTalk: original ? 'false' : 'true' })
                      : undefined
                  }
                />
              ) : sheet === 'appearance' ? (
                <Appearance {...common} preview={ignoreMine} />
              ) : sheet === 'factions' ? (
                <FactionSymbols {...common} />
              ) : sheet === 'symbols' || sheet === 'usage' ? (
                <Symbols key={sheet + query} sheet={sheet} {...common} />
              ) : sheet === 'units' || sheet === 'images' ? (
                <Units
                  sheet={sheet}
                  key={sheet + query}
                  values={values}
                  layer={layer}
                  set={setChanges}
                  filter={query}
                />
              ) : sheet === 'packs' ? (
                <PackSheet
                  book={book}
                  selectedPack={packId}
                  setBook={updateBook}
                  go={(target) => {
                    setScope('pack');
                    go(target);
                  }}
                />
              ) : (
                <Transfer {...common} sheet={sheet} updateBook={updateBook} />
              )}
            </fieldset>
          </div>
        </div>
        {(dirty || history.length > 0) && (
          <div className="configuration-draft" role="group" aria-label="Draft actions">
            <button
              aria-label="Undo"
              title="Undo"
              disabled={!history.length || foreign || saving}
              onClick={() => {
                setDraft(history.at(-1) ?? null);
                setHistory((items) => items.slice(0, -1));
                setSaveError('');
              }}
            >
              <Undo2 size={16} />
              <span>Undo</span>
            </button>
            <button
              aria-label="Discard draft"
              title="Discard draft"
              onClick={discard}
              disabled={saving}
            >
              <X size={16} />
              <span>Discard draft</span>
            </button>
            <button onClick={() => go('overview')}>Review ({changed.length})</button>
            <button
              className="configuration-primary"
              disabled={!dirty || saving || config.loading || foreign}
              onClick={requestSave}
            >
              <Check size={16} />
              Save changes
            </button>
          </div>
        )}
        {((foreign && !dismissed) || pending) && !review && (
          <div className="configuration-dialog-backdrop">
            <div
              className="configuration-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="draft-title"
            >
              <h2 id="draft-title">
                {foreign ? 'Draft belongs to another profile' : 'Unsaved changes'}
              </h2>
              <p>
                {foreign
                  ? 'Return to the original profile to continue. This draft cannot be saved to your new profile.'
                  : 'Save this draft, discard it, or stay here to continue editing.'}
              </p>
              <div className="configuration-dialog-actions">
                <button
                  onClick={() => {
                    setPending(null);
                    setDismissed(true);
                  }}
                >
                  Stay
                </button>
                <button
                  onClick={() => {
                    discard();
                    pending?.onDiscard();
                  }}
                >
                  Discard
                </button>
                <button
                  onClick={() => {
                    if (foreign) {
                      setDismissed(true);
                      setSaveError(
                        'Your draft was kept locally and was not saved to the new profile.'
                      );
                    } else requestSave();
                  }}
                >
                  Save and continue
                </button>
              </div>
            </div>
          </div>
        )}
        {review && !foreign && (
          <div className="configuration-dialog-backdrop">
            <div
              className="configuration-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="publish-title"
            >
              <h2 id="publish-title">Review shared changes</h2>
              <p>These changes affect other Depot users.</p>
              <ReviewRows changes={changed} />
              <div className="configuration-dialog-actions">
                <button
                  disabled={saving}
                  onClick={() => {
                    setReview(false);
                    setPending(null);
                  }}
                >
                  Keep editing
                </button>
                <button
                  className="configuration-primary"
                  disabled={saving}
                  onClick={() => void save()}
                >
                  Publish reviewed changes
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
