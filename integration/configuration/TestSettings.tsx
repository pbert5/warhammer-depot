import { lazy, Suspense, useLayoutEffect, useState } from 'react';
import { Check, Layers, RotateCcw } from 'lucide-react';
import { Button, Sheet, ToggleSwitch } from '@/components/ui';
import { getPopupAnchor, type PopupAnchor } from '@/components/ui/drawer/popup-anchor';
import { InlineKeywordText } from '@/keyword-help/InlineKeywordText';
import { getWeaponRule } from '@/components/shared/wargear-table/weapon-rules';
import { loaderLabels, TestLoader } from './TestLoader';
import { testChoices, type Values } from './schema';
import { testOptions, type TestOptions } from './test-options';
import './test-theme.css';
import './test-controls.css';

const TestComponentPreview = lazy(() => import('./TestComponentPreview'));

const effects = [
  [
    'testExpand',
    'Datasheet sections',
    'Switch between wargear and unit rules without losing your place.'
  ],
  [
    'testPanels',
    'Raised sheets',
    'Give detail panels a distinct header and dim the page behind them.'
  ],
  [
    'testKeywords',
    'Quick definitions',
    'Highlight inline terms and frame their pop-ups with an accent stripe.'
  ],
  ['testFacets', 'Faceted cards', 'Add a dotted, two-tone corner to catalogue cards.'],
  ['testPortraits', 'Lifted miniatures', 'Raise photos on hover or keyboard focus.'],
  ['testLabels', 'Floating labels', 'Float search and model details labels while typing.'],
  ['testGlass', 'Glass selectors', 'Highlight the selected visual theme.'],
  ['testPills', 'Colour filters', 'Mark active library filters with colour and a tick.'],
  ['testChecks', 'Glowing checkboxes', 'Light up checked items in filters and forms.']
] as const;

export function TestStyle({ values }: { values: Values }) {
  useLayoutEffect(() => {
    const { dataset } = document.documentElement;
    const options = testOptions(values);
    dataset.testFinish = options.testFinish;
    dataset.testDepth = options.testDepth;
    dataset.testTint = options.testTint;
    dataset.testSwitch = options.testSwitch;
    dataset.testButton = options.testButton;
    dataset.testEffects = effects
      .filter(([key]) => options[key] === 'true')
      .map(([key]) => key.slice(4).toLowerCase())
      .join(' ');
    return () => {
      delete dataset.testFinish;
      delete dataset.testDepth;
      delete dataset.testTint;
      delete dataset.testSwitch;
      delete dataset.testButton;
      delete dataset.testEffects;
    };
  }, [values]);
  return null;
}

const switchLabels = {
  default: 'Standard',
  soft: 'Soft',
  pearl: 'Pearl',
  grip: 'Dimpled',
  rocker: 'Power rocker',
  signal: 'Signal',
  sky: 'Day and night'
};
const buttonLabels = { default: 'Standard', pill: 'Soft pill', aurora: 'Aurora', leaf: 'Sprouting leaves' };
const keywords = ['Lethal Hits', 'Sustained Hits 1'];
const controlSwitches = Object.entries(switchLabels) as [keyof typeof switchLabels, string][];
const controlButtons = Object.entries(buttonLabels) as [keyof typeof buttonLabels, string][];

function RulePreview() {
  const [anchor, setAnchor] = useState<PopupAnchor>();
  return (
    <div className="test-preview">
      <div className="test-caption">
        <Layers size={15} aria-hidden /> Live preview · 40K
      </div>
      <div className="test-example surface-card">
        <strong>Weapon abilities</strong>
        <div className="flex flex-wrap gap-2">
          {keywords.map((keyword) => (
            <InlineKeywordText key={keyword} plain html={keyword} />
          ))}
        </div>
        <div>
          <Button
            type="button"
            aria-haspopup="dialog"
            onClick={(event) => setAnchor(getPopupAnchor(event))}
          >
            Compare rules
          </Button>
        </div>
      </div>
      <Sheet
        title="Weapon abilities"
        subtitle="40K · 11th edition · Core Rules 24"
        open={!!anchor}
        anchor={anchor}
        onClose={() => setAnchor(undefined)}
        data-testid="test-rule-sheet"
      >
        <div className="grid gap-4 text-sm">
          {keywords.map((keyword) => (
            <div key={keyword}>
              <InlineKeywordText className="font-bold" plain html={keyword} />
              <p>{getWeaponRule(keyword)?.description}</p>
            </div>
          ))}
        </div>
      </Sheet>
    </div>
  );
}

type Props = {
  values: Values;
  save: (values: Values) => void;
};

