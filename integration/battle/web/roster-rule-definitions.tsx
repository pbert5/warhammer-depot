import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Sheet } from '@/components/ui';
import { getPopupAnchor, type PopupAnchor } from '@/components/ui/drawer/popup-anchor';
import type { RuleTermKind } from './roster-rules-glossary';
import { getRuleDefinition, isRuleTermId, ruleSegments, type RuleContent, type RuleTermId } from './roster-rules-text';

const termColors: Record<RuleTermKind, string> = {
  action: 'text-info-fg hover:bg-info-surface',
  ability: 'text-success-fg hover:bg-success-surface',
  stat: 'tabular-nums text-accent hover:bg-surface-accent',
  restriction: 'text-warning-fg hover:bg-warning-surface',
  timing: 'text-muted hover:bg-surface-soft',
  rule: 'text-body hover:bg-surface-soft'
};

const termButton = 'inline min-h-6 min-w-6 max-w-full cursor-pointer rounded-xs text-left font-semibold underline decoration-dotted underline-offset-2 hover:decoration-solid focus-ring-primary';
const emphasis = {
  timing: 'font-semibold text-muted',
  restriction: 'rounded-xs bg-warning-surface font-semibold text-warning-fg'
};

type OpenDefinition = (id: RuleTermId, anchor: PopupAnchor) => void;
const DefinitionContext = createContext<OpenDefinition>(() => {});

export function RuleText({ content }: { content: RuleContent }) {
  const openDefinition = useContext(DefinitionContext);

  return ruleSegments(content).map((segment, index) => {
    if (typeof segment === 'string') return segment;
    if (segment.kind !== 'term') {
      return <strong key={index} className={emphasis[segment.kind]}>{segment.text}</strong>;
    }
    const definition = getRuleDefinition(segment.id);
    return (
      <button
        key={index}
        type="button"
        aria-haspopup="dialog"
        data-rule-term={segment.id}
        data-rule-kind={definition.kind}
        className={`${termButton} ${termColors[definition.kind]}`}
        onClick={(event) => openDefinition(segment.id, getPopupAnchor(event))}
      >
        {segment.label ?? definition.title}
      </button>
    );
  });
}

export function RuleDefinitions({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<{ id: RuleTermId; anchor: PopupAnchor; open: boolean }>();
  const description = useRef<HTMLParagraphElement>(null);
  const openDefinition = useCallback<OpenDefinition>((id, anchor) => setSelection({ id, anchor, open: true }), []);
  const definition = selection ? getRuleDefinition(selection.id) : undefined;
  const related = definition?.related?.filter(isRuleTermId) ?? [];

  return (
    <DefinitionContext.Provider value={openDefinition}>
      {children}
      {selection && definition && (
        <Sheet
          open={selection.open}
          onClose={() => setSelection({ ...selection, open: false })}
          anchor={selection.anchor}
          title={definition.title}
          subtitle="Warhammer 40,000 · 11th edition"
          data-testid="roster-rule-definition"
        >
          <div className="space-y-3 text-sm leading-relaxed">
            <p tabIndex={-1} ref={description} aria-live="polite">{definition.description}</p>
            {related.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1" role="group" aria-label="Related rules">
                {related.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`${termButton} ${termColors[getRuleDefinition(id).kind]}`}
                    onClick={() => {
                      setSelection({ ...selection, id });
                      description.current?.focus({ preventScroll: true });
                    }}
                  >
                    {getRuleDefinition(id).title}
                  </button>
                ))}
              </div>
            )}
            <a
              className="inline-block min-h-6 text-info-fg underline underline-offset-2 focus-ring-primary"
              href={definition.source.href}
              target="_blank"
              rel="noreferrer"
            >
              {definition.source.label}
            </a>
          </div>
        </Sheet>
      )}
    </DefinitionContext.Provider>
  );
}
