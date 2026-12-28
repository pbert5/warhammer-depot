import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { LinkedRules, RuleDefinitions, RuleText } from './roster-rule-definitions';
import { glossary, type RuleTermId } from './roster-rules-text';
import { ruleMatches } from './rule-matches';

describe('terms in 40K rules and walkthroughs', () => {
  it('recognizes inflections, characteristic values and the longest meaningful term', () => {
    const text = 'Battle‑shocked, battle shock, Battleshock! Command points (CP), 2D6, T14, critical wounds, Super-heavy Walker, Waaagh! Effigy.';
    const found = [...ruleMatches(text)];
    expect(found.map(m => m.id)).toEqual(['battle-shock', 'battle-shock', 'battle-shock', 'command-points',
      'command-points', 'dice', 'toughness', 'critical-wound', 'super-heavy-walker', 'waaagh-effigy']);
    for (const { index, label } of found) expect(text.slice(index, index + label.length)).toBe(label);
    expect([...ruleMatches('Discharged, rangefinder, savespace and leaderships.')]).toEqual([]);
  });

  it('keeps every defined term reachable and verifies related links', () => {
    for (const id of Object.keys(glossary) as RuleTermId[]) {
      const rule = glossary[id];
      expect([...ruleMatches(rule.title)][0]?.id, id).toBe(id);
      expect(rule.source.href).toMatch(/^https:\/\//);
      if ('related' in rule) for (const link of rule.related ?? []) expect(glossary, id).toHaveProperty(link);
    }
  });

  it('leaves existing controls and unsupported markup alone while preserving weapon help', () => {
    const { container } = render(<LinkedRules html={'<b>Battle-shock</b> or [SUSTAINED HITS 1], <a href="#c">cover</a>. [New rule]'} />);
    expect(container.querySelector('b button')).toHaveTextContent('Battle-shock');
    expect(container.querySelector('a button, button button')).toBeNull();
    expect(screen.getByRole('button', { name: '[SUSTAINED HITS 1]' })).toBeVisible();
    expect(container).toHaveTextContent('[New rule]');
  });

  it('opens a definition from prose, follows another keyword and returns', () => {
    render(<RuleDefinitions><RuleText content="Already Battle-shocked?" /></RuleDefinitions>);
    fireEvent.click(screen.getByRole('button', { name: 'Battle-shocked' }));
    const definition = within(screen.getByRole('dialog', { name: 'Battle-shock' }));
    fireEvent.click(definition.getByRole('button', { name: 'OC' }));
    expect(screen.getByRole('dialog', { name: 'Objective Control (OC)' })).toHaveTextContent('higher total');
    fireEvent.click(screen.getByRole('button', { name: /Back to Battle-shock/ }));
    expect(screen.getByRole('dialog', { name: 'Battle-shock' })).toHaveTextContent('no OC');
  });
});
