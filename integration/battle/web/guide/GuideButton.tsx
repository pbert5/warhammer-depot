import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleHelp, ListTree, RotateCcw, X } from 'lucide-react';
import type { depot } from '@depot/core';
import type { BattleUnit } from '../attacks';
import { RuleDefinitions, RuleText } from '../roster-rule-definitions';
import { ruleContentLabel, type RuleContent } from '../roster-rules-text';
import { orkRulesSource } from '../roster-rules-data';
import { guideContext, guideStorageKey, referenceSquad } from './context';
import { Outline } from './Outline';
import { currentStep, type Entry } from './walkthrough';
import { advance, complete, emptyAnswer, emptyRun, readProgress, revise, writeProgress, type Answer, type Progress, type Run } from './progress';
import type { GuideContext } from './steps';
import './guide.css';

function Content({ value }: { value: RuleContent }) {
  return <RuleText content={value} />;
}

type GuideView = Entry | 'confirm-loss';

interface ActiveModel {
  context: GuideContext;
  storageKey: string;
  changeModel?: () => void;
  chooseProfile?: (name: string) => void;
  finish: () => void;
}

interface PlayProps extends ActiveModel {
  view?: GuideView;
  navigate: (view?: GuideView) => void;
}

function Play({ context, storageKey, changeModel, finish, view, navigate }: PlayProps) {
  const [progress, setProgress] = useState(() => readProgress(context, storageKey));
  const [expanded, setExpanded] = useState<Set<Entry>>();
  const entry = view === 'confirm-loss' ? undefined : view;
  const heading = useRef<HTMLHeadingElement>(null);
  const run = entry ? progress.runs[entry] ?? emptyRun : emptyRun;
  const { index, history } = run;
  const titleId = useId();

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [view, index]);

  function save(next: Progress) {
    setProgress(next);
    writeProgress(storageKey, next);
  }

  function jump(id: Entry, position?: number) {
    const previous = progress.runs[id] ?? emptyRun;
    navigate(id);
    save({ last: id, runs: { ...progress.runs, [id]: { ...previous, index: position ?? previous.index } } });
  }

  function reset() {
    save({ runs: {} });
    setExpanded(undefined);
    navigate();
  }

  if (view === 'confirm-loss') return <div className="guide-body">
    <h3 ref={heading} tabIndex={-1}>Was this model destroyed?</h3>
    <p className="guide-prompt">
      <Content value={context.reference ? 'Confirm the model was destroyed on the table before resolving its effects.' :
        'The tracker still shows this model in play. Continue only if it was destroyed on the table.'} />
    </p>
    <div className="guide-list">
      <button type="button" className="focus-ring-primary" onClick={() => jump('destroyed')}>
        Yes, resolve destruction <ChevronRight size={17} aria-hidden />
      </button>
      <button type="button" className="focus-ring-primary" onClick={() => navigate()}>
        <ChevronLeft size={17} aria-hidden /> Back to contents
      </button>
    </div>
  </div>;

  if (!entry) return <Outline context={context} progress={progress} reset={reset} changeModel={changeModel}
    expanded={expanded} setExpanded={setExpanded}
    jump={(id, position) => {
      if (id === 'destroyed' && !context.destroyed && !progress.runs.destroyed) navigate('confirm-loss');
      else jump(id, position);
    }} />;

  const step = currentStep(context, history.slice(0, index).map(item => item.value), entry);
  const answer = history[index] ?? run.draft ?? emptyAnswer;
  const ready = complete(step, answer);
  const update = (next: Run) => save({ last: entry, runs: { ...progress.runs, [entry]: next } });
  const edit = (next: Answer) => update(revise(run, next));
  function next() {
    if (step.done) finish();
    else if (ready) update(advance(run));
  }

  return <>
    <div key={index} className="guide-body" data-testid="walkthrough-step">
      <p className="guide-phase" data-testid="walkthrough-progress">
        {step.phase} · {step.done ? 'Complete' : `Step ${index + 1}`}
      </p>
      <h3 ref={heading} id={titleId} tabIndex={-1} data-testid="walkthrough-step-title"><Content value={step.title} /></h3>
      {step.done ? <div className="guide-prompt">
        Open Contents to review your checks or choose another section.
        <button type="button" className="guide-repeat focus-ring-primary" onClick={() => update(emptyRun)}>
          <RotateCcw size={15} aria-hidden /> Repeat section
        </button>
      </div> : step.body && <div className="guide-prompt"><Content value={step.body} /></div>}
      {step.details?.map(({ label, text }, i) => (
        <details className="guide-rule" key={i}>
          <summary>{label}</summary>
          <p><Content value={text} /></p>
        </details>
      ))}
      {step.options && (
        <fieldset className="guide-list" aria-labelledby={titleId}>
          {step.options.map((option, i) => (
            <div key={i} className="guide-choice">
              <input type="radio" name={titleId} id={titleId + i} aria-label={option} checked={answer.value === option}
                onChange={() => edit({ ...answer, value: option })} />
              <label htmlFor={titleId + i} aria-hidden="true" />
              <span><Content value={option} /></span>
            </div>
          ))}
        </fieldset>
      )}
      {step.number && (
        <label className="guide-input">
          Whole number from {step.number.min} to {step.number.max}
          <input inputMode="numeric" type="text" autoComplete="off" aria-labelledby={titleId}
            value={answer.value} onChange={event => edit({ ...answer, value: event.target.value })}
            onKeyDown={event => { if (event.key === 'Enter') next(); }} />
        </label>
      )}
      {!!step.checks?.length && (
        <fieldset className="guide-list">
          <legend>Check each item to continue</legend>
          {step.checks.map((item, i) => (
            <div key={i} className="guide-choice">
              <input type="checkbox" id={titleId + 'check' + i} aria-label={ruleContentLabel(item)} checked={answer.checks.includes(i)}
                onChange={event => edit({ ...answer, checks: event.target.checked
                  ? [...answer.checks, i] : answer.checks.filter(position => position !== i) })} />
              <label htmlFor={titleId + 'check' + i} aria-hidden="true" />
              <span><Content value={item} /></span>
            </div>
          ))}
        </fieldset>
      )}
      <details className="guide-sources">
        <summary>Rules and sources</summary>
        <p>Check the mission, active effects and exceptions on the table. Apply those changes to the suggested rolls.</p>
        <a href="https://wahapedia.ru/wh40k11ed/the-rules/core-rules/" target="_blank" rel="noreferrer">11th edition Core Rules</a>
        {context.sheet.link?.startsWith('https://wahapedia.ru/wh40k11ed/') &&
          <a href={context.sheet.link} target="_blank" rel="noreferrer">{context.sheet.name} datasheet</a>}
        {context.ability('Super-heavy Walker') && <a href="https://www.warhammer-community.com/en-gb/articles/1hsti6ax/warhammer-40000-december-core-rules-updates-this-week/" target="_blank" rel="noreferrer">December update · Super-heavy Walker</a>}
        {context.waaagh && <a href={orkRulesSource.href} target="_blank" rel="noreferrer">{orkRulesSource.label}</a>}
      </details>
    </div>
    <footer className="guide-footer">
      <button type="button" className="guide-reset focus-ring-primary" onClick={reset}>
        <RotateCcw size={15} aria-hidden /> Start over
      </button>
      <button type="button" className="guide-secondary focus-ring-primary"
        onClick={() => index ? update({ ...run, index: index - 1 }) : navigate()}>
        <ChevronLeft size={17} aria-hidden /> Back
      </button>
      <button type="button" className="guide-primary focus-ring-primary"
        disabled={!step.done && !ready} onClick={next}>
        {step.done ? 'Finish' : 'Next'} <ChevronRight size={17} aria-hidden />
      </button>
    </footer>
  </>;
}

