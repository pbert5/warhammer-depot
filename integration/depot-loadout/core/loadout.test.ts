import { describe, it, expect } from 'vitest';
import type { Datasheet, ModelCost } from '../types/depot.js';
import {
  loadoutPlan,
  eligibleBearers,
  equippedWeapons,
  recoverUpgrades,
  resizeUpgrades,
  getDefaultWargearSelection
} from './wargear.js';

function sheet(roles: string[], loadout: string, weapons: string[], options: string[]) {
  return {
    loadout,
    wargear: weapons.map((name) => ({ id: name, name, profiles: [] })),
    unitComposition: roles.map((description) => ({ description })),
    options: options.map((description) => ({ description }))
  } as Datasheet;
}
const cost = (size: number) => ({ description: size + ' models' }) as ModelCost;
const snaggas = sheet(
  ['1-2 Nob models', '9-18 Beast Snagga Boy models'],
  '<b>Every Nob is equipped with:</b> 1 Power Snappa; 1 Slugga.<br><br><b>Every Beast Snagga Boy is equipped with:</b> 1 Choppa; 1 Slugga.',
  ['Choppa', 'Power Snappa', 'Slugga', 'Thump Gun'],
  ['For every 10 models in this unit, 1 Beast Snagga Boy model can be equipped with 1 Thump Gun.']
);
const pick = (bearer: string, option = 0, choice = 0) => ({ bearer, option, choice });

describe('datasheet loadouts', () => {
  it.each([10, 20])('counts both role defaults and only adds a Thump Gun per ten at %i', (n) => {
    const plan = loadoutPlan(snaggas, cost(n));
    expect(plan.unparsed).toEqual([]);
    expect(plan.options[0].limit).toBe(n / 10);
    expect(eligibleBearers(plan, [], 0)).not.toContain('Nob 1');
    expect(getDefaultWargearSelection(snaggas, cost(n)).map((w) => w.bearers?.length)).toEqual([
      n * 0.9,
      n / 10,
      n
    ]);
    const picks = [pick('Beast Snagga Boy 3'), pick('Beast Snagga Boy 6')].slice(0, n / 10);
    expect(eligibleBearers(plan, picks, 0)).toEqual([]);
    const saved = equippedWeapons(snaggas.wargear, plan, picks);
    expect(saved.map((w) => w.bearers?.length)).toEqual([n * 0.9, n / 10, n, n / 10]);
    expect(recoverUpgrades(plan, saved)).toEqual(picks);
  });
  it('fits upgrades on resize, reassigning a removed bearer', () => {
    const large = loadoutPlan(snaggas, cost(20));
    const small = loadoutPlan(snaggas, cost(10));
    const picks = [pick('Beast Snagga Boy 18'), pick('Beast Snagga Boy 17')];
    expect(resizeUpgrades(large, small, picks)).toEqual([pick('Beast Snagga Boy 1')]);
    expect(picks[0].bearer).toBe('Beast Snagga Boy 18');
  });
  it('spends the correct pair once and shares alternatives across a model', () => {
    const boyz = sheet(
      ['1-2 Nob models', '9-18 Boy models'],
      'Every Nob is equipped with: 1 Kustom Choppa; 1 Kombi-skorcha. Every Boy is equipped with: 1 Choppa; 1 Shoota; 1 Slugga.',
      [
        'Kustom Choppa',
        'Kombi-skorcha',
        'Choppa',
        'Shoota',
        'Slugga',
        'Big Choppa',
        'Kombi-rokkit',
        'Kustom Shoota'
      ],
      [
        'Any number of Nob models can each have their Kustom Choppa and Kombi-skorcha replaced with 1 Big Choppa.',
        'Any number of Nob models can each have their Kombi-skorcha replaced with one of the following:<ul class="dsUlC"><li>1 Kombi-rokkit</li><li>1 Kustom Shoota</li></ul>'
      ]
    );
    const plan = loadoutPlan(boyz, cost(20));
    expect(eligibleBearers(plan, [pick('Nob 1')], 1)).toEqual(['Nob 2']);
    const picks = [pick('Nob 1'), pick('Nob 2', 1, 1)];
    const saved = equippedWeapons(boyz.wargear, plan, picks);
    expect(saved.find((w) => w.id === 'Kombi-skorcha')).toBeUndefined();
    expect(saved.find((w) => w.id === 'Kustom Choppa')?.bearers).toEqual(['Nob 2']);
    expect(recoverUpgrades(plan, saved)).toEqual(picks);
    expect(eligibleBearers(plan, picks, 0)).toEqual([]);
  });
  it('applies both Hekatrix swaps independently of the Wyches’ paired swap', () => {
    const wyches = sheet(
      ['1 Hekatrix', '9 Wyches'],
      'Every model is equipped with: splinter pistol; Hekatarii blade.',
      ['Splinter pistol', 'Hekatarii blade', 'Blast pistol', 'Power weapon', 'Gladiatorial weapons'],
      [
        'The Hekatrix’s splinter pistol can be replaced with 1 blast pistol.',
        'The Hekatrix’s Hekatarii blade can be replaced with 1 power weapon.',
        'Up to 3 Wyches can each have their splinter pistol and Hekatarii blade replaced with 1 gladiatorial weapons.'
      ]
    );
    const plan = loadoutPlan(wyches, cost(10));
    expect(plan.unparsed).toEqual([]);
    expect(plan.options.map(({ limit }) => limit)).toEqual([1, 1, 3]);
    expect(eligibleBearers(plan, [], 0)).toEqual(['Hekatrix 1']);
    expect(eligibleBearers(plan, [pick('Hekatrix 1')], 1)).toEqual(['Hekatrix 1']);
    expect(eligibleBearers(plan, [], 2)).not.toContain('Hekatrix 1');

    const picks = [pick('Hekatrix 1'), pick('Hekatrix 1', 1), pick('Wyches 1', 2)];
    const saved = equippedWeapons(wyches.wargear, plan, picks);
    expect(saved.find((w) => w.name === 'Blast pistol')?.bearers).toEqual(['Hekatrix 1']);
    expect(saved.find((w) => w.name === 'Power weapon')?.bearers).toEqual(['Hekatrix 1']);
    expect(saved.find((w) => w.name === 'Gladiatorial weapons')?.bearers).toEqual(['Wyches 1']);
    expect(recoverUpgrades(plan, saved)).toEqual(picks);
  });
  it('handles a single bearer carrying multiple copies and rejects conditional prose', () => {
    const wagon = sheet(
      ['1 Battlewagon model'],
      '<b>This model is equipped with:</b> 1 Crushin’ Bulk.',
      ["Crushin' Bulk", 'Big Shoota'],
      [
        'This model can be equipped with up to 4 Big Shoota.',
        'This model can be equipped with 1 Big Shoota if it has a turret.',
        'None'
      ]
    );
    const plan = loadoutPlan(wagon, cost(1));
    expect(plan.unparsed).toHaveLength(1);
    const picks = Array(4).fill(pick('Battlewagon 1'));
    expect(eligibleBearers(plan, picks.slice(1), 0)).toEqual(['Battlewagon 1']);
    expect(eligibleBearers(plan, picks, 0)).toEqual([]);
    expect(recoverUpgrades(plan, equippedWeapons(wagon.wargear, plan, picks))).toEqual(picks);
  });
  it('leaves unknown kits and ambiguous role splits manual', () => {
    expect(loadoutPlan(snaggas, cost(15)).models).toEqual([]);
    expect(loadoutPlan({ ...snaggas, wargear: snaggas.wargear.slice(1) }, cost(10)).models).toEqual(
      []
    );
    expect(recoverUpgrades(loadoutPlan(snaggas, cost(10)), snaggas.wargear)).toBeNull();
  });
});