export function TestSettings({ values, save }: Props) {
  const options = testOptions(values);
  const [draftDepth, setDraftDepth] = useState<string>();
  const [componentsOpen, setComponentsOpen] = useState(false);
  const depth = draftDepth ?? options.testDepth;
  function change(key: keyof TestOptions, value: string) {
    save({ ...values, [key]: value });
  }
  function reset() {
    const next = { ...values };
    for (const key of Object.keys(testChoices)) delete next[key];
    setDraftDepth(undefined);
    save(next);
  }
  function commitDepth(value: string) {
    setDraftDepth(undefined);
    if (value !== options.testDepth) change('testDepth', value);
  }

  return (
    <div className="test-settings" data-testid="test-settings">
      <div className="test-heading">
        <h2>Test theme</h2>
        <button className="test-reset" type="button" onClick={reset}>
          <RotateCcw size={14} aria-hidden /> Reset effects
        </button>
      </div>
      <div className="test-studio">
        <div className="grid min-w-0 content-start gap-4">
          <fieldset>
            <legend className="test-caption">Finish</legend>
            <div className="test-finishes">
              {testChoices.testFinish.map((finish) => (
                <label key={finish}>
                  <input
                    type="radio"
                    name="testFinish"
                    value={finish}
                    checked={options.testFinish === finish}
                    onChange={() => change('testFinish', finish)}
                  />
                  <span aria-hidden="true" className={'test-disc test-disc-' + finish} />
                  {finish === 'soft' ? 'Soft' : 'Flat'}
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="test-caption">Accent · {options.testTint}</legend>
            <div className="test-tints">
              {testChoices.testTint.map((tint) => (
                <label key={tint} data-test-tint={tint}>
                  <input
                    type="radio"
                    name="testTint"
                    value={tint}
                    aria-label={tint}
                    checked={options.testTint === tint}
                    onChange={() => change('testTint', tint)}
                  />
                  {options.testTint === tint && <Check aria-hidden size={18} strokeWidth={3} />}
                </label>
              ))}
            </div>
          </fieldset>
          {options.testFinish === 'soft' && (
            <label className="test-depth">
              <span className="test-caption">
                Shadow depth <span>{depth} / 5</span>
              </span>
              <input
                type="range"
                min="1"
                max="5"
                step="1"
                value={depth}
                aria-label="Shadow depth"
                onChange={(event) => setDraftDepth(event.currentTarget.value)}
                onPointerUp={(event) => commitDepth(event.currentTarget.value)}
                onKeyUp={(event) => commitDepth(event.currentTarget.value)}
                onBlur={(event) => {
                  if (draftDepth) commitDepth(event.currentTarget.value);
                }}
                onPointerCancel={() => setDraftDepth(undefined)}
              />
            </label>
          )}
        </div>
        <div data-test-depth={depth}>
          <RulePreview />
        </div>
      </div>
      <details
        className="test-group"
        data-testid="test-component-preview"
        onToggle={(event) => setComponentsOpen(event.currentTarget.open)}
      >
        <summary>Browse UI components</summary>
        {componentsOpen && (
          <div className="test-preview mb-4 min-w-0" data-test-depth={depth}>
            <Suspense
              fallback={<p role="status" className="text-sm text-muted">Loading components…</p>}
            >
              <TestComponentPreview />
            </Suspense>
          </div>
        )}
      </details>
      <details className="test-group" open>
        <summary>Cards and pop-ups</summary>
        <div className="test-effects">{effects.slice(0, 5).map(renderSwitch)}</div>
      </details>
      <details className="test-group" open>
        <summary>Controls and loading</summary>
        <div className="test-control-groups">
          <fieldset className="test-control-group">
            <legend className="test-caption">Switches</legend>
            <div className="test-control-choices">
              {controlSwitches.map(([value, label]) => (
                <label key={value} className="test-control-choice">
                  <input aria-label={`${label} switch`} type="radio" name="testSwitch" value={value} checked={options.testSwitch === value} onChange={() => change('testSwitch', value)} />
                  <span className="test-control-name">{label}</span>
                  <span data-test-preview-switch={value} className="test-control-preview">
                    <span className="depot-switch-track relative inline-flex h-6 w-11 flex-shrink-0 rounded-full border-2 border-transparent" aria-hidden="true">
                      <span className="pointer-events-none inline-block h-5 w-5 rounded-full" />
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="test-control-group">
            <legend className="test-caption">Primary buttons</legend>
            <div className="test-control-choices">
              {controlButtons.map(([value, label]) => (
                <label key={value} className="test-control-choice">
                  <input aria-label={`${label} button`} type="radio" name="testButton" value={value} checked={options.testButton === value} onChange={() => change('testButton', value)} />
                  <span data-test-preview-button={value} className="test-control-preview">
                    <span data-depot-button="default" className="inline-flex min-h-11 items-center justify-center rounded-sm border px-3.5 text-[13px] font-bold" aria-hidden="true">{label}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <fieldset className="test-control-group">
            <legend className="test-caption">Loading indicators</legend>
            <div className="test-control-choices test-loader-choices">
              {Object.entries(loaderLabels).map(([value, label]) => (
                <label key={value} className="test-control-choice">
                  <input aria-label={`${label} loader`} type="radio" name="testLoader" value={value} checked={options.testLoader === value} onChange={() => change('testLoader', value)} />
                  <span className="test-control-name">{label}</span>
                  <TestLoader variant={value as keyof typeof loaderLabels} className="h-8 w-12 text-accent" />
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="test-effects">{effects.slice(5).map(renderSwitch)}</div>
      </details>
    </div>
  );

  function renderSwitch([key, label, description]: (typeof effects)[number]) {
    return (
      <div key={key} className="test-effect">
        <div>
          <strong>{label}</strong>
          <p>{description}</p>
        </div>
        <ToggleSwitch
          label=""
          ariaLabel={label}
          enabled={options[key] === 'true'}
          onChange={(value) => change(key, String(value))}
        />
      </div>
    );
  }
}
