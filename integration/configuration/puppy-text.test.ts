import { expect, it } from 'vitest';
import { puppyFactions } from './puppy-aliases';
import { decoratePuppyText, puppyNames, puppyText } from './puppy-text';

it('gives hand-written copy priority and applies phonetics to new sentences', () => {
  expect(puppyText('  Save changes ')).toBe('  Save my changes ♡ ');
  expect(puppyText('Hello friend, welcome to the library!')).toMatch(
    /^Henwo fwend, wewcome tu teh wibwawy! /
  );
  expect(puppyText('Please bring another blanket.')).toContain('Pwease bwin’ anyothew bwanket.');
});

it.each([
  'Ld',
  'Sv',
  'M T Sv W Ld OC',
  'D6+1',
  'AP −1',
  'M 6″',
  'https://depot.test/hello',
  'new-roster.json',
  'ash@example.org',
  'Permanently remove My New Roster? This cannot be undone.'
])('leaves %s alone', (original) => {
  expect(puppyText(original)).toBe(original);
});

it('rewrites game text and protects personal names, form values and alerts intact, restoring the latest UI text', async () => {
  const app = document.createElement('div');
  app.innerHTML = `
    <p>Save changes</p>
    <section data-testid="datasheet-profile">Your models</section>
    <div data-testid="roster-card"><h3 class="truncate">My New Roster</h3></div>
    <input value="Hello friend">
    <b role="alert">Please try again.</b>
    <span data-puppy-original>Your private name</span>
    <p aria-live="polite">Bigboss is ready.</p>
    <div id="datasheet-results" aria-live="polite"><a>Breaka Boyz</a></div>
  `;
  const restore = decoratePuppyText(app);
  const label = app.querySelector('p')!.firstChild!;
  expect(label.textContent).toBe('Save my changes ♡');
  expect(app.textContent).toContain('Ur modews');
  expect(app.textContent).toContain('My New Roster');
  expect(app.textContent).toContain('Please try again.');
  expect(app.textContent).toContain('Your private name');
  expect(app.querySelector('p[aria-live]')!.textContent).toBe('Bigboss is ready.');
  expect(app.querySelector('#datasheet-results a')!.textContent).toBe('Breakup Boys');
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
  expect(app.querySelector('#datasheet-results a')!.textContent).toBe('Breaka Boyz');
});

it('recognizes faction names and prioritizes longer labels over words inside them', () => {
  expect(Object.keys(puppyFactions)).toHaveLength(25);
  for (const group of Object.values(puppyFactions)) {
    for (const [name, alias] of Object.entries(group)) {
      expect(alias.match(/\d+/g), name).toEqual(name.match(/\d+/g));
      if (name !== 'Breaka Boy' && name !== 'Breaka Boyz') {
        expect(alias).not.toMatch(/boys?\b|boyz\b|\bunits?\b/i);
      }
    }
  }
  expect(puppyText('SQUIGHOG BOYZ')).toBe('Squig Piggy Girls');
  expect(puppyText('Kommandos')).toBe('Command Woowoos');
  expect(puppyText('Infiltrators')).toBe('Sniffiltrators');
  expect(puppyText('Stompa')).toBe('Steppa');
  expect(puppyText('Your units: Kill Rig, Lootas, Boyz')).toBe(
    'Ur packs: Neon Rig, Shiny Lootas, Girls'
  );
});

it.each([
  ['Bigboss', 'Girl Boss'],
  ['Big Boss', 'Girl Boss'],
  ['BREAKA BOYZ', 'Breakup Boys'],
  ['Breaka Boy', 'Breakup Boy'],
  ['Nob with Waaagh! Banner', 'Pride Bannergirlie'],
  ['Gorkanaut', 'Gorkanaut: Heavy Metal Femme'],
  ['Emperor’s Children', "Emperor's Good Girls"]
])('calls %s %s in both wording modes', (original, alias) => {
  expect(puppyNames(original)).toBe(alias);
  expect(puppyText(original)).toBe(alias);
});

it('uses themed names without changing other wording in regular Transfem', () => {
  expect(puppyNames('Your units: Bigboss, Battlewagon and Bannernob.')).toBe(
    'Your units: Girl Boss, Battlewagon Pride Float and Pride Bannergirlie.'
  );
  expect(puppyNames('Remove Bigboss? This cannot be undone.')).toBe(
    'Remove Bigboss? This cannot be undone.'
  );
});

it('rewrites rule and equipment prose without dropping conditions or changing thresholds', () => {
  expect(puppyText('Every Boy is equipped with a choppa.')).toContain(
    'Girl iz kitted out wif a Chompa'
  );
  expect(puppyText('Re-roll hit rolls of one.')).toContain('We-woll boop wolls of one.');
  const rule = puppyText('This unit cannot target enemy units within 6″. D6+1 attacks, AP -2, 3+.');
  expect(rule).toContain('pack cannot tawget enyemy packs within 6″');
  expect(rule).toContain('D6+1 Attaccs, AP -2, 3+');
});
