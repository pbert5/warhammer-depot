import { lazy, Suspense, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ToggleSwitch } from '@/components/ui';
import { useConfiguration } from './Provider';
import { isExtremeNyan } from './schema';

const QuietNyanSettings = lazy(() =>
  import('./neon/QuietNyan').then((module) => ({ default: module.QuietNyanSettings }))
);

export function NyanSwitch() {
  const { values, personal, profileId, savePersonal, loading } = useConfiguration();
  const [saving, setSaving] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  if (values.visualTheme !== 'Nyan') return null;
  const extreme = isExtremeNyan(personal.values);

  async function change(enabled: boolean) {
    if (!profileId) return;
    setSaving(true);
    try {
      await savePersonal({
        ...personal,
        values: { ...personal.values, neonExtreme: String(enabled) }
      });
    } catch {
      // ConfigurationLink announces save errors and keeps the last saved mode.
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <fieldset
        className="surface-card flex flex-wrap items-center gap-3 p-3"
        data-puppy-original=""
        disabled={loading || !profileId || saving}
      >
        <Sparkles className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <strong>Extreme Nyan</strong>
          <p className="text-sm text-muted">
            {extreme
              ? 'Flying pets, news and sound controls are on. Turn off for a quiet backdrop.'
              : 'Just the background, stars and font. Turn on for flying pets, news and sounds.'}
          </p>
        </div>
        <ToggleSwitch
          label=""
          ariaLabel="Extreme Nyan"
          enabled={extreme}
          onChange={change}
        />
        {!extreme && (
          <button
            type="button"
            aria-haspopup="dialog"
            className="focus-ring-primary w-full text-left text-sm font-semibold text-accent"
            onClick={() => setSettingsOpen(true)}
          >
            Nyan backgrounds
          </button>
        )}
      </fieldset>
      {settingsOpen && (
        <Suspense fallback={<p role="status">Loading Nyan background settings…</p>}>
          <QuietNyanSettings close={() => setSettingsOpen(false)} />
        </Suspense>
      )}
    </>
  );
}
