// Run in depot-test after pnpm regen-data. Use the same normalized sheets as the editor.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  addModels,
  assembleModels,
  inventoryOptions,
  inventoryComposition,
  moveModels
} from '@depot/core/utils/collection';
import { modelCostsForOrdinal } from '@depot/core/utils/model-costs';
import { normalizeDatasheetWargear } from '@depot/core/utils/wargear';

const read = (path) => JSON.parse(readFileSync('packages/cli/dist' + path, 'utf8'));
const index = read('/data/index.json');
assert.ok(index.length);
let total = 0,
  guided = 0,
  variants = 0;
for (const faction of index) {
  const { datasheets } = read(faction.path);
  assert.ok(datasheets.length > 0, faction.slug);
  let assembled = 0;
  for (const ref of datasheets) {
    const sheet = normalizeDatasheetWargear(read(ref.path));
    const { id, slug, name, factionSlug } = sheet;
    const datasheet = { id, slug, name, factionSlug };
    const bulk = addModels([], {
      datasheet,
      state: 'sprue',
      quantity: 23,
      role: '',
      loadout: null,
      equipment: []
    });
    const options = inventoryOptions(sheet);
    assert.ok(options.length, name);
    const sorted = moveModels(bulk, bulk[0].id, 2, {
      role: options[0].role,
      state: 'built',
      loadout: null,
      equipment: []
    });
    assert.deepEqual(
      sorted.map((lot) => lot.quantity),
      [21, 2],
      name
    );
    assert.equal(bulk[0].quantity, 23, name);
    variants += options.reduce((n, o) => n + o.variants.length, 0);
    let supported = false;
    for (const cost of modelCostsForOrdinal(sheet.modelCosts)) {
      const composition = inventoryComposition(sheet, cost);
      if (!composition.length) continue;
      const lots = composition.map(({ role, quantity }, i) => {
        const standard = options
          .find((o) => o.role === role)
          ?.variants.find((v) => v.loadout === 'Standard');
        assert.ok(standard, name + ' / ' + role);
        return { ...bulk[0], ...standard, id: String(i), role, quantity };
      });
      const unit = assembleModels(sheet, cost, lots);
      assert.ok(unit, name + ' / ' + cost.description);
      assert.equal(unit.modelCost.line, cost.line);
      assert.equal(unit.datasheet.id, id);
      assert.equal(assembleModels(sheet, cost, lots.slice(1)), null);
      supported = true;
    }
    if (supported) assembled++;
    total++;
  }
  console.log(faction.slug, datasheets.length, 'inventory,', assembled, 'guided assembly');
  guided += assembled;
}
assert.ok(guided > 0 && variants > 0);
console.log({ factions: index.length, total, guided, variants });
