import { useState } from 'react';
import type { depot } from '@depot/core';
import { formatAbilityName, normalizeSelectedWargearAbilities } from '@depot/core/utils/abilities';
import { Sheet } from '@/components/ui';
import InfoChip from '@/components/shared/info-chip';
import { MODEL_STATS } from '@/components/shared/wargear-table/model-stat-reference';
import { getPopupAnchor, type PopupAnchor } from '@/components/ui/drawer/popup-anchor';

const movementKeywords = /^(scouts|infiltrators|deep strike)$/i;
const movementEffect = /\b(?:heroic intervention|(?:make|perform) (?:a |an )?(?:normal|advance|fall back|charge|surge|ingress|pile.in|consolidation) move|can move (?:up to|through|over)|(?:can|eligible to) (?:advance|fall back|declare a charge|charge)\b|(?:re-roll|reroll|[+-]\d+ to)\s+(?:the )?(?:advance|charge) rolls?|place your unit in strategic reserves)|[+-]\d+["″]\s+(?:to\s+)?M\b/i;

const plainText = (description?: string | null) =>
  (description ?? '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]*>/g, '');

function movementAbilities(unit: depot.RosterUnit) {
  const { abilities = [] } = unit.datasheet;
  return [
    ...abilities.filter((ability) => ability.type.toLowerCase() !== 'wargear'),
    ...normalizeSelectedWargearAbilities(unit.selectedWargearAbilities, abilities)
  ].filter((ability) =>
    movementKeywords.test(ability.name) || movementEffect.test(plainText(ability.description))
  );
}

interface MovementRule {
  key: string;
  label: string;
  description: string;
  context?: string;
}

export function UnitMove({ models = [] }: { models?: depot.Model[] }) {
  const profiles = models.filter(({ m }) => m.trim() && m.trim() !== '-');
  const moves = [...new Set(profiles.map(({ m }) => m.trim()))];
  if (!moves.length) return null;
  const [, , title, details] = MODEL_STATS[0];
  const move = (value: string, name?: string) => (
    <InfoChip
      title={title}
      subtitle={[name, value.replace(/"/g, '″')].filter(Boolean).join(' · ')}
      details={details}
      tagClassName="bg-transparent px-0 py-0 text-accent"
    >
      <strong className="font-mono text-lg leading-none">{value.replace(/"/g, '″')}</strong>
    </InfoChip>
  );

  return (
    <div className="flex flex-col items-end gap-1" data-testid="unit-move">
      <span className="text-xs leading-none text-muted">Move</span>
      {moves.length === 1 ? (
        move(moves[0])
      ) : (
        profiles.map((model) => (
          <div key={model.line} className="flex flex-wrap items-baseline justify-end gap-x-1.5">
            <span className="text-xs text-muted">{model.name}</span>
            {move(model.m.trim(), model.name)}
          </div>
        ))
      )}
    </div>
  );
}

export function UnitMovement({
  unit,
  heroicIntervention,
  detachmentStratagems = [],
  enhancement
}: {
  unit: depot.RosterUnit;
  heroicIntervention?: depot.Stratagem;
  detachmentStratagems?: depot.Stratagem[];
  enhancement?: depot.Enhancement;
}) {
  const [selection, setSelection] = useState<{
    rule: MovementRule;
    anchor: PopupAnchor;
    open: boolean;
  }>();
  const rules: MovementRule[] = movementAbilities(unit).map((ability) => ({
    key: ability.id || ability.name,
    label: formatAbilityName(ability),
    description: ability.description
  }));
  if (enhancement && movementEffect.test(plainText(enhancement.description))) {
    rules.push({ key: enhancement.id, label: enhancement.name, description: enhancement.description });
  }
  const stratagems = detachmentStratagems.filter(({ id, description }) => {
    const effect = plainText(description).split(/\bEFFECT:\s*/i)[1];
    return unit.datasheet.stratagemIds?.includes(id) && effect && movementEffect.test(effect);
  });
  const keywords = new Set(unit.datasheet.keywords?.map(({ keyword }) => keyword.toLowerCase()));
  if (
    heroicIntervention &&
    (!keywords.has('vehicle') || keywords.has('character') || keywords.has('walker'))
  ) {
    stratagems.push(heroicIntervention);
  }
  for (const stratagem of stratagems) {
    rules.push({
      key: stratagem.id,
      label: stratagem.name.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()),
      description: stratagem.description,
      context: `${stratagem.cpCost} CP · ${stratagem.turn} · ${stratagem.phase}`
    });
  }
  if (!rules.length) return null;

  return (
    <div className="unit-movement flex flex-col gap-1 text-sm leading-snug text-muted [overflow-wrap:anywhere]" data-testid="unit-movement">
      <div data-testid="unit-movement-rules">
        {rules.map((rule, index) => (
          <span key={rule.key} className="inline-block max-w-full not-last:me-1">
            <button
              type="button"
              aria-haspopup="dialog"
              className="focus-ring-primary min-h-6 cursor-pointer rounded-sm text-left text-accent underline decoration-dotted underline-offset-2"
              onClick={(event) => {
                event.stopPropagation();
                setSelection({ rule, anchor: getPopupAnchor(event), open: true });
              }}
            >
              {rule.label}
            </button>
            {index < rules.length - 1 && ', '}
          </span>
        ))}
      </div>
      {selection && (
        <div onClick={(event) => event.stopPropagation()}>
          <Sheet
            open={selection.open}
            anchor={selection.anchor}
            onClose={() => setSelection({ ...selection, open: false })}
            title={selection.rule.label}
            subtitle={selection.rule.context}
          >
            <div
              className="ability-rich-text text-sm leading-relaxed"
              dangerouslySetInnerHTML={{ __html: selection.rule.description }}
            />
          </Sheet>
        </div>
      )}
    </div>
  );
}
