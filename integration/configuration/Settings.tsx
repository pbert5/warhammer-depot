import { ThemeStyle, VisualThemePicker } from './VisualTheme';
import { NyanSwitch } from './NyanSwitch';
import { PuppySwitch } from './PuppySwitch';
import { useSettingsContext } from '@/contexts/settings/context';
import { OrkRadio, OrkSwitch } from './OrkRadio';
import { SlaaneshArt, SlaaneshArtSettings } from './SlaaneshArt';
import { ThemeCredits } from './ThemeCredits';
import { ToggleSwitch } from '@/components/ui';
import { AssignedSymbol } from '@/unit-art/model-glyph';
import { lazy, Suspense, useEffect, useState } from 'react';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import { Link } from '@/lib/navigation';
import { offlineStorage } from '@/data/offline-storage';
import { useConfiguration } from './Provider';
import { defaults, fields, isExtremeNyan, type Values } from './schema';
import { preferences } from './preferences';
import './presentation.css';

const copiedKey = 'depot-configuration-migration-v1';
const PuppyNet = lazy(() => import('./PuppyNet').then((module) => ({ default: module.PuppyNet })));
const QuietNyan = lazy(() => import('./neon/QuietNyan').then((module) => ({ default: module.QuietNyan })));

export function Presentation() {
  const { values, personal, profileId } = useConfiguration();
  const neon = values.visualTheme === 'Nyan';
  const neonExtreme = neon && isExtremeNyan(personal.values);
  const puppyNet =
    neonExtreme || (values.visualTheme === 'Transfem Puppygirl' && personal.values.puppyExtreme === 'true');
  useEffect(() => {
    const style = document.documentElement.style;
    const variables: Values = {
      '--font-mono': values.monoFont + ', monospace',
      '--depot-gap': values.spacing + 'px',
      '--depot-weapon': values.weaponSize + 'em',
      '--depot-portrait': values.portraitSize + 'px',
      '--depot-narrow': values.narrowPortraitSize + 'px',
      '--depot-card': values.cardPortraitSize + 'px'
    };
    // The studio owns its font, scale and accent while Material 3 is selected.
    if (values.visualTheme !== 'Material 3') {
      variables['--font-sans'] = values.font + ', system-ui, sans-serif';
      variables['font-size'] = values.textScale + '%';
    }
    if (values.visualTheme !== 'Material 3' && values.visualTheme !== 'Test' && values.accent !== defaults.accent) {
      variables['--color-accent-500'] = values.accent;
      variables['--fg-accent'] = 'color-mix(in srgb, ' + values.accent + ' 68%, var(--fg))';
      variables['--line-accent'] = values.accent;
    }
    for (const [name, value] of Object.entries(variables)) style.setProperty(name, value);
    return () => {
      for (const name of Object.keys(variables)) style.removeProperty(name);
    };
  }, [values]);
  return (
    <>
      <ThemeStyle />
      <SlaaneshArt />
      {values.visualTheme === 'WAAAGH!' && personal.values.orkExtreme === 'true' && (
        <OrkRadio key={profileId} />
      )}
      {neon && !neonExtreme
        ? <Suspense fallback={null}><QuietNyan key={profileId} profileId={profileId} values={personal.values} /></Suspense>
        : puppyNet && (
          <Suspense fallback={null}>
            <PuppyNet key={`${profileId}:${values.visualTheme}`} neon={neon} />
          </Suspense>
        )}
    </>
  );
}

function BrowserPreferences() {
  const { loading, profileId, personal, values, savePersonal } = useConfiguration();
  const [legacy, setLegacy] = useState<Values>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (loading || !profileId) return;
    let current = true;
    void offlineStorage.getSettings().then((stored) => {
      if (!current) return;
      const old: Values = {};
      if (stored)
        for (const key of preferences) {
          if (stored[key] !== undefined && fields[key].options?.includes(String(stored[key]))) {
            old[key] = String(stored[key]);
          }
        }
      let offered = false;
      try {
        offered = localStorage.getItem(copiedKey) === 'done';
        const machineGod = localStorage.getItem('depot-machine-god');
        if (machineGod === 'off' || machineGod === 'on')
          old.visualTheme = machineGod === 'off' ? 'Classic Depot' : 'Machine God';
        const group = localStorage.getItem('depot-group-unit-symbols');
        if (group === 'true' || group === 'false') old.groupUnitSymbols = group;
      } catch {
        /* Storage may be disabled. Keep manual import available. */
      }
      const differences = Object.keys(old).filter((key) => values[key] !== old[key]);
      setLegacy(old);
      setSelected(differences);
      setOpen(!offered && differences.length > 0);
    });
    return () => {
      current = false;
    };
  }, [profileId, loading]);
  if (loading || !profileId || !Object.keys(legacy).length) return null;
  function close() {
    try {
      localStorage.setItem(copiedKey, 'done');
    } catch {
      /* Session only. */
    }
    setOpen(false);
  }
  async function copy() {
    setBusy(true);
    try {
      const edits = Object.fromEntries(selected.map((key) => [key, legacy[key]]));
      await savePersonal({ ...personal, values: { ...personal.values, ...edits } });
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save preferences.');
    } finally {
      setBusy(false);
    }
  }
  if (!open)
    return (
      <button
        type="button"
        className="focus-ring-primary text-left text-sm text-accent"
        onClick={() => setOpen(true)}
      >
        Review previous browser settings
      </button>
    );
  return (
    <fieldset className="surface-card flex flex-col gap-2 p-3" disabled={busy}>
      <legend className="font-semibold">Copy browser settings to this profile</legend>
      <p className="text-sm text-muted">
        Each line shows the current value followed by the previous browser value.
      </p>
      {Object.entries(legacy).map(([key, value]) => (
        <label key={key} className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={selected.includes(key)}
            onChange={(e) =>
              setSelected(e.target.checked ? [...selected, key] : selected.filter((k) => k !== key))
            }
          />
          {fields[key].label} · {values[key]} → {value}
        </label>
      ))}
      {error && <p role="alert">{error}</p>}
      <div className="flex gap-4">
        <button className="text-accent" type="button" onClick={copy} disabled={!selected.length}>
          Copy selected
        </button>
        <button type="button" onClick={close}>
          Skip
        </button>
      </div>
    </fieldset>
  );
}

