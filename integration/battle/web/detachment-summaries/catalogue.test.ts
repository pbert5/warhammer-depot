import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { describeDetachment, summaryEntries } from './catalogue';

it('covers each pinned detachment with two sentences of plain text', () => {
  const source = '../cli/dist/source_data/detachments.csv';
  const ids = readFileSync(source, 'utf8').trim().split(/\r?\n/).slice(1)
    .map((row) => row.split('|', 1)[0]);
  expect(summaryEntries.map(([id]) => id).sort()).toEqual(ids.sort());

  for (const [id, sentences] of summaryEntries) {
    expect(sentences, id).toHaveLength(2);
    for (const sentence of sentences) {
      expect(sentence, id).toMatch(/^\S.+[.!?]$/);
      expect(sentence, id).not.toMatch(/<\/?[a-z][^>]*>/i);
    }
  }
});

it('uses only the available roster data when an ID is absent from the pinned catalogue', () => {
  const uncatalogued = { id: 'custom', abilities: [], forceDisposition: '' };
  expect(describeDetachment(uncatalogued)).toEqual([
    'The catalogue has no ability text for this detachment.',
    'Check the available detachment rules for details.'
  ]);
  expect(describeDetachment({ ...uncatalogued, forceDisposition: 'Take and Hold' })[1])
    .toBe('Its listed Force Disposition is Take and Hold.');
});
