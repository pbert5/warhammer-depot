import { play, phases, type Entry } from './walkthrough';
import { validAnswer, type GuideContext, type Step } from './steps';

export interface Answer { value: string; checks: number[] }
export interface Run { index: number; history: Answer[]; draft?: Answer }
export interface Progress { last?: Entry; runs: Partial<Record<Entry, Run>> }
export const emptyRun: Run = { index: 0, history: [] };
export const emptyAnswer: Answer = { value: '', checks: [] };

export function complete(step: Step, answer: Answer) {
  return validAnswer(step, answer.value) && step.checks?.every((_, i) => answer.checks.includes(i)) !== false;
}

// Viewing a different question does not revoke an answer. Editing it does.
export function revise(run: Run, draft: Answer): Run {
  return { index: run.index, history: run.history.slice(0, run.index), draft };
}

export function advance(run: Run): Run {
  const index = run.index + 1;
  return run.index < run.history.length ? { ...run, index }
    : { index, history: [...run.history, run.draft ?? emptyAnswer] };
}

export interface Chapter { id: Entry; label: string; children?: Chapter[] }

export function chapters(ctx: GuideContext): Chapter[] {
  const loss: Chapter = { id: 'destroyed', label: 'Model destroyed' };
  if (ctx.destroyed) return [loss];
  const guns = new Map(ctx.rows.filter(row => row.type === 'Ranged').map(row => [row.weaponId, row.weaponName]));
  const action = !ctx.has('Aircraft') && !ctx.has('Fortification') && !['0', '-'].includes(ctx.model?.oc ?? '');
  function turn(enemy: boolean): Chapter[] {
    return phases.flatMap((phase): Chapter[] => {
      const children: Chapter[] = [];
      if (!enemy && phase === 'Command') children.push({ id: 'battle-shock', label: 'Battle-shock' });
      if (!enemy && phase === 'Shooting') {
        if (action) children.push({ id: 'action', label: 'Mission action' });
        for (const [id, label] of guns) children.push({ id: `weapon-${id}`, label });
      }
      if (phase === 'Fight' && !ctx.has('Aircraft')) {
        children.push({ id: enemy ? 'enemy-consolidate' : 'consolidate', label: 'Consolidation' });
      }
      if (!enemy && phase === 'Charge' && ctx.has('Aircraft')) return [];
      return [{ id: `${enemy ? 'enemy' : 'own'}-${phase}`, label: phase, children }];
    });
  }
  return [
    { id: 'setup', label: 'Set up the battle' },
    { id: 'turn', label: 'Play my turn', children: turn(false) },
    { id: 'opponent', label: 'Play the opponent’s turn', children: turn(true) },
    { id: 'defense', label: 'Take damage' },
    loss
  ];
}

function belongsTo(entry: Entry, phase: string, previous: Entry): Entry {
  if (entry !== 'turn' && entry !== 'opponent') return entry;
  const name = phase.split(' · ')[0].replace(/^Enemy /, '');
  if (name === 'Defense' && entry === 'opponent') return 'enemy-Shooting';
  const match = phases.find(item => item === name);
  return match ? `${entry === 'opponent' ? 'enemy' : 'own'}-${match}` : previous;
}

export interface Bookmark {
  entry: Entry;
  index: number;
  step: Step;
  section: Entry;
  done: boolean;
}

// Only show steps that actually occur on a chosen path. Never invent future
// answers to discover a conditional branch. Replay a long volley just once.
export function trace(ctx: GuideContext, entry: Entry, run: Run) {
  const flow = play(ctx, entry);
  let current = flow.next();
  const steps: Bookmark[] = [];
  let section = entry;
  while (!current.done) {
    const index = steps.length;
    section = belongsTo(entry, current.value.phase, section);
    const answer = run.history[index];
    if (answer && !complete(current.value, answer)) throw new Error('Invalid walkthrough answer');
    steps.push({ entry, index, step: current.value, section, done: !!answer });
    if (!answer) break;
    current = flow.next(answer.value);
  }
  if (steps.length < run.history.length || current.done && steps.length !== run.history.length) {
    throw new Error('Invalid walkthrough length');
  }
  return { steps, finished: !!current.done };
}

function isAnswer(value: Answer) {
  return typeof value?.value === 'string' && Array.isArray(value.checks) && value.checks.every(Number.isSafeInteger);
}

// Convert the old opening menu to a named path. Its last saved answer can
// still be a draft. Keep the old key until the new progress is safely saved.
function legacy(ctx: GuideContext, old: Run): Progress {
  const original = old.history;
  const { index } = old;
  if (!Array.isArray(original) || !original.every(isAnswer)) return { runs: {} };
  let offset = 1;
  let entry: Entry | undefined;
  if (ctx.destroyed) { entry = 'destroyed'; offset = 0; }
  else if (original[0]?.value === 'Jump to a phase') {
    if (ctx.warning) return { runs: {} };
    const phase = phases.find(name => name === original[1]?.value);
    if (phase) entry = `own-${phase}`;
    offset = 2;
  } else entry = chapters(ctx).find(section => section.label === original[0]?.value)?.id;
  if (!entry || index < offset) return { runs: {} };
  const history = original.slice(offset);
  const draft = history.length > index - offset ? history.pop() : undefined;
  return { last: entry, runs: { [entry]: { index: index - offset, history, draft } } };
}

export function readProgress(ctx: GuideContext, key: string): Progress {
  const runs: Progress['runs'] = {};
  try {
    const saved = sessionStorage.getItem(key);
    const data: Progress = saved ? JSON.parse(saved) : legacy(ctx, JSON.parse(sessionStorage.getItem(key.replace(/^guide-v2:/, 'guide-v1:')) ?? '{}'));
    function restore({ id, children }: Chapter) {
      const run = data.runs[id];
      if (run && Array.isArray(run.history) && run.history.every(isAnswer) &&
          Number.isSafeInteger(run.index) && run.index >= 0 && run.index <= run.history.length &&
          (!run.draft || isAnswer(run.draft))) {
        try {
          trace(ctx, id, run);
          runs[id] = run;
        } catch { /* A changed rule invalidates only this path. */ }
      }
      children?.forEach(restore);
    }
    chapters(ctx).forEach(restore);
    return { runs, last: data.last && Object.hasOwn(runs, data.last) ? data.last : undefined };
  } catch { return { runs }; }
}

export function writeProgress(key: string, progress: Progress) {
  try {
    if (progress.last) sessionStorage.setItem(key, JSON.stringify(progress));
    else sessionStorage.removeItem(key);
    sessionStorage.removeItem(key.replace(/^guide-v2:/, 'guide-v1:'));
  } catch { /* In-memory progress still works when browser storage is unavailable. */ }
}
