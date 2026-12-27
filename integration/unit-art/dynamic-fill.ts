type Tile = { height: number; full: boolean };
const tracks = (height: number, gap: number) => Math.max(1, Math.ceil((height + gap) / 2));

// Only compare tiles that start together. A tall outlier leaves the shorter
// columns free to form another row while it is still occupying its own.
export function packedHeights(tiles: Tile[], columns: number, gap: number, limit: number) {
  const heights = tiles.map(tile => tile.height);
  const free = Array<number>(columns).fill(0);
  let index = 0;
  while (index < tiles.length) {
    if (tiles[index].full) {
      // A heading or expanded card starts a fresh set of columns below it.
      free.fill(0);
      index++;
      continue;
    }
    const start = Math.min(...free);
    const row = [];
    for (let column = 0; column < columns && index < tiles.length; column++) {
      if (tiles[index].full) break;
      if (free[column] !== start) continue;
      row.push({ column, index, height: tiles[index].height });
      index++;
    }
    // Sort the measurements only. Keep the DOM, tab order and columns intact.
    row.sort((a, b) => a.height - b.height);
    for (let first = 0; first < row.length;) {
      let end = first + 1;
      while (end < row.length && row[end].height * 100 < row[first].height * limit) end++;
      const height = row[end - 1].height;
      for (const tile of row.slice(first, end)) {
        heights[tile.index] = height;
        free[tile.column] = start + tracks(height, gap);
      }
      first = end;
    }
  }
  return heights;
}

export function dynamicFill(root: HTMLElement, selector: string, stretch: number | ((grid: HTMLElement) => number)) {
  if (!selector || typeof ResizeObserver === 'undefined') return;
  const grids = new Set<HTMLElement>();
  let tiles = new Map<HTMLElement, HTMLElement>();

  function measure() {
    // Always start from intrinsic heights, including after content shrinks.
    const groups = new Map<HTMLElement, HTMLElement[]>();
    for (const [item, grid] of tiles) {
      item.style.removeProperty('--fill-height');
      if (!groups.has(grid)) groups.set(grid, []);
      groups.get(grid)!.push(item);
    }
    const layouts = Array.from(groups, ([grid, items]) => {
      const style = getComputedStyle(grid);
      const columns = style.gridTemplateColumns.split(' ').filter(track => track !== '0px').length || 1;
      const gap = parseFloat(style.columnGap) || 0;
      const sizes = items.filter(item => item.getClientRects().length).map(item => {
        const css = getComputedStyle(item);
        const zoom = parseFloat(css.zoom) || 1;
        const margins = (parseFloat(css.marginTop) || 0) + (parseFloat(css.marginBottom) || 0);
        const height = item.getBoundingClientRect().height + margins * zoom;
        return { item, height, margins, zoom, full: css.gridColumnEnd === '-1' };
      });
      const limit = typeof stretch === 'number' ? stretch : stretch(grid);
      return { sizes, gap, heights: packedHeights(sizes, columns, gap, limit) };
    });
    for (const { sizes, gap, heights } of layouts) {
      sizes.forEach(({ item, height, zoom, margins }, index) => {
        const target = heights[index];
        if (target > height) item.style.setProperty('--fill-height', (target / zoom - margins) + 'px');
        item.style.setProperty('--fill-span', String(tracks(target, gap)));
      });
    }
  }

  let frame = 0;
  function scheduleMeasure() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(measure);
  }
  const resize = new ResizeObserver(scheduleMeasure);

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
    item.style.removeProperty('--fill-height');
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
    for (const item of next.keys()) {
      if (tiles.has(item)) continue;
      item.dataset.fillTile = '';
      resize.observe(item, { box: 'border-box' });
    }
    tiles = next;
    measure();
  }

  refresh();
  const changes = new MutationObserver(records => {
    // Status messages and dialogs outside the grids need no layout work.
    if (records.some(({ target, addedNodes, removedNodes }) =>
      target.parentElement?.closest('[data-fill-grid]') ||
      (target instanceof Element && target.matches('[data-fill-grid]')) ||
      [...addedNodes, ...removedNodes].some(node => node instanceof Element &&
        (node.matches(selector) || node.querySelector(selector)))
    )) refresh();
  });
  changes.observe(root, {
    childList: true, characterData: true, subtree: true, attributeFilter: ['data-expanded', 'open']
  });
  // An image finishing inside a stretched card can change its intrinsic
  // height without changing the card’s current border box.
  root.addEventListener('load', scheduleMeasure, true);
  return () => {
    root.removeEventListener('load', scheduleMeasure, true);
    changes.disconnect();
    cancelAnimationFrame(frame);
    resize.disconnect();
    for (const grid of grids) delete grid.dataset.fillGrid;
    for (const item of tiles.keys()) remove(item);
  };
}
