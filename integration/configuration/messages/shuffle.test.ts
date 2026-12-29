import { expect, it, vi } from 'vitest';
import pats from './pats.json';
import { shuffleMessages } from './shuffle';

it('deals every pat once before wrapping without rearranging the source', () => {
  const original = [...pats];
  const random = vi.spyOn(Math, 'random').mockReturnValue(0);
  try {
    const shuffled = shuffleMessages(pats);
    expect(pats).toEqual(original);
    expect(shuffled).not.toEqual(original);
    expect(shuffled).toHaveLength(1000);
    expect(new Set(shuffled)).toEqual(new Set(original));
  } finally {
    random.mockRestore();
  }
});
