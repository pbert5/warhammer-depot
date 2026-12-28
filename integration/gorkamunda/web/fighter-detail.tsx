import { Detail } from './details';
import type { Edition } from './presets';

export function FighterDetail({
  name,
  kind = 'rule',
  url,
  edition
}: {
  name: string;
  kind?: 'equipment' | 'skill' | 'rule' | 'vehicle';
  url?: string;
  edition?: Edition;
}) {
  return <Detail kind={kind} name={name} url={url} edition={edition} />;
}
