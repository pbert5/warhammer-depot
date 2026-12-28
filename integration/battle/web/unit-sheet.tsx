import { useEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Crown, ExternalLink, Pencil, Skull, X } from 'lucide-react';
import type { depot } from '@depot/core';
import { Link } from '@/lib/navigation';
import { unitPoints } from '@depot/core/utils/model-costs';
import InfoChip from '@/components/shared/info-chip';
import { CardNavigation, type CardNavigationProps } from '@/components/shared/card-navigation';
import { Button, Tag } from '@/components/ui';
import { ModelStatsRow } from '@/components/shared';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { ModelGlyph } from '@/unit-art/model-glyph';
import DatasheetHero from '@/components/shared/datasheet/datasheet-hero';
import { DatasheetAbilities } from '@/components/shared/datasheet';
import { categorizeAbilities } from '@depot/core/utils/abilities';
import WargearTable from '@/components/shared/wargear-table';
import { type BattleUnit, modelRole } from './attacks';
import { AttackSummary, WeaponKey } from './attack-summary';
import { toggleModelCasualty, UnitDamage, WoundControls } from './battle';
import { DamageHistory } from './damage-history';
import { GuideButton, type GuideProps } from './guide/GuideButton';
import './unit-sheet.css';

export interface UnitSheetProps {
  squad: BattleUnit;
  update: (dead: Set<string>, wounds?: Record<string, number>) => void;
  label?: string;
  guide: Pick<GuideProps, 'scope' | 'roster'>;
  editPath?: string;
  isWarlord?: boolean;
  enhancement?: depot.Enhancement;
  attachedToUnitName?: string;
  issues?: string[];
  navigation: Pick<CardNavigationProps, 'ids' | 'onSelect'>;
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
  update,
  label,
  guide,
  editPath,
  isWarlord = false,
  enhancement,
  attachedToUnitName,
  issues = [],
  navigation
}: UnitSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  function onDismiss() {
    if (state?.fromRoster) navigate(-1);
    else {
      const params = new URLSearchParams(search);
      params.delete('unit');
      navigate({ search: params.toString(), hash }, { replace: true });
    }
  }
  const { unit, models, dead, roles } = squad;
  const points = unitPoints(unit);
  const base = parseInt(unit.modelCost.cost, 10) || 0;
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
      onClose={(event) => {
        if (event.target === event.currentTarget) onDismiss();
      }}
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
                {label ?? unit.datasheet.name}
              </h2>
            </div>
            <div className="unit-sheet-subtitle" role="status">
              {models.length > 0 && `${models.length - dead.size}/${models.length} alive · `}
              <InfoChip
                title="Unit points"
                subtitle={unit.datasheet.name}
                details={`${base} base + ${points - base} for selected wargear = ${points} points. Losing models during a battle does not change the roster cost.`}
              >
                {points} pts
              </InfoChip>
            </div>
          </div>
          {editPath && (
            <Link
              to={editPath + '?from=unit-sheet'}
              state={{
                fromUnitSheet: true,
                quickNavSearch: new URLSearchParams(search).get('view') === 'quick' ? search : undefined
              }}
              className="unit-sheet-edit focus-ring-primary"
            >
              <Pencil size={16} aria-hidden /> Edit unit
            </Link>
          )}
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
        <main key={unit.id} className="unit-sheet-body">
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
                <ModelStatsRow key={model.line} model={model} datasheet={unit.datasheet} />
              ))}
            </div>
          </section>
          {models.length > 0 && (
            <section className="unit-sheet-section" aria-labelledby="unit-sheet-models">
              <div className="unit-sheet-section-heading unit-sheet-models-heading">
                <div>
                  <h3 id="unit-sheet-models">Models and equipment</h3>
                  <p className="text-xs text-muted">Tap a model to mark it dead or bring it back.</p>
                </div>
                <DamageHistory key={unit.id} history={squad.history} />
              </div>
              <div className="unit-sheet-model-groups">
                {groups.map((group, index) => (
                  <div className="unit-sheet-model-group" key={group.keys[0]}>
                    <div className="unit-sheet-model-keys">
                      {group.keys.map((key, position) => (
                        <span key={key} className="unit-sheet-model-entry">
                        <button
                          type="button"
                          className="unit-sheet-model-key focus-ring-primary"
                          data-testid="unit-sheet-model"
                          aria-describedby={group.equipment.length ? `unit-gear-${index}` : undefined}
                          aria-pressed={dead.has(key)}
                          aria-label={`${key}, ${dead.has(key) ? 'dead' : 'alive'}`}
                          onClick={() => { const next = toggleModelCasualty(squad, key); update(next.dead, next.wounds); }}
                        >
                          <span className="unit-sheet-model-glyph">
                            <ModelGlyph
                              faction={unit.datasheet.factionSlug}
                              unitName={unit.datasheet.name}
                              role={group.role}
                              roles={roles}
                              size={22}
                            />
                            {dead.has(key) && <Skull size={13} aria-hidden />}
                          </span>
                          {position === 0 ? key : key.slice(group.role.length).trim() || key}
                        </button>
                        <GuideButton {...guide} squad={squad} modelKey={key} />
                        <WoundControls squad={squad} modelKey={key} update={update} />
                        </span>
                      ))}
                      {group.keys.length > 1 && group.alive < group.keys.length && (
                        <span className="unit-sheet-casualty">
                          {group.alive}/{group.keys.length} alive
                        </span>
                      )}
                    </div>
                    {group.equipment.length ? (
                      <ul className="unit-sheet-equipment" id={`unit-gear-${index}`}>
                        {group.equipment.map((item, i) => {
                          const name = item.replace(/ ×\d+$/, '');
                          const weapon = squad.weapons.find((entry) => entry.name === name);
                          return (
                            <li key={i}>
                              {weapon && (
                                <WeaponIcon
                                  name={name}
                                  faction={unit.datasheet.factionSlug}
                                  kind={weapon.profiles?.[0]?.type === 'Melee' ? 'melee' : 'ranged'}
                                />
                              )}
                              {item}
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                ))}
              </div>
              <UnitDamage key={unit.id} squad={squad} update={update} />
            </section>
          )}
          <div className="unit-sheet-combat-grid">
            <section className="unit-sheet-section" aria-labelledby="unit-sheet-attacks">
              <div className="unit-sheet-section-heading">
                <div>
                  <h3 id="unit-sheet-attacks">Weapons and attacks</h3>
                </div>
              </div>
              {models.length > 0 && dead.size === models.length ? (
                <p>Destroyed · no surviving attacks</p>
              ) : (
                <>
                  <WeaponKey squad={squad} />
                  <AttackSummary squad={squad} />
                </>
              )}
            </section>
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
                    datasheet={unit.datasheet}
                    abilities={unit.datasheet.abilities}
                    title="Selected Wargear"
                    type="Mixed"
                    compact
                  />
                </div>
              ) : null}
            </section>
          </div>
        </main>
        <CardNavigation
          {...navigation}
          selectedId={unit.id}
          currentLabel={label ?? unit.datasheet.name}
          label="Roster unit navigation"
        />
      </div>
    </dialog>
  );
}
