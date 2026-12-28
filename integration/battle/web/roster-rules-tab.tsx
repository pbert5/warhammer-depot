import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { UnitViewSwitch, useUnitView } from '@/unit-art/unit-view';
import { useGridSettings } from '@/unit-art/grid-settings';
import type { depot } from '@depot/core';
import { Link } from '@/lib/navigation';
import { RuleDefinitions, RuleText } from './roster-rule-definitions';
import {
  battleSetup,
  coreRulesSource,
  orkLeadersSource,
  orkPhaseTips,
  orkRileUpUnits,
  orkRulesSource,
  turnPhases,
  waaagh,
  type RuleChoice
} from './roster-rules-data';
import { prose, ruleContentLabel, term } from './roster-rules-text';
import { useProfileContext } from '@/contexts/profile/context';
import { rosterUnitLabel } from '@depot/core/utils/roster';
import { GuideButton } from './guide/GuideButton';
import { savedBattleUnit } from './battle';

const card = '@container min-w-0 [overflow-wrap:anywhere] space-y-3 rounded-lg border border-border-subtle bg-surface-card p-3 sm:p-4';
const sectionTitle = 'scroll-mt-20 text-lg font-semibold';
const referenceLink = 'text-accent underline underline-offset-2 focus-ring-primary';

function RuleChoices({ choices }: { choices: readonly RuleChoice[] }) {
  return (
    <dl className="divide-y divide-border-subtle text-sm leading-relaxed">
      {choices.map(({ label, text }) => (
        <div key={ruleContentLabel(label)} className="grid gap-x-4 py-2 first:pt-0 last:pb-0 @lg:grid-cols-[10rem_minmax(0,1fr)]">
          <dt className="min-w-0 font-semibold"><RuleText content={label} /></dt>
          <dd className="min-w-0"><RuleText content={text} /></dd>
        </div>
      ))}
    </dl>
  );
}

function OrkRules({ units }: { units: depot.RosterUnit[] }) {
  const unitsWithTips = new Map<string, depot.Datasheet>();
  for (const { datasheet } of units) {
    if (Object.hasOwn(orkRileUpUnits, datasheet.slug)) unitsWithTips.set(datasheet.slug, datasheet);
  }

  return (
    <section className={`${card} border-l-2 border-l-border-accent`} aria-labelledby="rules-waaagh">
      <h3 id="rules-waaagh" tabIndex={-1} className={sectionTitle}>
        <RuleText content={prose`${term('waaagh')} and getting ${term('riled-up', 'riled up')}`} />
      </h3>
      <p className="text-sm leading-relaxed"><RuleText content={waaagh.intro} /></p>
      <RuleChoices choices={waaagh.choices} />
      <p className="rounded-md bg-surface-muted px-3 py-2 text-sm leading-relaxed">
        <strong className="block">At the table</strong>
        <RuleText content={waaagh.example} />
      </p>
      {unitsWithTips.size > 0 && (
        <section className="space-y-2 border-t border-border-subtle pt-3" aria-labelledby="rules-ork-units">
          <h4 id="rules-ork-units" className="font-semibold">
            <RuleText content={prose`Ways to ${term('riled-up', 'rile up')} units in this roster`} />
          </h4>
          {Array.from(unitsWithTips, ([slug, datasheet]) => (
            <div key={slug} className="space-y-1">
              <h5 className="text-sm font-semibold">
                <Link to={`/faction/orks/datasheet/${slug}`} className={referenceLink}>
                  {datasheet.name}
                </Link>
              </h5>
              <RuleChoices choices={orkRileUpUnits[slug]} />
            </div>
          ))}
        </section>
      )}
    </section>
  );
}

export function RosterRulesTab({ roster }: { roster: depot.Roster }) {
  return (
    <RuleDefinitions>
      <RulesGuide roster={roster} />
    </RuleDefinitions>
  );
}

