// All markers refer to the disposable source after the inventory and sharing overlays.
export function installEditorViews(integrate) {
  const entry = "import { QuickEntry } from '@/unit-art/quick-entry';";
  integrate('../../inventory/stock.tsx', [
    ['          <article\n            key={name}', `          <QuickEntry key={name} sheet={sheet} name={name} detail={plural(count(group))}>
          <article`],
    ['          </article>\n        );', '          </article>\n          </QuickEntry>\n        );'],
    ['    <article\n      className="surface-card flex h-full', `    <QuickEntry sheet={sheet} detail={owned + ' on hand'}>
    <article
      className="surface-card flex h-full`],
    ['    </article>\n  );', '    </article>\n    </QuickEntry>\n  );']
  ], entry);

  integrate('datasheet/datasheet-selection-card.tsx', [
    ['    <Card\n      className="flex h-full', `    <QuickEntry sheet={datasheet} detail={selectedModelCost && selectedModelCost.cost + ' pts'}>
    <Card
      className="flex h-full`],
    ['    </Card>\n  );', '    </Card>\n    </QuickEntry>\n  );']
  ], entry);

  integrate('selection-summary.tsx', [
    ['                <div\n                  key={`${datasheet.id}-${modelCost.line}`}', `                <QuickEntry key={\`\${datasheet.id}-\${modelCost.line}\`} sheet={datasheet} detail={count + ' × ' + subtitleParts.join(' · ')}>
                <div`],
    ['                </div>\n              );', '                </div>\n                </QuickEntry>\n              );']
  ], entry);

  integrate('../../inventory/assembly-builder.tsx', [
    ['            <div className="flex items-center gap-2" key={unit.id}>', `            <QuickEntry key={unit.id} sheet={unit.datasheet} detail={unitPoints(unit) + ' pts'}>
            <div className="flex items-center gap-2">`],
    ['            </div>\n          ))}\n          </div>', '            </div>\n            </QuickEntry>\n          ))}\n          </div>']
  ], entry);

  integrate('roster/roster-unit-card-edit.tsx', [
    ['    <RosterUnitCardCompact', `    <QuickEntry sheet={unit.datasheet} detail={unitPoints(unit) + ' pts'}
      warning={issues?.length ? <small className="text-danger-fg">Invalid</small> : isWarlord ? <small>Warlord</small> : undefined}>
    <RosterUnitCardCompact`],
    ['    />\n  );', '    />\n    </QuickEntry>\n  );']
  ], entry + "\nimport { unitPoints } from '@depot/core/utils/model-costs';");

  integrate('../../routes/collections/[collectionId]/index.tsx', [
    ['  function toggleDetails(id: string) {', `  function toggleDetails(id: string) {
    focusId.current = id;`]
  ], '');
  integrate('../../routes/collections/_components/collection-unit-card.tsx', [
    ['  const navigate = useNavigate();', `  const navigate = useNavigate();
  const { view } = useUnitView();`],
    ['  return (\n    <RosterUnitCardCompact', `  if (view === 'quick' && !selectionMode && !isExpanded) {
    return <CollectionTile unit={unit} state={state} open={onToggleExpand} />;
  }

  return (
    <RosterUnitCardCompact`]
  ], "import { useUnitView } from '@/unit-art/unit-view';\nimport { CollectionTile } from '@/unit-art/quick-entry';");
}
