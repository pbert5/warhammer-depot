import { describe, expect, it } from 'vitest';

import { getKeywordInfo } from './datasheet-keyword-info';

describe('getKeywordInfo', () => {
  it('provides specific descriptions for common keywords', () => {
    expect(getKeywordInfo('INFANTRY', false).description).toContain('Infantry');
    expect(getKeywordInfo('LEADER', false).description).toContain('join');
  });

  it('keeps unknown faction and datasheet keywords understandable', () => {
    expect(getKeywordInfo('ULTRA', true).description).toContain('faction keyword');
    expect(getKeywordInfo('CUSTOM', false).description).toContain('datasheet keyword');
  });
});
