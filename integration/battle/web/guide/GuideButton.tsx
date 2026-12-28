import { useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, CircleHelp, RotateCcw, X } from 'lucide-react';
import type { depot } from '@depot/core';
import type { BattleUnit } from '../attacks';
import { RuleDefinitions, RuleText } from '../roster-rule-definitions';
import { ruleContentLabel, type RuleContent } from '../roster-rules-text';
import { orkRulesSource } from '../roster-rules-data';
import { guideContext, guideStorageKey, referenceSquad } from './context';
import { timingChecks } from './abilities';
import { currentStep } from './walkthrough';
import { validAnswer, type GuideContext } from './steps';
import './guide.css';

interface Answer { value: string; checks: number[] }
interface Progress { index: number; history: Answer[] }
const start: Progress = { index: 0, history: [] };

function resume(key: string, context: GuideContext): Progress {
  try {
    const state: Progress = JSON.parse(sessionStorage.getItem(key) ?? 'null');
    if (!state || !Array.isArray(state.history) || !Number.isSafeInteger(state.index) ||
        state.index < 0 || state.index > state.history.length ||
        !state.history.every(entry => typeof entry?.value === 'string' &&
          Array.isArray(entry.checks) && entry.checks.every(Number.isSafeInteger))) return start;
    // Revalidate the saved path against the current rules before resuming.
    currentStep(context, state.history.slice(0, state.index).map(entry => entry.value));
    return state;
  } catch { return start; }
}

function Content({ value }: { value: RuleContent }) {
  return <RuleText content={value} />;
}

interface PlayProps {
  context: GuideContext;
  storageKey: string;
  changeModel?: () => void;
  finish: () => void;
}

function Play({ context, storageKey, changeModel, finish }: PlayProps) {
  const [progress, setProgress] = useState(() => resume(storageKey, context));
  const heading = useRef<HTMLHeadingElement>(null);
  const { index, history } = progress;
  const step = currentStep(context, history.slice(0, index).map(entry => entry.value));
  const manual = step.phase === 'Start' && step.options?.includes('Play my turn') ? timingChecks(context) : [];
  const answer = history[index] ?? { value: '', checks: [] };
  const complete = validAnswer(step, answer.value) && step.checks?.every((_, i) => answer.checks.includes(i)) !== false;
  const titleId = useId();

  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [index]);

  function save(next: Progress) {
    setProgress(next);
    try {
      if (next === start) sessionStorage.removeItem(storageKey);
      else sessionStorage.setItem(storageKey, JSON.stringify(next));
    } catch { /* The dialog still works when browser storage is disabled. */ }
  }

  function edit(next: Answer) {
    // A changed decision invalidates everything downstream, including ticks.
    save({ index, history: [...history.slice(0, index), next] });
  }

  function advance() {
    if (step.done) {
      save(start);
      finish();
    } else if (complete) {
      save({ index: index + 1, history: history[index] ? history : [...history, answer] });
    }
  }

  return <>
    <div key={index} className="guide-body" data-testid="walkthrough-step">
      <p className="guide-phase" data-testid="walkthrough-progress">
        {step.phase} · {step.done ? 'Complete' : `Step ${index + 1}`}
      </p>
      <h3 ref={heading} id={titleId} tabIndex={-1} data-testid="walkthrough-step-title"><Content value={step.title} /></h3>
      {step.body && <div className="guide-prompt"><Content value={step.body} /></div>}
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
            onKeyDown={event => { if (event.key === 'Enter') advance(); }} />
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
      {manual.length > 0 && (
        <details className="guide-rule">
          <summary>Check rule timing · {manual.length}</summary>
          <p>These rules have no clear phase. Check when they apply before you start.</p>
          {manual.map(({ label, text }, i) => (
            <details className="guide-rule" key={i}>
              <summary>{label}</summary>
              <p><Content value={text} /></p>
            </details>
          ))}
        </details>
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
      <button type="button" className="guide-reset focus-ring-primary" onClick={() => save(start)}>
        <RotateCcw size={15} aria-hidden /> Start over
      </button>
      <button type="button" className="guide-secondary focus-ring-primary" disabled={!index && !changeModel}
        onClick={() => index ? save({ index: index - 1, history }) : changeModel?.()}>
        <ChevronLeft size={17} aria-hidden /> Back
      </button>
      <button type="button" className="guide-primary focus-ring-primary"
        disabled={!step.done && !complete} onClick={advance}>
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
  const [active, setActive] = useState<PlayProps>();
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const pickModel = !modelKey && squad.models.length > 1;
  const name = modelKey && squad.models.length > 1 ? modelKey : sheet.name;

  function select(key: string) {
    const context = guideContext(squad, key, roster);
    setActive({
      context, storageKey: guideStorageKey(scope, squad.unit.id, key, context),
      changeModel: pickModel ? () => setActive(undefined) : undefined,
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
        setActive(undefined);
        trigger.current?.focus({ preventScroll: true });
      }}>
      <div className="guide-shell">
        <header className="guide-header">
          <div>
            <p>40K · 11th edition{!roster && ' · Starting equipment'}</p>
            <h2 id={titleId}>Walkthrough for {active?.context.name ?? name}</h2>
          </div>
          <button type="button" className="guide-close focus-ring-primary" aria-label="Close walkthrough"
            onClick={() => dialog.current?.close()}><X size={20} aria-hidden /></button>
        </header>
        {active ? <RuleDefinitions><Play {...active} /></RuleDefinitions> :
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