export function ConfigurationLink() {
  const { settings, updateSettings } = useSettingsContext();
  const { personal, profileId, values, book, savePersonal, loading, error } = useConfiguration();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const packs = book.packs.filter((p) => !p.archived);
  const valid = personal.packId === 'base' || packs.some((p) => p.id === personal.packId);
  async function save(next: typeof personal) {
    setBusy(true);
    setMessage('');
    try {
      await savePersonal(next);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not save profile settings.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-col gap-2">
      {!loading && profileId && (
        <fieldset disabled={busy} className="surface-card flex items-center justify-between gap-3 p-3">
          <div className="text-sm">
            <span className="font-medium">Necromunda · {fields.showN23.label}</span>
            <p className="text-muted">
              Include 2023 rules, recruits and equipment alongside N26. Saved fighters and gear
              stay available either way.
            </p>
          </div>
          <ToggleSwitch
            label=""
            ariaLabel={fields.showN23.label}
            enabled={values.showN23 === 'true'}
            onChange={(enabled) => void save({
              ...personal, values: { ...personal.values, showN23: String(enabled) }
            })}
          />
        </fieldset>
      )}
      <VisualThemePicker key={`theme-${profileId}`} />
      <NyanSwitch key={`nyan-${profileId}`} />
      <PuppySwitch key={`puppy-${profileId}`} />
      <OrkSwitch key={`ork-${profileId}`} />
      <SlaaneshArtSettings />
      <ThemeCredits />
      <Link
        to="/settings/configuration"
        className="surface-card focus-ring-primary flex items-center gap-3 p-4"
      >
        <SlidersHorizontal size={24} className="text-accent" />
        <span className="flex flex-1 flex-col">
          <strong>Configuration</strong>
          <span className="text-sm text-muted">
            Appearance, symbol assignments, unit portraits and packs
          </span>
        </span>
        <ChevronRight size={18} />
      </Link>
      <label className="flex flex-wrap items-center justify-between gap-2 text-sm">
        Configuration pack
        <select
          className="input-base max-w-full"
          hidden={loading}
          disabled={busy || !profileId}
          value={valid ? personal.packId : 'base'}
          onChange={(e) => void save({ ...personal, packId: e.target.value })}
        >
          <option value="base">Shared defaults</option>
          {packs.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      {!valid && (
        <p role="status">
          Your pack is unavailable. Shared defaults apply until it returns or you choose another.
        </p>
      )}
      {(error || message) && <p role="alert">{message || error}</p>}
      {!loading && profileId && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3">
          <div className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
            <span>Color symbols</span>
            <span
              className="flex items-center gap-1.5 rounded-full bg-surface-muted px-2 py-1 text-muted"
              aria-hidden="true"
            >
              <AssignedSymbol value="glyph:bad-moons:0" size={22} />
              <AssignedSymbol value="glyph:evil-sunz:0" size={22} />
              <AssignedSymbol value="glyph:deathskullz:0" size={22} />
            </span>
          </div>
          <ToggleSwitch
            label=""
            ariaLabel="Color symbols"
            enabled={!!settings.colorSymbols}
            onChange={(enabled) => void updateSettings({ ...settings, colorSymbols: enabled })}
          />
        </div>
      )}
      {!loading && profileId && (
        <fieldset disabled={busy} className="flex items-center justify-between gap-3 border-t border-border-subtle pt-3">
          <div className="text-sm">
            <span className="font-medium">{fields.lifeBars.label}</span>
            <p className="text-muted">Show a bar and wound count instead of individual hearts.</p>
          </div>
          <ToggleSwitch
            label=""
            ariaLabel={fields.lifeBars.label}
            enabled={values.lifeBars !== 'false'}
            onChange={(enabled) => void save({
              ...personal, values: { ...personal.values, lifeBars: String(enabled) }
            })}
          />
        </fieldset>
      )}
      <BrowserPreferences key={profileId} />
    </section>
  );
}
