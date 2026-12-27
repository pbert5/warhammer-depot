// Keep CSS in charge of responsive columns and full-width breaks. Spanning
// small row tracks lets the next tile start in the first available column
// without moving nodes, changing tab order or splitting a transport group.
export function dynamicFill(root: HTMLElement, selector: string) {
  if (!selector || typeof ResizeObserver === 'undefined') return;
  const grids = new Set<HTMLElement>();
  const tiles = new Map<HTMLElement, HTMLElement>();

  function measure(items: HTMLElement[]) {
    const gaps = new Map<HTMLElement, number>();
    const spans = items.map(item => {
      const grid = tiles.get(item)!;
      if (!gaps.has(grid)) gaps.set(grid, parseFloat(getComputedStyle(grid).columnGap) || 0);
      const style = getComputedStyle(item);
      const margins = (parseFloat(style.marginTop) || 0) + (parseFloat(style.marginBottom) || 0);
      const height = item.getBoundingClientRect().height + margins * (parseFloat(style.zoom) || 1);
      return Math.max(1, Math.ceil((height + gaps.get(grid)!) / 2));
    });
    items.forEach((item, index) => item.style.setProperty('--fill-span', String(spans[index])));
  }

  const resize = new ResizeObserver(entries => {
    measure(entries.map(entry => entry.target as HTMLElement).filter(item => tiles.has(item)));
  });

  function collect(parent: HTMLElement, grid: HTMLElement, next: Map<HTMLElement, HTMLElement>) {
    for (const child of parent.children) {
      if (!(child instanceof HTMLElement)) continue;
      const style = getComputedStyle(child);
      if (style.display === 'contents') collect(child, grid, next);
      else if (style.position !== 'absolute' && style.position !== 'fixed') next.set(child, grid);
    }
  }

  function remove(item: HTMLElement) {
    resize.unobserve(item);
    item.style.removeProperty('--fill-span');
    delete item.dataset.fillTile;
    tiles.delete(item);
  }

  function refresh() {
    const next = new Map<HTMLElement, HTMLElement>();
    const active = new Set<HTMLElement>();
    for (const grid of root.querySelectorAll<HTMLElement>(selector)) {
      if (getComputedStyle(grid).display !== 'grid') continue;
      active.add(grid);
      collect(grid, grid, next);
    }
    for (const grid of grids) {
      if (!active.has(grid)) {
        delete grid.dataset.fillGrid;
        grids.delete(grid);
      }
    }
    for (const grid of active) {
      grids.add(grid);
      grid.dataset.fillGrid = '';
    }
    for (const item of tiles.keys()) if (!next.has(item)) remove(item);
    const added = [];
    for (const [item, grid] of next) {
      if (tiles.get(item) === grid) continue;
      tiles.set(item, grid);
      item.dataset.fillTile = '';
      resize.observe(item, { box: 'border-box' });
      added.push(item);
    }
    measure(added);
  }

  refresh();
  const changes = new MutationObserver(refresh);
  changes.observe(root, { childList: true, subtree: true });
  return () => {
    changes.disconnect();
    resize.disconnect();
    for (const grid of grids) delete grid.dataset.fillGrid;
    for (const item of tiles.keys()) remove(item);
  };
}
