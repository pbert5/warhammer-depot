import { readFileSync } from 'node:fs';
import { render, screen, fireEvent } from '@testing-library/react';
import { expect, it } from 'vitest';
import type { depot } from '@depot/core';
import StratagemsTab from '@/routes/rosters/[rosterId]/_components/stratagems-tab';
import { TestWrapper } from '@/test/test-utils';
import { groupRules } from './group';

const data = (path: string) => JSON.parse(readFileSync('../cli/dist/data/' + path + '.json', 'utf8'));
const core: depot.Stratagem[] = data('core-stratagems');

it('shows one card per rule, retaining the alternate editions and mode filters', () => {
  render(<TestWrapper><StratagemsTab coreStratagems={core} detachmentStratagems={[]}
    units={[]} loadingCore={false} coreError={null} /></TestWrapper>);
  for (const name of [/^command re-roll$/i, /^counter-?offensive$/i, /^epic challenge$/i, /^new orders$/i]) {
    expect(screen.getAllByText(name)).toHaveLength(1);
  }
  const counter = screen.getByText(/^counter-offensive$/i).closest('[data-testid="stratagem-card"]')!;
  expect(counter).toHaveTextContent('Fights First');
  expect(counter.querySelectorAll('details')).toHaveLength(1);
  expect(counter.querySelector('summary')).toHaveTextContent(/Boarding Actions.*10th edition/);
  expect(counter.querySelector('details')).toHaveTextContent('Your unit fights next');
  expect(screen.getByText(/^new orders$/i).closest('[data-testid="stratagem-card"]')?.querySelector('details'))
    .toHaveTextContent('once per battle');
  fireEvent.click(screen.getByRole('tab', { name: /Boarding Actions/ }));
  expect(screen.getAllByTestId('stratagem-card')).toHaveLength(5);
  expect(screen.queryByText(/^epic challenge$/i)).toBeNull();
  expect(screen.getByText(/^counter-offensive$/i).closest('[data-testid="stratagem-card"]'))
    .not.toHaveTextContent('Fights First');
});

it('combines Pile Through eligibility but keeps different effects and factions separate', () => {
  const orks: depot.FactionManifest = data('factions/orks/faction');
  const rules = orks.detachments.flatMap(d => d.stratagems).filter(s => s.name === 'PILE THROUGH');
  expect(rules).toHaveLength(2);
  const availability = new Map([[rules[0].id, new Set(['A', 'B'])], [rules[1].id, new Set(['B', 'C'])]]);
  const [merged] = groupRules(rules, availability);
  expect(merged.sources.sort()).toEqual(['Kaptin Killers', 'Ramship Raiders']);
  expect(merged.units).toEqual(['A', 'B', 'C']);
  expect(merged.alternatives).toHaveLength(0);
  const [different] = groupRules([rules[0], { ...rules[1], cpCost: '2' }], availability);
  expect(different.alternatives[0]).toMatchObject({ cpCost: '2', units: ['B', 'C'] });
  expect(groupRules([rules[0], { ...rules[1], factionId: 'SM' }])).toHaveLength(2);
});

it('retains every distinct rule across all faction detachments', () => {
  for (const { slug } of data('index')) {
    const faction: depot.FactionManifest = data('factions/' + slug + '/faction');
    const rules = faction.detachments.flatMap(d => d.stratagems);
    const entries = groupRules(rules);
    const versions = entries.flatMap(e => [e, ...e.alternatives]);
    for (const rule of rules) {
      expect(versions.some(v => v.sources.includes(rule.detachment) && v.cpCost === rule.cpCost &&
        v.phase === rule.phase && v.turn === rule.turn &&
        v.description.replace(/<[^>]*>/g, '') === rule.description.replace(/<[^>]*>/g, '')), rule.id).toBe(true);
    }
  }
});
