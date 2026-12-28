import { useLayoutEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Circle, CircleDot, ListTree, RotateCcw } from 'lucide-react';
import type { RuleTermId } from '../roster-rules-text';
import { RuleHelp, RuleText } from '../roster-rule-definitions';
import { timingChecks } from './abilities';
import { chapters, trace, type Bookmark, type Chapter, type Progress } from './progress';
import type { GuideContext } from './steps';
import type { Entry } from './walkthrough';

const help: Partial<Record<Entry, RuleTermId>> = {
  setup: 'deployment', defense: 'damage', 'battle-shock': 'battle-shock', action: 'mission-action',
  consolidate: 'consolidate', 'enemy-consolidate': 'consolidate',
  'own-Command': 'command-phase', 'enemy-Command': 'command-phase',
  'own-Movement': 'movement-phase', 'enemy-Movement': 'movement-phase',
  'own-Shooting': 'shooting-phase', 'enemy-Shooting': 'shooting-phase',
  'own-Charge': 'charge-phase', 'enemy-Charge': 'charge-phase',
  'own-Fight': 'fight-phase', 'enemy-Fight': 'fight-phase'
};

interface Props {
  context: GuideContext;
  progress: Progress;
  jump: (entry: Entry, index?: number) => void;
  reset: () => void;
  changeModel?: () => void;
}

type Status = 'Done' | 'In progress' | 'Open';

function Marker({ status }: { status: Status }) {
  const Icon = status === 'Done' ? CheckCircle2 : status === 'In progress' ? CircleDot : Circle;
  return <span className="guide-marker" data-status={status}><Icon size={16} aria-hidden /><span className="sr-only">{status}</span></span>;
}

export function Outline({ context, progress, jump, reset, changeModel }: Props) {
  const { runs, last } = progress;
  const groups = chapters(context);
  const manual = timingChecks(context);
  const steps = new Map<Entry, Bookmark[]>();
  const finished = new Set<Entry>();
  let current: Bookmark | undefined;
  for (const entry of Object.keys(runs) as Entry[]) {
    const run = runs[entry]!;
    const route = trace(context, entry, run);
    if (route.finished) finished.add(entry);
    for (const item of route.steps) {
      if (entry === last && item.index === run.index) current = item;
      const items = steps.get(item.section) ?? [];
      items.push(item);
      steps.set(item.section, items);
    }
  }

  const active = current?.section ?? last;
  const [expanded, setExpanded] = useState(() => {
    const initial = new Set<Entry>();
    function reveal({ id, children }: Chapter): boolean {
      if (id !== active && !children?.some(reveal)) return false;
      initial.add(id);
      return true;
    }
    if (!groups.some(reveal) || !initial.has('opponent')) initial.add('turn');
    return initial;
  });
  const heading = useRef<HTMLHeadingElement>(null);
  const resume = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    (resume.current ?? heading.current)?.focus({ preventScroll: true });
  }, [last]);

  function toggle(id: Entry) {
    const next = new Set(expanded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  }

  function renderChapter({ id, label, children }: Chapter) {
    const explanation = help[id];
    const visits = steps.get(id) ?? [];
    const nested = !!(visits.length || children?.length);
    const open = expanded.has(id);
    const handled = visits.length > 0 && visits.every(v => v.done);
    const hasProgress = (chapter: Chapter): boolean =>
      !!runs[chapter.id] || steps.has(chapter.id) || !!chapter.children?.some(hasProgress);
    const status: Status = handled && (!runs[id] || finished.has(id)) ? 'Done'
      : visits.length || runs[id] || children?.some(hasProgress) ? 'In progress' : 'Open';
    const mixed = visits.some(v => v.entry !== id) && visits.some(v => v.entry === id);
    return <li key={id} data-section={id}>
      <div className="guide-chapter">
        {nested ? <button type="button" className="guide-expand focus-ring-primary" aria-expanded={open}
          aria-label={`${open ? 'Hide' : 'Show'} ${label} steps`} onClick={() => toggle(id)}>
          {open ? <ChevronDown size={18} aria-hidden /> : <ChevronRight size={18} aria-hidden />}
        </button> : <span className="guide-branch" aria-hidden />}
        <button type="button" className="guide-jump focus-ring-primary" data-entry={id}
          onClick={() => jump(id, finished.has(id) ? 0 : undefined)}>
          <span>{label}</span>
          <Marker status={status} />
        </button>
        {explanation && <RuleHelp id={explanation} />}
      </div>
      {nested && open && <ol>
        {visits.map(item => <li key={item.entry + ':' + item.index}>
          <button type="button" className="guide-bookmark focus-ring-primary"
            aria-current={item === current ? 'step' : undefined} onClick={() => jump(item.entry, item.index)}>
            <Marker status={item.done ? 'Done' : 'In progress'} />
            <span>{mixed && (item.entry === id ? 'Phase · ' : 'Turn · ')}{item.index + 1}. {item.step.title}</span>
          </button>
        </li>)}
        {children?.map(renderChapter)}
      </ol>}
    </li>;
  }

  return <>
    <div className="guide-body guide-contents">
      <h3 tabIndex={-1} ref={heading}><ListTree size={21} aria-hidden /> Walkthrough contents</h3>
      <p className="guide-intro">Choose a turn or jump to a section. Expand a heading to see shortcuts and your steps.</p>
      {last && <button type="button" className="guide-resume focus-ring-primary" ref={resume}
        data-testid="walkthrough-resume" onClick={() => jump(last)}>
        <span><small>{current ? 'Resume' : 'Review'}</small>{current?.step.title ?? 'Completed section'}</span>
        <ChevronRight size={19} aria-hidden />
      </button>}
      <nav aria-label="Walkthrough outline" data-testid="walkthrough-outline">
        <ol className="guide-tree">{groups.map(renderChapter)}</ol>
      </nav>
      {manual.length > 0 && (
        <details className="guide-rule">
          <summary>Check rule timing · {manual.length}</summary>
          <p>Check when these rules apply before you start.</p>
          {manual.map(({ label, text }, i) => (
            <details className="guide-rule" key={i}>
              <summary>{label}</summary>
              <p><RuleText content={text} /></p>
            </details>
          ))}
        </details>
      )}
      <p className="guide-intro">Jumps keep separate answers in this tab. Skipped sections stay open. Update your roster separately.</p>
    </div>
    <footer className="guide-footer guide-outline-footer">
      <div className="guide-legend" aria-hidden>
        <span><Circle size={13} /> Open</span>
        <span><CircleDot size={13} /> Started</span>
        <span><CheckCircle2 size={13} /> Done</span>
      </div>
      {(changeModel || last) && <div>
        {last && <button type="button" className="guide-reset focus-ring-primary" onClick={reset}>
          <RotateCcw size={15} aria-hidden /> Start over
        </button>}
        {changeModel && <button type="button" className="focus-ring-primary" onClick={changeModel}>Change model</button>}
      </div>}
    </footer>
  </>;
}
