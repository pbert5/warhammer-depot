import catalogue from './catalogue.json';
import type { Edition } from './presets';
import { Detail } from './details';

export function RuleDetail({
  name,
  url,
  edition
}: {
  name: string;
  url?: string;
  edition?: Edition;
}) {
  const kind = catalogue.equipment.some((e) => e.name === name)
    ? 'equipment'
    : catalogue.vehicles.some((v) => v.name === name)
      ? 'vehicle'
      : catalogue.skills.includes(name)
        ? 'skill'
        : 'rule';
  return <Detail kind={kind} name={name} url={url} edition={edition} />;
}
