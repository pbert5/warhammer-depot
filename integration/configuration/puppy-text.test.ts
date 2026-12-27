import { expect, it } from 'vitest';
import { decoratePuppyText, puppyText } from './puppy-text';

it('gives hand-written copy priority and applies phonetics to new sentences', () => {
  expect(puppyText('  Save changes ')).toBe('  Save my changes ♡ ');
  expect(puppyText('Hello friend, welcome to the library!')).toMatch(
    /^Henwo fwend, wewcome tu teh wibwawy! /
  );
  expect(puppyText('Please bring another blanket.')).toContain('Pwease bwin’ anyothew bwanket.');
});

it.each([
  'D6+1',
  'AP −1',
  'M 6″',
  'https://depot.test/hello',
  'new-roster.json',
  'ash@example.org',
  'Every Boy is equipped with a choppa.',
  'Re-roll hit rolls of one.',
  'Permanently remove My New Roster? This cannot be undone.'
])('leaves %s alone', (original) => {
  expect(puppyText(original)).toBe(original);
});

it('keeps game text, personal names, form values and alerts intact, restoring the latest UI text', async () => {
  const app = document.createElement('div');
  app.innerHTML = `
    <p>Save changes</p>
    <section data-testid="datasheet-profile">Your models</section>
    <h3 class="truncate">My New Roster</h3>
    <input value="Hello friend">
    <b role="alert">Please try again.</b>
    <span data-puppy-original>Your private name</span>
  `;
  const restore = decoratePuppyText(app);
  const label = app.querySelector('p')!.firstChild!;
  expect(label.textContent).toBe('Save my changes ♡');
  expect(app.textContent).toContain('Your models');
  expect(app.textContent).toContain('My New Roster');
  expect(app.textContent).toContain('Please try again.');
  expect(app.textContent).toContain('Your private name');
  expect(app.querySelector('input')!.value).toBe('Hello friend');
  label.textContent = 'New roster';
  const fresh = document.createTextNode('Create profile');
  app.append(fresh);
  await Promise.resolve();
  expect(label.textContent).toBe('New woster');
  expect(fresh.textContent).toBe('Adopt a profile');
  restore();
  expect(label.textContent).toBe('New roster');
  expect(fresh.textContent).toBe('Create profile');
});
