import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { ArrowLeft, Crown, ExternalLink, Shield, Skull, X } from 'lucide-react';
import type { depot } from '@depot/core';
import { Link } from '@/lib/navigation';
import { Button, Tag } from '@/components/ui';
import { ModelStatsRow } from '@/components/shared';
import DatasheetHero from '@/components/shared/datasheet/datasheet-hero';
import { DatasheetAbilities } from '@/components/shared/datasheet';
import { categorizeAbilities } from '@depot/core/utils/abilities';
import WargearTable from '@/components/shared/wargear-table';
import { type BattleUnit, modelRole } from './attacks';
import './unit-sheet.css';

export interface UnitSheetProps {
  squad: BattleUnit;
  onDismiss: () => void;
  children?: ReactNode;
  isWarlord?: boolean;
  enhancement?: depot.Enhancement;
  attachedToUnitName?: string;
  issues?: string[];
}

function groupModels(squad: BattleUnit) {
  const groups = new Map<
    string,
    { role: string; equipment: string[]; keys: string[]; alive: number }
  >();
  for (const model of squad.models) {
    const role = modelRole(model.key);
    const key = JSON.stringify([role, model.equipment.slice().sort()]);
    const group = groups.get(key);
    if (group) {
      group.keys.push(model.key);
      if (!squad.dead.has(model.key)) group.alive += 1;
    } else {
      groups.set(key, {
        role,
        equipment: model.equipment,
        keys: [model.key],
        alive: squad.dead.has(model.key) ? 0 : 1
      });
    }
  }
  return [...groups.values()];
}

export default function UnitSheet({
  squad,
  onDismiss,
  children,
  isWarlord = false,
  enhancement,
  attachedToUnitName,
  issues = []
}: UnitSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { unit, models, dead } = squad;
  const enhancementName = enhancement?.name;
  const groups = useMemo(() => groupModels(squad), [squad]);
  const { inline, referenced } = categorizeAbilities([
    ...unit.datasheet.abilities.filter(
      (ability) => (ability.type ?? '').toLowerCase() !== 'wargear'
    ),
    ...(unit.selectedWargearAbilities ?? [])
  ]);
  const profileUrl = `/faction/${unit.datasheet.factionSlug}/datasheet/${unit.datasheetSlug ?? unit.datasheet.slug}`;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) dialog.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.querySelector<HTMLButtonElement>('[data-testid="unit-sheet-close"]')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="unit-sheet"
      aria-labelledby="unit-sheet-heading"
      data-testid="unit-sheet"
      onClose={onDismiss}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
    >
      <div className="unit-sheet-shell">
        <header className="unit-sheet-header">
          <Button type="button" variant="secondary" onClick={() => dialogRef.current?.close()}>
            <ArrowLeft size={17} aria-hidden /> Back
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {isWarlord ? (
                <span className="unit-sheet-crown" title="Warlord">
                  <Crown size={17} aria-hidden />
                  <span>Warlord</span>
                </span>
              ) : null}
              <h2 id="unit-sheet-heading" className="unit-sheet-title">
                {unit.datasheet.name}
              </h2>
            </div>
            <p className="unit-sheet-subtitle">
              {models.length > 0 && `${models.length - dead.size}/${models.length} alive · `}
              {unit.modelCost.cost} pts
            </p>
          </div>
          <button
            type="button"
            className="unit-sheet-close focus-ring-primary"
            data-testid="unit-sheet-close"
            aria-label="Close unit sheet"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={21} aria-hidden />
          </button>
        </header>
        <main className="unit-sheet-body">
          <section
            className="unit-sheet-section unit-sheet-overview"
            aria-labelledby="unit-sheet-overview"
          >
            <div className="unit-sheet-section-heading">
              <div>
                <h3 id="unit-sheet-overview">Model profiles</h3>
              </div>
              <Link to={profileUrl} className="unit-sheet-datasheet-link">
                Full datasheet <ExternalLink size={15} aria-hidden />
              </Link>
            </div>
            {enhancementName || attachedToUnitName || issues.length ? (
              <div className="unit-sheet-meta">
                {enhancementName ? <Tag variant="primary">{enhancementName}</Tag> : null}
                {attachedToUnitName ? (
                  <Tag variant="secondary">Attached to {attachedToUnitName}</Tag>
                ) : null}
                {issues.map((issue, index) => (
                  <Tag key={index} variant="danger">
                    {issue}
                  </Tag>
                ))}
              </div>
            ) : null}
            <div className="unit-sheet-stats" data-testid="roster-unit-profile">
              {unit.datasheet.models.map((model) => (
                <ModelStatsRow key={model.line} model={model} />
              ))}
            </div>
          </section>
          {models.length > 0 && (
            <section className="unit-sheet-section" aria-labelledby="unit-sheet-models">
              <div className="unit-sheet-section-heading">
                <div>
                  <h3 id="unit-sheet-models">Models and equipment</h3>
                </div>
                <span className="unit-sheet-count">
                  <Shield size={15} aria-hidden /> {models.length - dead.size}/{models.length}
                </span>
              </div>
              <div className="unit-sheet-model-groups">
                {groups.map((group) => (
                  <div className="unit-sheet-model-group" key={group.keys[0]}>
                    <div className="unit-sheet-model-group-heading">
                      <span className="unit-sheet-role">{group.role}</span>
                      <strong>
                        {group.keys.length} model{group.keys.length === 1 ? '' : 's'}
                      </strong>
                      {group.alive !== group.keys.length ? (
                        <span className="unit-sheet-casualty">
                          <Skull size={14} aria-hidden /> {group.alive} alive
                        </span>
                      ) : null}
                    </div>
                    <div className="unit-sheet-model-keys">
                      {group.keys.map((key) => (
                        <span
                          key={key}
                          className={
                            dead.has(key) ? 'unit-sheet-model-key is-dead' : 'unit-sheet-model-key'
                          }
                        >
                          {key}
                        </span>
                      ))}
                    </div>
                    {group.equipment.length ? (
                      <p className="unit-sheet-equipment">{group.equipment.join(' · ')}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          )}
          {children ? (
            <section className="unit-sheet-section" aria-labelledby="unit-sheet-attacks">
              <div className="unit-sheet-section-heading">
                <div>
                  <h3 id="unit-sheet-attacks">Weapons and attacks</h3>
                </div>
              </div>
              {children}
            </section>
          ) : null}
          <section className="unit-sheet-section" aria-labelledby="unit-sheet-abilities">
            <h3 id="unit-sheet-abilities">Unit rules</h3>
            <div className="unit-sheet-stats">
              <DatasheetHero datasheet={unit.datasheet} showPoints={false} />
              <DatasheetAbilities
                title="Abilities"
                abilities={[...referenced, ...inline]}
                dataTestId="roster-unit-abilities"
              />
            </div>
            {squad.weapons.length ? (
              <div data-testid="roster-unit-selected-wargear">
                <WargearTable
                  wargear={squad.weapons}
                  abilities={unit.datasheet.abilities}
                  title="Selected Wargear"
                  type="Mixed"
                />
              </div>
            ) : null}
          </section>
        </main>
      </div>
    </dialog>
  );
}