it('restores a multi-weapon replacement that keeps part of the starting kit', () => {
  const unit = sheet(
    ['1 Dreadnought model'],
    'This model is equipped with: storm bolter; combat weapon.',
    ['storm bolter', 'combat weapon', 'heavy flamer'],
    [
      'This model’s storm bolter and combat weapon can be replaced with 1 heavy flamer and 1 combat weapon.'
    ]
  );
  const plan = loadoutPlan(unit, cost(1));
  const picks = [pick('Dreadnought 1')];
  expect(recoverUpgrades(plan, equippedWeapons(unit.wargear, plan, picks))).toEqual(picks);
});

it('resolves ability choices and compound weapon names without splitting them', () => {
  const unit = sheet(
    ['1 Beastboss model'],
    'This model is equipped with: 1 Shoota; 1 Beast Snagga Klaw and Beastchoppa.',
    ['Shoota', 'Beast Snagga Klaw and Beastchoppa', 'Blasta'],
    [
      'This model can be equipped with one of the following:<ul><li>1 Blasta</li><li>1 Force Field</li></ul>'
    ]
  );
  const ability = { id: 'ability:force-field', name: 'Force Field' };
  expect(loadoutPlan(unit, cost(1)).unparsed).toHaveLength(1);
  const plan = loadoutPlan(unit, cost(1), [ability]);
  const picks = [pick('Beastboss 1', 0, 1)];
  const saved = equippedWeapons([...unit.wargear, ability], plan, picks);
  expect(saved).toHaveLength(3);
  expect(recoverUpgrades(plan, saved)).toEqual(picks);
  expect(eligibleBearers(plan, picks, 0)).toEqual([]);
});

it('keeps a swap requiring an earlier upgrade in the manual rules', () => {
  const unit = sheet(
    ['1 Model'],
    'This model is equipped with: pistol.',
    ['pistol', 'bolter', 'flamer'],
    ["This model's bolter can be replaced with 1 flamer."]
  );
  const plan = loadoutPlan(unit, cost(1));
  expect(plan.models).toHaveLength(1);
  expect(plan.options).toEqual([]);
  expect(plan.unparsed).toHaveLength(1);
});