function RulesGuide({ roster }: { roster: depot.Roster }) {
  // The battle tab's ?view=quick link stays intact while browsing this guide.
  const { view } = useUnitView();
  const quick = view === 'quick';
  const { details, columns } = useGridSettings(view === 'grid' ? 'cards' : view);
  const { hash } = useLocation();
  const [topic, setTopic] = useState(hash.replace(/^#rules-/, ''));
  const isOrks = roster.factionId === 'ORK';
  const { profileId } = useProfileContext();
  const [walkthroughUnit, setWalkthroughUnit] = useState(roster.units[0]?.id ?? '');
  const battleStorageKey = `depot:battle:${profileId}:${roster.id}`;
  const selectedUnit = roster.units.find(unit => unit.id === walkthroughUnit) ?? roster.units[0];
  const sections = [
    ...(isOrks ? [{ id: 'waaagh', title: 'Waaagh!' }] : []),
    { id: 'setup', title: 'Setup' },
    ...turnPhases
  ];
  const current = sections.find(section => section.id === topic) ?? sections[0];
  const phases = quick ? turnPhases.filter(phase => phase.id === current.id) : turnPhases;
  const sources = isOrks ? [coreRulesSource, orkRulesSource, orkLeadersSource] : [coreRulesSource];

  return (
    <section className="min-w-0 max-w-4xl space-y-4" aria-labelledby="roster-rules-title" data-testid="roster-rules-tab">
      <header>
        <p className="text-sm text-muted">Warhammer 40,000 · 11th edition</p>
        <h2 id="roster-rules-title" className="text-2xl font-semibold">
          {isOrks ? 'Playing Orks' : 'Turn walkthrough'}
        </h2>
        <p className="mt-1 text-sm text-muted">Select any underlined term to see its rule.</p>
        {selectedUnit && (
          <div className="mt-3 flex flex-wrap items-center gap-2" data-testid="rules-walkthrough-entry">
            {roster.units.length > 1 && (
              <label className="text-sm text-muted">
                Unit
                <select className="ml-2 max-w-[min(70vw,22rem)] min-h-11 rounded-md border border-border-subtle bg-surface-card px-2 text-sm text-foreground focus-ring-primary"
                  aria-label="Unit walkthrough" value={selectedUnit.id} onChange={event => setWalkthroughUnit(event.target.value)}>
                  {roster.units.map(unit => <option key={unit.id} value={unit.id}>{rosterUnitLabel(roster.units, unit.id)}</option>)}
                </select>
              </label>
            )}
            <GuideButton
              squad={savedBattleUnit(battleStorageKey, selectedUnit)}
              roster={roster}
              key={selectedUnit.id} scope={battleStorageKey}
            />
            <span className="text-sm font-medium">Walk through this unit</span>
          </div>
        )}
      </header>
      <UnitViewSwitch selector={quick ? '.rules-topics' : '#rules-phase-grid'} features={['details']} />
      {quick ? (
        <nav aria-label="Rules sections" className="rules-topics quick-tiles">
          {sections.map(({ id, title }) => (
            <button key={id} type="button" className="quick-unit focus-ring-primary"
              aria-pressed={current.id === id} onClick={() => setTopic(id)}>
              {title}
              {details && <small className="text-muted">
                {(turnPhases.find(phase => phase.id === id)?.choices ?? (id === 'setup' ? battleSetup : waaagh.choices)).length} choices
              </small>}
            </button>
          ))}
        </nav>
      ) : (
      <nav aria-label="Rules sections" className="flex flex-wrap gap-2">
        {sections.map(({ id, title }) => (
          <a
            key={id}
            href={`#rules-${id}`}
            className="inline-flex min-h-11 items-center rounded-md border border-border-subtle bg-surface-card px-3 text-sm font-medium hover:border-border-accent hover:text-accent focus-ring-primary"
          >
            {title}
          </a>
        ))}
      </nav>
      )}
      {isOrks && (!quick || current.id === 'waaagh') && <OrkRules units={roster.units} />}
      {(!quick || current.id === 'setup') && <section className={card} aria-labelledby="rules-setup">
        <h3 id="rules-setup" tabIndex={-1} className={sectionTitle}>Setup and scoring</h3>
        <RuleChoices choices={battleSetup} />
      </section>}
      {phases.length > 0 && <section className="space-y-3" aria-labelledby="rules-turn-sequence">
        <h3 id="rules-turn-sequence" className="text-lg font-semibold">Turn sequence</h3>
        <ol id="rules-phase-grid" role="list" className={view === 'grid' ? 'grid gap-3' : 'space-y-3'}
          style={view === 'grid' ? {
            gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${columns
              ? `max(15rem, calc((100% + .75rem) / ${columns} - .75rem))` : '20rem'}), 1fr))`
          } : undefined}>
          {phases.map(({ id, title, summary, choices }) => (
            <li key={id} className={card}>
              <h4 id={`rules-${id}`} tabIndex={-1} className={sectionTitle}>
                <RuleText content={term(`${id}-phase`, `${title} phase`)} />
              </h4>
              {(quick || details) && <p className="text-sm leading-relaxed"><RuleText content={summary} /></p>}
              {isOrks && (
                <p className="rounded-md border-l-2 border-border-accent bg-surface-muted px-3 py-2 text-sm leading-relaxed">
                  <strong className="block">For Orks</strong>
                  <RuleText content={orkPhaseTips[id]} />
                </p>
              )}
              <RuleChoices choices={choices} />
            </li>
          ))}
        </ol>
      </section>}
      <footer className="space-y-2 text-sm text-muted">
        <p>Faction guides for the other armies are still to come.</p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2" aria-label="Rules sources" role="list">
          {sources.map(({ label, href }) => (
            <li key={href}><a href={href} className={referenceLink}>{label}</a></li>
          ))}
        </ul>
      </footer>
    </section>
  );
}
