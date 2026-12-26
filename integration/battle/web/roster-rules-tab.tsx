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

const card = 'min-w-0 space-y-3 rounded-lg border border-border-subtle bg-surface-card p-3 sm:p-4';
const sectionTitle = 'scroll-mt-20 text-lg font-semibold';
const referenceLink = 'text-accent underline underline-offset-2 focus-ring-primary';

function RuleChoices({ choices }: { choices: readonly RuleChoice[] }) {
  return (
    <dl className="divide-y divide-border-subtle text-sm leading-relaxed">
      {choices.map(({ label, text }) => (
        <div key={ruleContentLabel(label)} className="grid gap-x-4 py-2 first:pt-0 last:pb-0 sm:grid-cols-[10rem_minmax(0,1fr)]">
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
  const isOrks = roster.factionId === 'ORK';
  const sections = [
    ...(isOrks ? [{ id: 'waaagh', title: 'Waaagh!' }] : []),
    { id: 'setup', title: 'Setup' },
    ...turnPhases
  ];
  const sources = isOrks ? [coreRulesSource, orkRulesSource, orkLeadersSource] : [coreRulesSource];

  return (
    <section className="min-w-0 max-w-4xl space-y-4" aria-labelledby="roster-rules-title" data-testid="roster-rules-tab">
      <header>
        <p className="text-sm text-muted">Warhammer 40,000 · 11th edition</p>
        <h2 id="roster-rules-title" className="text-2xl font-semibold">
          {isOrks ? 'Playing Orks' : 'Turn walkthrough'}
        </h2>
        <p className="mt-1 text-sm text-muted">Select any underlined term to see its rule.</p>
      </header>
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
      {isOrks && <OrkRules units={roster.units} />}
      <section className={card} aria-labelledby="rules-setup">
        <h3 id="rules-setup" tabIndex={-1} className={sectionTitle}>Setup and scoring</h3>
        <RuleChoices choices={battleSetup} />
      </section>
      <section className="space-y-3" aria-labelledby="rules-turn-sequence">
        <h3 id="rules-turn-sequence" className="text-lg font-semibold">Turn sequence</h3>
        <ol className="space-y-3" role="list">
          {turnPhases.map(({ id, title, summary, choices }) => (
            <li key={id} className={card}>
              <h4 id={`rules-${id}`} tabIndex={-1} className={sectionTitle}>
                <RuleText content={term(`${id}-phase`, `${title} phase`)} />
              </h4>
              <p className="text-sm leading-relaxed"><RuleText content={summary} /></p>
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
      </section>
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
