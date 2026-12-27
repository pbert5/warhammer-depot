import { afterEach, expect, it } from 'vitest';
import { puppyConfirmation } from './puppy-copy';

afterEach(() => {
  delete document.documentElement.dataset.orkExtreme;
  delete document.documentElement.dataset.puppyExtreme;
});

it.each([
  'Remove "The Pink WAAAGH" from this roster?',
  'Are you sure you want to delete "The Good Girls"? This action cannot be undone.'
])('keeps the exact action and consequences for %s', (warning) => {
  expect(puppyConfirmation(warning)).toBe(warning);
  document.documentElement.dataset.orkExtreme = 'true';
  expect(puppyConfirmation(warning)).toContain('OI, BOSS!');
  expect(puppyConfirmation(warning)).toContain(warning);
  delete document.documentElement.dataset.orkExtreme;
  document.documentElement.dataset.puppyExtreme = 'true';
  expect(puppyConfirmation(warning)).toContain('Are you sure, puppy girl?');
  expect(puppyConfirmation(warning)).toContain(warning);
});
