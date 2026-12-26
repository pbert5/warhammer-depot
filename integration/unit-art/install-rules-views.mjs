// Reuse each route's full cards and its ordering, including assigned bearers.
export function installRulesViews(integrate) {
  const imports = `import { UnitViewSwitch } from '@/unit-art/unit-view';
import { RuleCards } from '@/unit-art/rule-cards';`;
  const controls = '<UnitViewSwitch features={["details"]} selector=".rules-reference-grid" />';
  for (const sheet of [false, true]) {
    const file = sheet ? 'rosters/[rosterId]/details/detachment-info-sheet' :
      'factions/[factionSlug]/detachment/[detachmentSlug]/index';
    const prefix = sheet ? 'detachment.' : '';
    const marker = sheet ? '          {detachment.abilities.length > 0 ? (' : '        {abilities.length > 0 ? (';
    const replacements = [[marker, `        {(${prefix}abilities.length + ${prefix}enhancements.length > 0) && ${controls}}\n${marker}`]];
    if (sheet) replacements.push(['{ Grid, SectionHeader, Sheet }', '{ SectionHeader, Sheet }']);
    for (const key of ['abilities', 'enhancements']) {
      const indent = sheet ? '              ' : '            ';
      const items = prefix + key;
      replacements.push([
        `<Grid cols={2}>\n${indent}  {${items}.map`,
        `<RuleCards entries={${items}}>\n${indent}  {${items}.map`
      ]);
      const component = key === 'abilities' ? 'DetachmentAbilityCard key={ability.id} ability={ability}' :
        'EnhancementCard key={enhancement.id} enhancement={enhancement}';
      const end = `<${component} />\n${indent}  ))}\n${indent}`;
      replacements.push([end + '</Grid>', end + '</RuleCards>']);
    }
    integrate('../../routes/' + file + '.tsx', replacements, imports);
  }

  integrate('../../routes/rosters/[rosterId]/_components/detachment-overview.tsx', [
    ['      <section className="flex flex-col gap-2" data-testid="detachment-abilities-section">',
      `      {(sortedAbilities.length + selectedEnhancements.length > 0) && ${controls}}
      <section className="flex flex-col gap-2" data-testid="detachment-abilities-section">`],
    ['<div className="grid gap-4 md:grid-cols-2">\n            {sortedAbilities.map',
      '<RuleCards entries={sortedAbilities}>\n            {sortedAbilities.map'],
    ['          </div>\n        ) : (\n          renderEmpty(\'abilities\')',
      '          </RuleCards>\n        ) : (\n          renderEmpty(\'abilities\')'],
    ['<div className="grid gap-4 md:grid-cols-2">\n            {selectedEnhancements.map',
      '<RuleCards entries={selectedEnhancements.map(({ enhancement, unitName }) => ({ ...enhancement, assignedTo: unitName }))}>\n            {selectedEnhancements.map'],
    ['          </div>\n        </section>\n      ) : null}', '          </RuleCards>\n        </section>\n      ) : null}']
  ], imports);
}
