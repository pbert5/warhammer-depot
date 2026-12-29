import { orkLevel, orkSound } from './ork-sound';
import { useLayoutEffect, useState } from 'react';
import { FlaskConical, Cog, Palette, PawPrint, Shield, Sparkles, Terminal } from 'lucide-react';
import { useConfiguration } from './Provider';
import { TestSettings, TestStyle } from './TestSettings';
import { MatrixSignal } from './MatrixSignal';
import { isExtremeNyan, visualThemes, type Values, type VisualTheme } from './schema';
import { puppyLevel, puppySound } from './puppy-sound';
import { decoratePuppyText } from './puppy-text';
import './machine-god.css';
import './themes.css';
import './slaanesh.css';
import './slaanesh-court.css';
import './theme-picker.css';
import './soft-buttons.css';
import './test-fitted.css';
import './test-forms.css';

const icons = {
  material: Palette,
  'machine-god': Cog,
  matrix: Terminal,
  ork: null,
  puppygirl: PawPrint,
  neon: Sparkles,
  slaanesh: Sparkles,
  classic: Shield,
  test: FlaskConical
};

export function ThemeStyle() {
  const { values, personal } = useConfiguration();
  const { visualTheme } = values;
  const extremeNyan = visualTheme === 'Nyan' && isExtremeNyan(personal.values);
  const themedNames =
    (visualTheme === 'Transfem Puppygirl' || extremeNyan)
      && personal.values.puppyTalk !== 'false';
  const fullWording = extremeNyan || personal.values.puppyExtreme === 'true';
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.depotTheme = visualThemes[visualTheme as VisualTheme];
    return () => {
      delete root.dataset.depotTheme;
    };
  }, [visualTheme]);
  useLayoutEffect(() => {
    if (themedNames) return decoratePuppyText(document.body, fullWording);
  }, [themedNames, fullWording]);
  if (visualTheme === 'Test') return <TestStyle values={personal.values} />;
  return visualTheme === 'Matrix' ? <MatrixSignal /> : null;
}

export function VisualThemePicker() {
  const { values, loading, profileId, personal, savePersonal } = useConfiguration();
  const [saving, setSaving] = useState(false);

  async function choose(next: Values) {
    const { visualTheme } = next;
    if (saving) return;
    if (visualTheme === 'Transfem Puppygirl' && personal.values.puppyExtreme === 'true')
      puppySound('click', puppyLevel(profileId));
    if (visualTheme === 'WAAAGH!' && personal.values.orkExtreme === 'true')
      orkSound(personal.values.orkFinish === 'rust' ? 'clank' : 'horn', orkLevel(profileId));
    setSaving(true);
    try {
      await savePersonal({ ...personal, values: next });
    } catch {
      // ConfigurationLink displays the provider error. Keep the last saved choice checked.
    } finally {
      setSaving(false);
    }
  }

  return (
    <fieldset
      className="surface-card min-w-0 p-3"
      disabled={loading || !profileId}
      aria-busy={saving}
    >
      <legend className="sr-only">Visual theme</legend>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3">
        <strong>Visual theme</strong>
        <span className="text-sm text-muted" role="status">
          {loading
            ? 'Loading…'
            : !profileId
              ? 'Select a profile to save a theme.'
              : saving
                ? 'Saving…'
                : 'Saves to this profile'}
        </span>
      </div>
      <div className="theme-options">
        {Object.entries(visualThemes).map(([name, id]) => {
          const Icon = icons[id];
          return (
            <label key={id}>
              <span className="theme-sample" data-sample={id} aria-hidden="true">
                {Icon && <Icon size={24} strokeWidth={2.3} />}
              </span>
              <span>{name}</span>
              <input
                type="radio"
                name="visualTheme"
                value={name}
                checked={values.visualTheme === name}
                onChange={() => void choose({ ...personal.values, visualTheme: name })}
              />
            </label>
          );
        })}
      </div>
      {values.visualTheme === 'Test' && (
        <TestSettings values={personal.values} save={(next) => void choose(next)} />
      )}
    </fieldset>
  );
}
