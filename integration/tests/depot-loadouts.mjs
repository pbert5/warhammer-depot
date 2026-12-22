// Run in depot-test with the deployed catalogue available via Compose DNS.
import assert from 'node:assert/strict';
import { formatAbilityName, getWargearAbilities } from './packages/core/dist/utils/abilities.js';
import { toStoredCollection } from './packages/core/dist/utils/saved.js';
import { rebindUnitSelections } from './packages/core/dist/utils/rebind.js';
import { slugify } from './packages/core/dist/utils/slug.js';
import {
  loadoutPlan, eligibleBearers, equippedWeapons, recoverUpgrades
} from './packages/core/dist/utils/wargear.js';

async function read(path) {
  const response = await fetch(new URL(path, 'http://depot-web'));
  assert.ok(response.ok, path);
  return response.json();
}

function equipmentAbility(ability) {
  const name = formatAbilityName(ability);
  const id = ability.id || slugify(name);
  return { id: 'ability:' + id, name, ability: { ...ability, id }, bearers: ability.bearers };
}

function roundTrip(sheet, cost, equipped) {
  const unit = {
    datasheet: sheet,
    modelCost: cost,
    selectedWargear: equipped.filter(item => !item.ability),
    selectedWargearAbilities: equipped.flatMap(item =>
      item.ability ? [{ ...item.ability, bearers: item.bearers }] : [])
  };
  const stored = toStoredCollection({ items: [unit] }).items[0];
  const loaded = rebindUnitSelections(JSON.parse(JSON.stringify(stored)), sheet);
  return [...loaded.selectedWargear, ...loaded.selectedWargearAbilities.map(equipmentAbility)];
}

const index = await read('/data/index.json');
const totals = { sheets: 0, guided: 0, options: 0, rules: 0, choicesChecked: 0 };
for (const faction of index.factions ?? index) {
  const manifest = await read('/data/factions/' + faction.slug + '/faction.json');
  for (const entry of manifest.datasheets) {
    const sheet = await read(entry.path);
    const sizes = new Map(sheet.modelCosts
      .filter(c => /^\d+ models?$/i.test(c.description))
      .map(c => [c.description, c]));
    if (!sizes.size || !sheet.wargear.length) continue;
    totals.sheets++;
    totals.rules += sheet.options.filter(o => !/^none\.?$/i.test(o.description)).length;
    const abilities = getWargearAbilities(sheet.abilities).map(equipmentAbility);
    const catalogue = [...sheet.wargear, ...abilities];
    let guided = false;
    const options = new Set();
    for (const cost of sizes.values()) {
      const plan = loadoutPlan(sheet, cost, abilities);
      if (!plan.models.length) continue;
      guided = true;
      assert.equal(plan.models.length, parseInt(cost.description, 10), entry.path);
      for (const [option, rule] of plan.options.entries()) {
        options.add(rule.description);
        if (!rule.limit) continue;
        const bearer = eligibleBearers(plan, [], option)[0];
        const context = [entry.path, cost.description, rule.description].join(' ');
        assert.ok(bearer, context);
        for (const choice of rule.choices.keys()) {
          const saved = equippedWeapons(catalogue, plan, [{ option, choice, bearer }]);
          const restored = recoverUpgrades(plan, roundTrip(sheet, cost, saved));
          assert.ok(restored, context);
          assert.deepEqual(equippedWeapons(catalogue, plan, restored), saved, context);
          totals.choicesChecked++;
        }
      }
    }
    if (guided) totals.guided++;
    totals.options += options.size;
  }
}
assert.ok(totals.choicesChecked > 0);
console.log(totals);
