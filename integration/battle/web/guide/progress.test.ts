import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { guideContext, referenceSquad } from './context';
import { advance, emptyRun, readProgress, revise, trace, writeProgress, type Run } from './progress';

const squad = referenceSquad(JSON.parse(readFileSync('public/data/factions/orks/datasheets/000000046.json', 'utf8')));
const ctx = { ...guideContext(squad, squad.models[0].key), reference: false };
const key = 'guide-v2:test-stompa';
const old = 'guide-v1:test-stompa';
const checked = { value: '', checks: [0] };
const yes = { value: 'Yes', checks: [] };
const no = { value: 'No', checks: [] };

afterEach(() => {
  sessionStorage.removeItem(key);
  sessionStorage.removeItem(old);
});

describe('walkthrough bookmarks', () => {
  it('records confirmed steps, excludes future branches and retains an unconfirmed draft', () => {
    const run = { history: [checked], index: 1, draft: checked };
    const route = trace(ctx, 'turn', run);
    expect(route.finished).toBe(false);
    expect(route.steps.map(b => [b.section, b.step.title, b.done])).toEqual([
      ['own-Command', 'Already riled up', true],
      ['own-Command', 'Gain Command Points', false]
    ]);
    writeProgress(key, { last: 'defense', runs: { turn: run, defense: emptyRun } });
    const saved = readProgress(ctx, key);
    expect(saved.runs.turn).toEqual(run);
    expect(saved.last).toBe('defense');
    expect(saved.runs['own-Shooting']).toBeUndefined();
    expect(trace(ctx, 'turn', advance(run)).steps.at(-1)?.step.title).toBe('Already Battle-shocked?');
  });

  it('reviewing retains later answers, a changed decision discards only dependent answers', () => {
    const run: Run = { index: 0, history: [yes, no], draft: { value: '', checks: [] } };
    expect(trace(ctx, 'battle-shock', advance(run)).steps.at(-1)?.step.title).toBe('Mark Battle-shock');
    const revised = advance(revise(run, no));
    expect(revised.history).toEqual([no]);
    const result = trace(ctx, 'battle-shock', revised);
    expect(result.steps.at(-1)?.step.title).toBe('No Battle-shock test');
    expect(result.finished).toBe(false);
    expect(trace(ctx, 'battle-shock', advance(revised)).finished).toBe(true);
  });

  it('migrates a menu-based guide and removes its old copy only on save', () => {
    sessionStorage.setItem(old, JSON.stringify({ index: 2, history: [{ value: 'Play my turn', checks: [] }, checked, checked] }));
    const saved = readProgress(ctx, key);
    expect(saved.runs.turn).toEqual({ index: 1, history: [checked], draft: checked });
    expect(sessionStorage.getItem(old)).toBeTruthy();
    writeProgress(key, saved);
    expect(sessionStorage.getItem(old)).toBeNull();
    expect(readProgress(ctx, key)).toEqual(saved);
    writeProgress(key, { runs: {} });
    expect(readProgress(ctx, key)).toEqual({ runs: {} });
  });

  it('ignores inaccessible or corrupt routes without dropping a valid partial checklist', () => {
    const setup = revise(emptyRun, checked);
    sessionStorage.setItem(key, JSON.stringify({ last: 'turn', runs: {
      turn: { index: 1, history: [{ value: '', checks: [] }] },
      'weapon-obsolete': emptyRun, setup
    } }));
    expect(readProgress(ctx, key)).toEqual({ last: undefined, runs: { setup } });
    sessionStorage.setItem(key, '{');
    expect(readProgress(ctx, key)).toEqual({ runs: {} });
  });
});
