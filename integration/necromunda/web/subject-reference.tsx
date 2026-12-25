import { useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, Sheet } from '@/components/ui';
import catalogue from './catalogue.json';
import { Credits, Detail, RelatedNames, WeaponProfileFields } from '../gorkamunda/details';
import { Picture } from './photos';

type Equipment = (typeof catalogue.equipment)[number];
type Vehicle = (typeof catalogue.vehicles)[number];
type SubjectKind = 'equipment' | 'vehicle';

type SubjectReferenceProps = {
  name: string;
  kind: SubjectKind;
  house?: string;
  /** Keep a caller's existing trigger text while giving the sheet a stable accessible name. */
  children?: ReactNode;
};

function equipmentFor(name: string) {
  return catalogue.equipment.find((item) => item.name === name);
}

function vehicleFor(name: string) {
  return catalogue.vehicles.find((item) => item.name === name);
}

function usersFor(item: Equipment, house?: string) {
  const fighterTypes = 'fighterTypes' in item && Array.isArray(item.fighterTypes)
    ? item.fighterTypes
    : [];
  return catalogue.fighters.filter(
    (fighter) =>
      fighterTypes.includes(fighter.name) &&
      (!house || fighter.house === house || fighter.hired)
  );
}

function SubjectBody({
  subject,
  kind,
  house
}: {
  subject: Equipment | Vehicle | undefined;
  kind: SubjectKind;
  house?: string;
}) {
  if (!subject) {
    return <p className="text-sm text-muted">No profile is available in the selected catalogue.</p>;
  }

  if (kind === 'vehicle') {
    const vehicle = subject as Vehicle;
    return (
      <div className="grid gap-4 text-sm text-body [overflow-wrap:anywhere]">
        <div className="grid gap-2 sm:grid-cols-2">
          <Card padding="sm" className="grid gap-1">
            <h3 className="text-sm font-bold text-foreground">Vehicle profile</h3>
            <p>
              Movement {vehicle.movement}″ · Handling {vehicle.handling}+ · Save {vehicle.save}+
            </p>
            <p>Hull points · {vehicle.hull}</p>
          </Card>
          <Card padding="sm" className="grid gap-1">
            <h3 className="text-sm font-bold text-foreground">Armour</h3>
            <p>Front / side / rear · {vehicle.armour.join(' / ')}</p>
            <p>
              <Credits value={vehicle.cost} /> recruitment cost
            </p>
          </Card>
        </div>
        <p className="text-xs text-muted">
          This starter catalogue does not record fighter-specific vehicle eligibility. Check the
          vehicle list for your gang and edition before recruiting it.
        </p>
      </div>
    );
  }

  const item = subject as Equipment;
  const users = usersFor(item, house);
  return (
    <div className="grid gap-4 text-sm text-body [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span>{item.category}</span>
        <span aria-hidden="true">·</span>
        <span>{item.availability}</span>
        <Credits value={item.cost} />
      </div>
      <section className="grid gap-2" aria-labelledby="subject-profiles">
        <h3 id="subject-profiles" className="text-sm font-bold text-foreground">
          Profiles
        </h3>
        {item.profiles.length ? (
          item.profiles.map((profile) => (
            <Card key={profile.name} padding="sm" className="grid gap-1">
              {item.profiles.length > 1 && (
                <h4 className="font-bold text-foreground">{profile.name}</h4>
              )}
              <WeaponProfileFields profile={profile} accuracyLabel="Hit" />
            </Card>
          ))
        ) : (
          <p className="text-muted">No weapon profile is recorded for this item.</p>
        )}
      </section>
      <section className="grid gap-2" aria-labelledby="subject-eligibility">
        <h3 id="subject-eligibility" className="text-sm font-bold text-foreground">
          Eligibility
        </h3>
        <p>
          Gangs ·{' '}
          {item.houses.length ? <RelatedNames kind="gang" names={item.houses} /> : 'None listed'}
        </p>
        {users.length ? (
          <p>
            Fighter profiles ·{' '}
            {users.map((fighter, index) => (
              <span key={fighter.house + fighter.name}>
                {index > 0 && ' · '}
                <Detail
                  kind="fighter"
                  name={fighter.name}
                  house={fighter.house}
                  role={fighter.role}
                />
              </span>
            ))}
          </p>
        ) : (
          <p className="text-muted">No fighter-specific eligibility is recorded.</p>
        )}
      </section>
      <p className="text-xs text-muted">
        Munda Manager · 2023 starter catalogue. Confirm restrictions against the selected edition.
      </p>
    </div>
  );
}

/**
 * A compact subject trigger that opens a complete read-only equipment or vehicle profile.
 * Photo enlargement remains a separate control inside Picture, so keyboard focus and Escape
 * return to the original trigger after either interaction.
 */
export function SubjectReference({ name, kind, house, children }: SubjectReferenceProps) {
  const [open, setOpen] = useState(false);
  const subject = kind === 'equipment' ? equipmentFor(name) : vehicleFor(name);
  const title = subject?.name ?? name;

  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <Picture
        name={name}
        size="item"
        onInspect={() => setOpen(true)}
      />
      <button
        type="button"
        aria-haspopup="dialog"
        className="focus-ring-primary inline-flex min-h-10 min-w-0 items-center gap-1 text-left font-semibold text-accent hover:underline"
        onClick={() => setOpen(true)}
      >
        {children ?? name}
        <ExternalLink size={13} aria-hidden="true" />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        subtitle={kind === 'equipment' ? 'Equipment reference' : 'Vehicle reference'}
        data-testid={`subject-reference-${kind}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
      >
        <SubjectBody subject={subject} kind={kind} house={house} />
      </Sheet>
    </span>
  );
}

export { equipmentFor, usersFor, vehicleFor };