export interface GuideProps {
  squad: BattleUnit;
  roster?: depot.Roster;
  scope: string;
  modelKey?: string;
}

export function GuideButton({ squad, roster, scope, modelKey }: GuideProps) {
  const sheet = squad.unit.datasheet;
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [active, setActive] = useState<ActiveModel>();
  const [view, navigate] = useState<GuideView>();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const pickModel = !modelKey && squad.models.length > 1;
  const name = modelKey && squad.models.length > 1 ? modelKey : sheet.name;

  function select(key: string, profile?: string) {
    const context = guideContext(squad, key, roster, profile);
    setActive({
      context, storageKey: guideStorageKey(scope, squad.unit.id, key, context),
      changeModel: profile ? () => select(key) : pickModel ? () => setActive(undefined) : undefined,
      chooseProfile: context.withProfile ? name => select(key, name) : undefined,
      finish: () => dialog.current?.close()
    });
  }
  useLayoutEffect(() => {
    if (!open || !dialog.current) return;
    dialog.current.showModal();
    dialog.current.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  return <>
    <button type="button" ref={trigger} aria-label={`Walkthrough for ${name}`} title={`Walkthrough for ${name}`}
      aria-haspopup="dialog" className="guide-trigger focus-ring-primary" onClick={event => {
        event.stopPropagation();
        if (!pickModel) select(modelKey ?? squad.models[0]?.key ?? sheet.name);
        setOpen(true);
      }}>
      <CircleHelp size={20} aria-hidden />
    </button>
    {open && <dialog ref={dialog} className="guide-dialog" aria-labelledby={titleId}
      onClick={event => {
        event.stopPropagation();
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      onClose={event => {
        if (event.target !== event.currentTarget) return;
        setOpen(false);
        navigate(undefined);
        setActive(undefined);
        trigger.current?.focus({ preventScroll: true });
      }}>
      <div className="guide-shell">
        <header className="guide-header">
          <div>
            <p>40K · 11th edition{!roster ? ' · Starting equipment' :
              active?.context.wounds !== undefined && ` · ${active.context.wounds} ${active.context.wounds === 1 ? 'wound' : 'wounds'} remaining`}</p>
            <h2 id={titleId}>Walkthrough for {active?.context.name ?? name}</h2>
          </div>
          {view ? (
            <button type="button" className="guide-contents-link focus-ring-primary" aria-label="Walkthrough contents"
              onClick={() => navigate(undefined)}><ListTree size={19} aria-hidden /> Contents</button>
          ) : (
            <button type="button" className="guide-close focus-ring-primary" aria-label="Close walkthrough"
              onClick={() => dialog.current?.close()}><X size={20} aria-hidden /></button>
          )}
        </header>
        {active?.chooseProfile ?
          <div className="guide-body">
            <h3 tabIndex={-1} ref={node => { node?.focus({ preventScroll: true }); }}>Which profile is this miniature?</h3>
            <div className="guide-list">
              {[...new Set(sheet.models.map(model => model.name))].map(name => (
                <button key={name} type="button" onClick={() => active.chooseProfile?.(name)} className="focus-ring-primary">
                  {name}<ChevronRight size={17} aria-hidden />
                </button>
              ))}
              {active.changeModel && <button type="button" className="focus-ring-primary" onClick={active.changeModel}>Change model</button>}
            </div>
          </div> : active ? <RuleDefinitions><Play key={active.storageKey} {...active} view={view} navigate={navigate} /></RuleDefinitions> :
          <div className="guide-body">
            <h3 tabIndex={-1} ref={node => { node?.focus({ preventScroll: true }); }}>Which model is acting?</h3>
            <div className="guide-list">
              {squad.models.map(({ key }) => (
                <button key={key} type="button" onClick={() => select(key)} className="focus-ring-primary">
                  {key}{squad.dead.has(key) && ' · Destroyed'} <ChevronRight size={17} aria-hidden />
                </button>
              ))}
            </div>
          </div>}
      </div>
    </dialog>}
  </>;
}

export function DatasheetGuide({ sheet }: { sheet: depot.Datasheet }) {
  return <div className="flex items-center gap-2 text-sm font-semibold">
    <GuideButton squad={referenceSquad(sheet)} scope="datasheet" /> Play this model
  </div>;
}
