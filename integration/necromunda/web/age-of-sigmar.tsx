import AppLayout from '@/components/layout';
import { Resource } from './reference';

export default function AgeOfSigmar() {
  return (
    <AppLayout
      title="Age of Sigmar"
      heading={{ title: 'Age of Sigmar', subtitle: 'Rules and resources' }}
    >
      <div className="grid gap-2 sm:grid-cols-2">
        <Resource
          url="https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/"
          title="Warhammer Community"
          detail="Official downloads, battle profiles and FAQs"
        />
        <Resource
          url="https://wahapedia.ru/aos4/the-rules/quick-start-guide/"
          title="Wahapedia · 4th edition"
          detail="Quick start guide, rules and warscrolls"
        />
      </div>
      <p className="mt-4 text-sm text-muted">
        Age of Sigmar is available for reference only. Depot currently manages 40K armies and
        Necromunda gangs.
      </p>
    </AppLayout>
  );
}
