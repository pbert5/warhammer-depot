import { createContext, useCallback, useContext, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { CircleHelp } from 'lucide-react';
import { InlineKeywordText } from '@/keyword-help/InlineKeywordText';
import { ruleMatches } from './rule-matches';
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
const DefinitionContext = createContext<OpenDefinition | undefined>(undefined);

interface LinkedProps {
  html: string;
  plain?: boolean;
  className?: string;
}

// The weapon renderer owns the rich-text markup. Annotate only remaining
// text nodes, leaving weapon profiles, links and other controls intact.
function Annotated({ open, exclude, ...props }: LinkedProps & { open: OpenDefinition; exclude?: RuleTermId }) {
  const host = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const content = host.current?.firstElementChild;
    if (!content) return;
    const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) nodes.push(walker.currentNode as Text);
    for (const node of nodes) {
      if (node.parentElement?.closest('button,a,code,script,style,select,textarea,[role=button],[role=link]')) continue;
      const fragment = document.createDocumentFragment();
      let end = 0;
      for (const { index, label, id } of ruleMatches(node.data)) {
        if (id === exclude) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-haspopup', 'dialog');
        button.dataset.ruleTerm = id;
        button.dataset.ruleKind = getRuleDefinition(id).kind;
        button.className = 'inline-keyword focus-ring-primary';
        button.textContent = label;
        fragment.append(node.data.slice(end, index), button);
        end = index + label.length;
      }
      if (end) {
        fragment.append(node.data.slice(end));
        node.replaceWith(fragment);
      }
    }
  }, [props.html, props.plain, exclude]);

  function inspect(event: MouseEvent<HTMLSpanElement>) {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-rule-term]');
    const id = button?.dataset.ruleTerm;
    if (!button || !id || !isRuleTermId(id) || !event.currentTarget.contains(button)) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = button.getBoundingClientRect();
    open(id, event.detail ? { x: event.clientX, y: event.clientY } : { x: rect.left + rect.width / 2, y: rect.bottom });
  }
  return <span ref={host} onClick={inspect}><InlineKeywordText {...props} /></span>;
}

export function LinkedRules(props: LinkedProps) {
  const open = useContext(DefinitionContext);
  return open ? <Annotated {...props} open={open} /> : <RuleDefinitions><LinkedRules {...props} /></RuleDefinitions>;
}

// Navigation rows use a separate control so explaining a rule never starts it.
export function RuleHelp({ id }: { id: RuleTermId }) {
  const open = useContext(DefinitionContext);
  const name = `Explain ${getRuleDefinition(id).title}`;
  if (!open) return <RuleDefinitions><RuleHelp id={id} /></RuleDefinitions>;
  return <button type="button" className="guide-explain focus-ring-primary" data-rule-term={id}
    aria-label={name} title={name} aria-haspopup="dialog" onClick={event => {
      event.stopPropagation();
      open(id, getPopupAnchor(event));
    }}>
    <CircleHelp size={17} aria-hidden />
  </button>;
}

export function RuleText({ content }: { content: RuleContent }) {
  const openDefinition = useContext(DefinitionContext);
  if (!openDefinition) return <RuleDefinitions><RuleText content={content} /></RuleDefinitions>;

  return ruleSegments(content).map((segment, index) => {
    if (typeof segment === 'string') return segment && <LinkedRules key={index} plain html={segment} />;
    if (segment.kind !== 'term') {
      return <strong key={index} className={emphasis[segment.kind]}><LinkedRules plain html={segment.text} /></strong>;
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
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          openDefinition(segment.id, getPopupAnchor(event));
        }}
      >
        {segment.label ?? definition.title}
      </button>
    );
  });
}

export function RuleDefinitions({ children }: { children: ReactNode }) {
  const [selection, setSelection] = useState<{ id: RuleTermId; anchor: PopupAnchor; open: boolean }>();
  const [history, setHistory] = useState<RuleTermId[]>([]);
  const description = useRef<HTMLParagraphElement>(null);
  const openDefinition = useCallback<OpenDefinition>((id, anchor) => {
    setHistory([]);
    setSelection({ id, anchor, open: true });
  }, []);
  function follow(id: RuleTermId, back = false) {
    if (!selection) return;
    setHistory(back ? history.slice(0, -1) : [...history, selection.id]);
    setSelection({ ...selection, id });
    description.current?.focus({ preventScroll: true });
  }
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
            {history.length > 0 && (
              <button type="button" className="text-sm underline focus-ring-primary" onClick={() => follow(history[history.length - 1], true)}>
                ← Back to {getRuleDefinition(history[history.length - 1]).title}
              </button>
            )}
            <p tabIndex={-1} ref={description} aria-live="polite">
              <Annotated plain html={definition.description} exclude={selection.id} open={id => follow(id)} />
            </p>
            {related.length > 0 && (
              <div className="flex flex-wrap gap-x-3 gap-y-1" role="group" aria-label="Related rules">
                {related.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`${termButton} ${termColors[getRuleDefinition(id).kind]}`}
                    onClick={() => follow(id)}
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
