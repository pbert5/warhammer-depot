import { armyPoints, detachmentPoints, validateEpicArmy, type EpicArmy } from './epic-model';

const entry = {
  id: 'u1',
  name: 'Test squad',
  role: 'Main force',
  quantity: 2,
  points: 35,
  notes: ''
};
const detachment = { id: 'd1', template: '', name: 'Test detachment', notes: '', entries: [entry] };
const army: EpicArmy = {
  gameSystem: 'epic-40k',
  version: 1,
  id: 'a1',
  name: 'Test army',
  revision: 0,
  faction: 'Custom',
  budget: 100,
  notes: '',
  detachments: [detachment]
};

describe('Epic 40,000 army documents', () => {
  it('calculates each detachment and the army independently of the budget or supplied totals', () => {
    const parsed = validateEpicArmy({
      ...army,
      total: 9999,
      detachments: [detachment, { ...detachment, id: 'd2', entries: [{ ...entry, points: 20 }] }]
    });
    expect(parsed).not.toHaveProperty('total');
    expect(detachmentPoints(parsed.detachments[0])).toBe(70);
    expect(armyPoints(parsed)).toBe(110);
    expect(armyPoints({ ...army, detachments: [] })).toBe(0);
  });

  it('preserves custom entries without requiring a current catalogue', () => {
    expect(validateEpicArmy(JSON.parse(JSON.stringify(army)))).toEqual(army);
  });

  it.each([
    { gameSystem: 'necromunda' },
    { version: 2 },
    { revision: -1 },
    { id: '../armies' },
    { budget: 0.5 },
    { name: '  ' },
    { notes: 'x'.repeat(4001) },
    { faction: 'x\0' },
    { detachments: {} },
    { detachments: [detachment, detachment] },
    { detachments: [{ ...detachment, entries: [entry, entry] }] }
  ])('rejects malformed armies %j', (bad) => {
    expect(() => validateEpicArmy({ ...army, ...bad })).toThrow();
  });

  it.each([
    { quantity: 0 },
    { quantity: 1.5 },
    { quantity: 1000 },
    { points: -1 },
    { points: '5' },
    { points: 1000000 },
    { name: '' },
    { role: '' },
    { id: '' }
  ])('rejects malformed entries %j', (bad) => {
    expect(() =>
      validateEpicArmy({
        ...army,
        detachments: [{ ...detachment, entries: [{ ...entry, ...bad }] }]
      })
    ).toThrow();
  });
});
