// Keep form values, personal library titles, profile names and warnings literal.
// Rule prose, rich-text keywords and truncated catalogue names are fair game.
const leaveAlone = [
  '[data-puppy-original]',
  '[data-ork-original]',
  '[role="alertdialog"]',
  '[role="alert"]',
  '[data-testid^="collection-card"] h3',
  '[data-testid^="roster-card"] h3',
  '[data-testid="current-profile"]',
  '[aria-label$=" profiles"]',
  '.theme-options',
  '[contenteditable]',
  '.sr-only',
  'input',
  'textarea',
  'option:not([value])',
  'code',
  'pre',
  'kbd',
  'script',
  'style',
  'svg',
  '[aria-hidden="true"]'
].join(',');

export function decorateThemeText(
  container: HTMLElement,
  translate: (text: string) => string,
  translateCatalogue?: (text: string) => string
) {
  const originals = new WeakMap<Text, { source: string; shown: string }>();
  function visit(node: Text, restore: boolean) {
    const prior = originals.get(node);
    const current = node.data;
    if (prior?.shown === current && !restore) return;
    const parent = node.parentElement;
    const liveRegion = parent?.closest('[aria-live]');
    // The catalogue announces its result cards. Its names should match what players see.
    const translateNode =
      liveRegion?.id === 'datasheet-results' ? translateCatalogue : liveRegion ? undefined : translate;
    if (restore || !translateNode || parent?.closest(leaveAlone)) {
      if (prior && prior.shown === current) node.data = prior.source;
      originals.delete(node);
      return;
    }
    const shown = translateNode(current);
    if (shown === current) {
      originals.delete(node);
      return;
    }
    originals.set(node, { source: current, shown });
    node.data = shown;
  }

  function walk(root: Node, restore = false) {
    if (root instanceof Text) return visit(root, restore);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) visit(walker.currentNode as Text, restore);
  }

  walk(container);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      if (record.type === 'characterData') {
        if (container.contains(record.target)) walk(record.target);
      } else {
        for (const child of record.addedNodes) if (container.contains(child)) walk(child);
        for (const child of record.removedNodes) if (!container.contains(child)) walk(child, true);
      }
    }
  });
  observer.observe(container, { subtree: true, childList: true, characterData: true });
  return () => {
    observer.disconnect();
    walk(container, true);
  };
}
