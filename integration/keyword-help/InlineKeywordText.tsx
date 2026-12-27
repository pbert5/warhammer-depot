import { useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { getWeaponRule, weaponRuleNames } from '@/components/shared/wargear-table/weapon-rules';
import { positionNearAnchor } from '@/components/ui/drawer/popup-anchor';
import './inline-keyword.css';

const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const value = `(?:(?:[1-9]\\d*)?D[36](?:\\s*\\+\\s*[1-9]\\d*)?|[1-9]\\d*|${words.slice(1).join('|')})`;
const names = weaponRuleNames.map(name => name.replaceAll(' ', '\\s+').replaceAll('-', '[-‐‑]')).join('|');
const references = new RegExp(
  `\\[[^\\[\\]<>]+\\]|(?<![\\w-])(?:ANTI-[\\w’-]+(?:/[\\w’-]+)*\\s+[2-6]\\+|(?:${names})(?:\\s+${value})?)(?![\\w-])`, 'gi'
);
function resolve(label: string) {
  const normalized = label.replace(/^\[|\]$/g, '').trim().replace(/\b([a-z]+)$/i, (word) => {
    const number = words.indexOf(word.toLowerCase());
    return number > 0 ? String(number) : word;
  });
  return getWeaponRule(normalized);
}

// Some catalogue entries wrap each word in a separate keyword-style span.
function joinPrintedKeywords(content: DocumentFragment) {
  for (const first of content.querySelectorAll<HTMLElement>('span.kwb,span.kwbu')) {
    let label = first.textContent ?? '';
    if (!label.startsWith('[') || label.includes(']') || first.children.length) continue;
    const siblings: ChildNode[] = [];
    for (let next = first.nextSibling; next; next = next.nextSibling) {
      if (next.nodeType === Node.TEXT_NODE && next.textContent?.trim()) break;
      if (next instanceof Element && (!next.matches('span.kwb,span.kwbu') || next.children.length)) break;
      siblings.push(next);
      label += next.textContent ?? '';
      if (!label.includes(']')) continue;
      if (label.endsWith(']') && resolve(label)) {
        first.textContent = label;
        siblings.forEach(node => node.remove());
      }
      break;
    }
  }
}
// Only transform text nodes in the catalogue's HTML. Preserve markup, attributes and existing controls.
function annotate(html: string, plain: boolean) {
  const template = document.createElement('template');
  if (plain) template.content.textContent = html;
  else template.innerHTML = html;
  joinPrintedKeywords(template.content);
  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    if (node.parentElement?.closest('a,button,select,textarea,script,style,[role=button]')) continue;
    const text = node.data;
    const fragment = document.createDocumentFragment();
    let end = 0;
    for (const match of text.matchAll(references)) {
      if (!resolve(match[0])) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'inline-keyword';
      button.setAttribute('aria-haspopup', 'dialog');
      button.dataset.ruleLabel = match[0];
      button.textContent = match[0];
      fragment.append(text.slice(end, match.index), button);
      end = match.index! + match[0].length;
    }
    if (end) {
      fragment.append(text.slice(end));
      node.replaceWith(fragment);
    }
  }
  return template.innerHTML;
}

export function KeywordPopup({ trigger, title, children, close }: {
  trigger: HTMLElement; title: string; children: ReactNode; close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const position = () => {
      const rect = trigger.getBoundingClientRect();
      positionNearAnchor(dialog, { x: rect.left + rect.width / 2, y: rect.bottom });
    };
    position();
    window.addEventListener('resize', position);
    return () => {
      window.removeEventListener('resize', position);
      dialog.close();
      if (trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [trigger]);
  return (
    <dialog ref={ref} className="keyword-popup" aria-label={title}
      onClick={event => { event.stopPropagation(); close(); }}
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); } }}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}>
      <strong>{title}</strong>
      {children}
      <small>40K · 11th edition · Core Rules 24</small>
      <button type="button" aria-label="Close" className="keyword-close">×</button>
    </dialog>
  );
}

export function InlineKeywordText({ html, className, plain = false }: { html: string; className?: string; plain?: boolean }) {
  const markup = useMemo(() => ({ __html: annotate(html, plain) }), [html, plain]);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const label = trigger?.dataset.ruleLabel ?? '';
  const rule = resolve(label);
  function inspect(event: MouseEvent<HTMLElement>) {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-rule-label]');
    if (button) { event.stopPropagation(); setTrigger(button); }
  }
  return <>
    <span className={className} onClick={inspect} dangerouslySetInnerHTML={markup} />
    {trigger && rule && <KeywordPopup title={label} trigger={trigger} close={() => setTrigger(null)}>
      <p>{rule.description}</p>{rule.restriction && <p>{rule.restriction}</p>}
    </KeywordPopup>}
  </>;
}
