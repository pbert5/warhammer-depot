import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { TestWrapper } from '@/test/test-utils';
import { savedBattleUnit, unitHealth } from './battle';
import { AttackSummary } from './attack-summary';
import { guideContext, referenceSquad } from './guide/context';

const stompa = referenceSquad(JSON.parse(readFileSync('public/data/factions/orks/datasheets/000000046.json', 'utf8')));
const key = stompa.models[0].key;

it('shows the Damaged penalty at 10 wounds and clears it when the Stompa heals', async () => {
  const summary = (wounds: number) => <AttackSummary squad={{ ...stompa, wounds: { [key]: wounds } }} />;
  const { rerender } = render(summary(11), { wrapper: TestWrapper });
  const gun = await screen.findByRole('button', { name: /Ballistic Skill.*Big Shoota/i });
  const melee = screen.getByRole('button', { name: /Weapon Skill.*Mega-choppa/i });
  expect(gun).toHaveTextContent(/^5\+$/);
  expect(melee).toHaveTextContent(/^3\+$/);
  rerender(summary(10));
  expect(gun).toHaveTextContent(/^6\+\*$/);
  expect(melee).toHaveTextContent(/^4\+\*$/);
  expect(screen.getAllByText('Auto')).toHaveLength(2);
  expect(screen.getAllByText('6+*')).toHaveLength(3);
  rerender(summary(8));
  fireEvent.click(gun);
  const popup = await screen.findByRole('dialog', { name: /Ballistic Skill.*Damaged 10/i });
  expect(popup).toHaveTextContent('8 wounds');
  expect(popup).toHaveTextContent(/subtract 1 from .*hit rolls/i);
  expect(popup).toHaveTextContent(/5\+.*6\+/);
  expect(within(popup).getByRole('button', { name: 'Damaged' })).toHaveAttribute('data-rule-term', 'damaged');
  fireEvent.click(within(popup).getByRole('button', { name: 'Close' }));
  await waitFor(() => expect(screen.queryByRole('dialog', { name: /Ballistic Skill.*Damaged/i })).toBeNull());
  rerender(summary(11));
  expect(gun).toHaveTextContent(/^5\+$/);
  expect(melee).toHaveTextContent(/^3\+$/);
  expect(screen.queryByRole('button', { name: /(?:Ballistic|Weapon) Skill.*Damaged/i })).toBeNull();
});

it('applies a printed wound range only when its rule penalizes hit rolls, keeping the guide’s base skill', async () => {
  const sheet = { ...stompa.unit.datasheet, abilities: [], damagedW: '1-5',
    damagedDescription: 'While this model has 1-5 wounds remaining, each time this model makes an attack, subtract 1 from the Hit roll.' };
  const squad = { ...referenceSquad(sheet), wounds: { [key]: 5 } };
  const { rerender } = render(<AttackSummary squad={squad} />, { wrapper: TestWrapper });
  const gun = await screen.findByRole('button', { name: /Ballistic Skill.*Big Shoota/i });
  expect(gun).toHaveTextContent(/^6\+\*$/);
  const guide = guideContext(squad, key);
  expect(guide.damaged).toBe(true);
  expect(guide.rows[0].skill).toBe('5+');
  const other = { ...sheet, damagedDescription: 'While this model has 1-5 wounds remaining, add 2 to its Attacks characteristic.' };
  rerender(<AttackSummary squad={{ ...referenceSquad(other), wounds: squad.wounds }} />);
  expect(gun).toHaveTextContent(/^5\+$/);
});

it('uses the named model’s wounds for a unit-wide hit penalty', async () => {
  const sheet = JSON.parse(readFileSync('public/data/factions/necrons/datasheets/000002360.json', 'utf8'));
  const king = { ...referenceSquad(sheet), weapons: sheet.wargear };
  expect(unitHealth(king)).toEqual({ remaining: 26, maximum: 26 });
  const leader = king.models.find(model => /Szarekh/i.test(model.key))!.key;
  const guard = king.models.find(model => /Menhir/i.test(model.key))!.key;
  const { rerender } = render(<AttackSummary squad={{ ...king, wounds: { [guard]: 2 } }} />, { wrapper: TestWrapper });
  const beam = await screen.findByRole('button', { name: /Ballistic Skill.*annihilator beam/i });
  expect(beam).not.toHaveTextContent('*');
  const wounded = { ...king, wounds: { [leader]: 6 } };
  rerender(<AttackSummary squad={wounded} />);
  expect(beam).toHaveTextContent('*');
  expect(guideContext(wounded, guard).damaged).toBe(true);
  const storageKey = 'damaged-legacy-casualties';
  localStorage.setItem(storageKey, JSON.stringify({ [king.unit.id]: { dead: ['Model 3'], wounds: { 'Model 1': 6 } } }));
  const restored = savedBattleUnit(storageKey, king.unit);
  localStorage.removeItem(storageKey);
  expect(restored.dead).toEqual(new Set([king.models[2].key]));
  expect(restored.wounds).toEqual({ [leader]: 6 });
});

it('never requires a 7 and leaves absent hit rolls alone', async () => {
  const gun = stompa.weapons[0];
  const withSkill = (bsWs: string) => <AttackSummary squad={{ ...stompa, wounds: { [key]: 1 },
    weapons: [{ ...gun, profiles: [{ ...gun.profiles[0], bsWs }] }] }} />;
  const { rerender } = render(withSkill('6'), { wrapper: TestWrapper });
  const hit = await screen.findByRole('button', { name: /Ballistic Skill.*Big Shoota/i });
  expect(hit).toHaveTextContent(/^6\+\*$/);
  rerender(withSkill('-'));
  expect(hit).toHaveTextContent(/^−$|^-$/);
});
