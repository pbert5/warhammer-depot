import { useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, Sheet } from '@/components/ui';
import catalogue from './catalogue.json';
import { Credits, Detail, RelatedNames, WeaponProfileFields } from '../gorkamunda/details';
import { profilesFor, unqualifiedName, type EquipmentEntry } from './equipment-profile';
import { Picture } from './photos';

type Vehicle = (typeof catalogue.vehicles)[number];

const normalise = (value: string) => value.trim().replace(/\s+/g, ' ').toLowerCase();

function vehicleFor(name: string) {
  return catalogue.vehicles.find((vehicle) => vehicle.name === name);
}

export function offersFor(name: string, selected?: EquipmentEntry) {
  const key = normalise(selected ? unqualifiedName(selected) : name);
  const offers = catalogue.equipment.filter((entry) => normalise(unqualifiedName(entry)) === key);
  return offers.length ? offers : selected ? [selected] : [];
}
function EquipmentBody({ name, offers, house }: { name: string; offers: EquipmentEntry[]; house?: string }) {
  const users = [...new Map(
    offers
      .flatMap((offer) => offer.fighterTypes)
      .flatMap((fighterType) => catalogue.fighters.filter((fighter) => fighter.name === fighterType))
      .filter((fighter) => !house || fighter.house === house || fighter.hired)
      .map((fighter) => [fighter.house + fighter.name, fighter])
  ).values()];
  return (
    <div className="grid gap-4 text-sm leading-relaxed text-body [overflow-wrap:anywhere]">
      {offers.length === 0 ? (
        <p>No catalogue offer is available for {name}.</p>
      ) : (
        <>
          <section className="grid gap-2" aria-labelledby="subject-offers">
            <h3 id="subject-offers" className="text-sm font-bold text-foreground">
              Offers · {offers.length}
            </h3>
            {offers.map((offer) => {
              const profiles = profilesFor(offer);
              return (
                <Card key={offer.name + offer.edition + offer.market} padding="sm" className="grid gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong>{offer.name}</strong>
                    <Credits value={offer.cost} />
                  </div>
                  <p className="text-xs text-muted">
                    {[offer.edition, offer.market, offer.category, offer.availability]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                  {profiles.length ? profiles.map((profile) => (
                    <div key={profile.name} className="grid gap-1 rounded-sm bg-surface-muted p-2">
                      {profiles.length > 1 && <strong>{profile.name}</strong>}
                      <WeaponProfileFields profile={profile} accuracyLabel="Hit" />
                    </div>
                  )) : <p className="text-xs text-muted">No weapon profile is recorded for this offer.</p>}
                  {offer.houses.length > 0 && (
                    <p className="text-xs">Gang lists · <RelatedNames kind="gang" names={offer.houses} /></p>
                  )}
                </Card>
              );
            })}
          </section>
          <section className="grid gap-2" aria-labelledby="subject-fighters">
            <h3 id="subject-fighters" className="text-sm font-bold text-foreground">Eligible fighter profiles</h3>
            {users.length ? (
              <div className="flex flex-wrap gap-1">
                {users.map((fighter) => (
                  <Detail key={fighter.house + fighter.name} kind="fighter" name={fighter.name} house={fighter.house} role={fighter.role} />
                ))}
              </div>
            ) : <p className="text-muted">No fighter-specific eligibility is recorded.</p>}
          </section>
        </>
      )}
      <p className="text-xs text-muted">Offers and profiles come from the selected Necromunda catalogue. Confirm restrictions against the edition used by your campaign.</p>
    </div>
  );
}

function VehicleBody({ vehicle }: { vehicle: Vehicle | undefined }) {
  if (!vehicle) return <p className="text-sm text-muted">No vehicle profile is available in the selected catalogue.</p>;
  return (
    <div className="grid gap-3 text-sm leading-relaxed text-body [overflow-wrap:anywhere]">
      <Card padding="sm" className="grid gap-1">
        <h3 className="text-sm font-bold text-foreground">Vehicle profile</h3>
        <p>Movement {vehicle.movement}″ · Handling {vehicle.handling}+ · Save {vehicle.save}+</p>
        <p>Hull points · {vehicle.hull}</p>
        <p>Front / side / rear armour · {vehicle.armour.join(' / ')}</p>
        <Credits value={vehicle.cost} />
      </Card>
      <p className="text-xs text-muted">The starter catalogue does not record fighter-specific vehicle eligibility.</p>
    </div>
  );
}

export function SubjectReference({
  name,
  entry,
  vehicle,
  kind,
  house,
  children
}: {
  name: string;
  entry?: EquipmentEntry;
  vehicle?: Vehicle;
  kind?: 'equipment' | 'vehicle';
  house?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const resolvedVehicle = vehicle ?? (kind === 'vehicle' ? vehicleFor(name) : undefined);
  const isVehicle = Boolean(resolvedVehicle);
  const offers = open && !isVehicle ? offersFor(name, entry) : [];
  const title = resolvedVehicle?.name ?? entry?.name ?? name;
  return (
    <span className="flex min-w-0 flex-1 items-center gap-2">
      {kind && <Picture
        name={name}
        size="item"
        onInspect={() => setOpen(true)}
        fallback={<span className="grid size-10 shrink-0 place-items-center rounded-sm border border-border-subtle bg-surface-base text-xs font-bold text-muted">{isVehicle ? 'V' : 'E'}</span>}
      />}
      <button
        type="button"
        aria-haspopup="dialog"
        className="focus-ring-primary min-w-0 flex-1 text-left hover:underline"
        onClick={() => setOpen(true)}
      >
        {children ?? title}
        <ExternalLink size={12} className="ml-1 inline-block text-muted" aria-hidden="true" />
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        subtitle={isVehicle ? 'Vehicle reference' : 'Equipment reference'}
        data-testid={`necromunda-subject-${isVehicle ? 'vehicle' : 'equipment'}-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
      >
        {isVehicle ? <VehicleBody vehicle={resolvedVehicle} /> : <EquipmentBody name={name} offers={offers} house={house} />}
      </Sheet>
    </span>
  );
}
