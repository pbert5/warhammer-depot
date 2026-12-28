const sections = [
  ['/', '/factions', '/armies', '/settings'],
  ['/necromunda', '/necromunda/collection', '/necromunda/reference', '/necromunda/settings'],
  ['/epic-40k', '/epic-40k/reference', '/epic-40k/settings'],
  [
    '/age-of-sigmar',
    '/age-of-sigmar/collections',
    '/age-of-sigmar/reference',
    '/age-of-sigmar/settings'
  ]
];

const factionTab = /^\/faction\/([^/]+)(?:\/(detachments|symbols))?$/;
const tabOrder = [undefined, 'detachments', 'symbols'];

export function routeMotion(from: string, to: string) {
  if (from === to) return null;

  const source = factionTab.exec(from);
  const target = factionTab.exec(to);
  if (source && target && source[1] === target[1]) {
    return tabOrder.indexOf(source[2]) < tabOrder.indexOf(target[2]) ? 'tab-next' : 'tab-prev';
  }
  if (from === '/factions' && target) return 'expand';
  if (source && to === '/factions') return 'collapse';

  const group = sections.find((paths) => paths.includes(from));
  if (group?.includes(to)) return group.indexOf(from) < group.indexOf(to) ? 'next' : 'prev';
  if (group || to.startsWith(from + '/')) return 'open';
  if (sections.some((paths) => paths.includes(to)) || from.startsWith(to + '/')) return 'close';

  // Sibling detail routes (including detachments) do not share their list's full path.
  return to.split('/').length < from.split('/').length ? 'close' : 'open';
}
