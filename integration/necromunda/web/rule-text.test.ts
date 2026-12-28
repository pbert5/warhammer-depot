import { expect, it } from 'vitest';
import { ruleMentions } from './rule-text';

it('preserves stored spellings while resolving values and only the selected edition', () => {
  const text = '[Rapid  Fire two], NERVES of Steel, Rending (6+), Unlisted Trick, Infiltrated';
  expect(ruleMentions(text, '2026').map(({ label, trait }) => [label, trait])).toEqual([
    ['Rapid  Fire two', 'rapid fire (2)'],
    ['NERVES of Steel', undefined],
    ['Rending (6+)', 'rending (6+)']
  ]);
  expect(ruleMentions('Trick Shot', '2026')).toEqual([]);
  expect(ruleMentions('Trick Shot', '2023')).toHaveLength(1);
  expect(ruleMentions('Backstab trait', '2026')[0].trait).toBe('backstab');
  expect(ruleMentions('Backstab skill', '2026')[0].trait).toBeUndefined();
});
