import type { depot } from '@depot/core';
import { unitPoints } from '@depot/core/utils/model-costs';
import { COLLECTION_STATE_META } from '@/utils/collection';
import { useState, type ReactNode } from 'react';
import { ChevronUp } from 'lucide-react';
import { useUnitView } from './unit-view';
import { useGridSettings } from './grid-settings';
import UnitArt from './unit-art';
import { UnitGlyph } from './model-glyph';
import './editor-views.css';

interface EntryProps {
  sheet: { id: string; name: string; slug: string; factionSlug: string };
  name?: string;
  detail?: ReactNode;
  warning?: ReactNode;
  children: ReactNode;
}

// Expand across the row before exposing full-size controls.
export function QuickEntry({ sheet, name = sheet.name, detail, warning, children }: EntryProps) {
  const { view } = useUnitView();
  const { icons, thumbnails, details } = useGridSettings('quick');
  const [expanded, setExpanded] = useState(false);
  // The selection lives in the parent card. Keep the original layout's direct
  // grid children so its density and column calculations still apply.
  if (view !== 'quick') return children;
  return (
    <div className="quick-entry" data-expanded={expanded}>
        <button className="quick-unit focus-ring-primary" type="button" aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>
          {expanded ? <ChevronUp aria-hidden size={16} /> : <>
            {thumbnails && <UnitArt sheet={sheet} variant="cover" interactive={false} />}
            {icons && <UnitGlyph sheet={sheet} />}
          </>}
          {name}
          {details && detail && <small className="text-muted">{detail}</small>}
          {warning}
        </button>
      <div className={!expanded ? 'hidden' : 'contents'}>{children}</div>
    </div>
  );
}

export function CollectionTile({ unit, state, open }: {
  unit: depot.RosterUnit;
  state?: depot.CollectionUnitState;
  open: () => void;
}) {
  const { icons, thumbnails, details } = useGridSettings('quick');
  return (
    <div id={'collection-unit-' + unit.id} data-testid="collection-unit-card" className="quick-group">
      <button className="quick-unit focus-ring-primary" type="button" aria-expanded="false"
        data-testid="collection-unit-toggle-details" onClick={open}>
        {thumbnails && <UnitArt sheet={unit.datasheet} variant="cover" interactive={false} />}
        {icons && <UnitGlyph sheet={unit.datasheet} />}
        {unit.datasheet.name}
        {details && <small>{unitPoints(unit)} pts{state && ' · ' + COLLECTION_STATE_META[state].label}</small>}
      </button>
    </div>
  );
}
